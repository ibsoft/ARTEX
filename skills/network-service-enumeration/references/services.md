# Per-service commands and criteria

> Only the common commands are listed; for version differences check `--help` first. Replace `<host>`, `<user>`, `<pass>` in all commands.

## FTP (21)

```bash
ftp -n <host> <<'EOF'
user anonymous anonymous@example.com
ls -la
bye
EOF
# or
curl -sS --max-time 5 ftp://anonymous:anonymous@<host>/
nmap -Pn -p21 --script ftp-anon,ftp-syst <host>
```

Criteria: anonymous directory listing/download succeeds; the banner shows a version lead such as `vsftpd 2.3.4`.
False positives: only a 220 banner, login returns 530; anonymous can log in but the directory is empty.

## SSH (22)

```bash
ssh -vvv -o BatchMode=yes <user>@<host> 2>&1 | grep -i 'authentications that can continue'
nxc ssh <host> -u users.txt -p passwords.txt --continue-on-success
```

Criteria: password/key login succeeds; when `auth methods` only has `publickey`, look for a key first.
False positives: the banner version is ≠ exploitable; fail2ban will block the IP.

## SMTP (25/465/587)

```bash
nc <host> 25
VRFY root
EXPN postmaster
MAIL FROM:<a@example.com>
RCPT TO:<b@example.com>
```

Criteria: VRFY/EXPN returns users; RCPT responds differently for existing/non-existing users; open relay (`nmap --script smtp-open-relay`).
False positives: 25 is closed but 587 is open; all 250 responses are a uniform answer.

## DNS (53)

```bash
dig @<host> AXFR example.com
dig @<host> version.bind CH TXT
dnsrecon -d example.com -n <host>
```

Criteria: AXFR returns the full zone; recursion is open; version leak.
False positives: AXFR is denied by an ACL; recursive only, no transfer.

## SMB (139/445)

```bash
nxc smb <host> -u '' -p '' --shares
nxc smb <host> -u guest -p '' --shares
nxc smb <host> -u <user> -p <pass> --users --groups --shares --pass-pol
smbclient -L //<host>/ -N
smbclient //<host>/<share> -N -c 'recurse ON; ls'
```

Criteria: null session/guest lists shares; the readable shares contain configuration/backups/scripts; `--pass-pol` reads the lockout policy.
False positives: shares can be listed but 0 bytes can be read; SMB1 is disabled; signing is enforced.

## LDAP (389/636)

```bash
ldapsearch -x -H ldap://<host> -s base namingContexts
ldapsearch -x -H ldap://<host> -b "dc=example,dc=com" "(objectClass=user)" sAMAccountName
nxc ldap <host> -u '' -p '' --users
```

Criteria: anonymous read of namingContexts/users; with credentials read the full user/group list and the description fields.
False positives: anonymous can only read RootDSE; 636 requires a certificate.

## Kerberos (88)

```bash
nxc kerberos <host> -u users.txt -p ''
impacket-GetNPUsers example.com/ -usersfile users.txt -no-pass -dc-ip <host>
```

Criteria: accounts without pre-authentication return an AS-REP; differences in the user enumeration response.
False positives: a clock skew >5 minutes fails; a non-existing and a disabled account may answer identically.

## MSSQL (1433)

```bash
nxc mssql <host> -u sa -p '' 
nxc mssql <host> -u sa -p <pass> -q 'SELECT @@version'
impacket-mssqlclient <user>:<pass>@<host> -windows-auth
```

Criteria: login succeeds; `SELECT IS_SRVROLEMEMBER('sysadmin')` is 1; `xp_cmdshell` is available.
False positives: the login succeeds but there is no `xp_cmdshell`; only the current database can be read.

## MySQL (3306)

```bash
mysql -h <host> -u root -p'' -e 'SELECT VERSION(); SHOW DATABASES;'
nxc mysql <host> -u root -p ''
```

Criteria: root empty/weak password; `SHOW DATABASES` lists several databases; the `FILE` privilege can read and write files.
False positives: `root` only allows localhost; `FILE` has been revoked.

## PostgreSQL (5432)

```bash
psql "host=<host> user=postgres password=<pass> dbname=postgres" -c 'SELECT version();'
nxc postgresql <host> -u postgres -p postgres
```

Criteria: weak password/trust; `pg_read_file`/`COPY ... PROGRAM` are available.
False positives: `pg_hba.conf` only allows the internal network; the superuser is restricted.

## Redis (6379)

```bash
redis-cli -h <host> INFO
redis-cli -h <host> CONFIG GET dir
redis-cli -h <host> CONFIG GET dbfilename
redis-cli -h <host> KEYS '*'
redis-cli -h <host> GET <key>
```

Criteria: `INFO` returns without authentication; keys can be read and written; `CONFIG SET dir` is writable (the RDB write-file surface).
False positives: `NOAUTH`/`DENIED`; read-only replica; protected-mode rejects remote access.

## MongoDB (27017)

```bash
mongosh "mongodb://<host>:27017" --quiet --eval 'db.adminCommand({listDatabases:1})'
mongosh "mongodb://<host>:27017/<db>" --quiet --eval 'db.getCollectionNames()'
```

Criteria: databases/collections/documents can be listed without authentication; with credentials the business database can be read.
False positives: `unauthorized`; only the version information of `admin` can be read.

## Elasticsearch (9200)

```bash
curl -sS http://<host>:9200/
curl -sS http://<host>:9200/_cat/indices?v
curl -sS 'http://<host>:9200/<index>/_search?size=1'
```

Criteria: cluster information/indices/documents are returned without authentication; with credentials the business indices can be read.
False positives: 401/403; only `_cluster/health` is open.

## Docker API (2375/2376)

```bash
curl -sS http://<host>:2375/version
curl -sS http://<host>:2375/containers/json
curl -sS http://<host>:2375/images/json
docker -H tcp://<host>:2375 ps
docker -H tcp://<host>:2375 exec <id> id
```

Criteria: containers/images can be listed; `exec` succeeds; host directories are mounted.
False positives: only `/version` is open; 2376 requires a client certificate; a socket proxy restricts the paths.

## Kubernetes (6443/10250/2379)

```bash
curl -sk https://<host>:6443/version
curl -sk https://<host>:6443/api/v1/namespaces
curl -sk https://<host>:10250/pods
curl -sk https://<host>:10250/metrics
curl -sS http://<host>:2379/v2/keys
kubectl --server=https://<host>:6443 --token=<t> auth can-i --list
```

Criteria: namespaces/pods/secrets can be listed; Kubelet `/pods` anonymously; etcd keys can be read.
False positives: 401/403; Kubelet only opens `/metrics`; etcd only opens `/health`.

## IPMI (623/UDP)

```bash
ipmitool -I lanplus -H <host> -U ADMIN -P ADMIN chassis status
ipmitool -I lanplus -H <host> -U ADMIN -P ADMIN user list
nmap -sU -p623 --script ipmi-cipher-zero <host>
```

Criteria: login with the default credentials; read the users/power state; SOL is available.
False positives: RMCP+ authentication fails; only cipher 0 is answered.

## SNMP (161/UDP)

```bash
snmpwalk -v2c -c public <host>
snmpwalk -v2c -c private <host> 1.3.6.1.2.1.25.4.2.1.2
snmp-check <host> -c public
```

Criteria: public/private reads of the system/processes/interfaces/software; writable OIDs.
False positives: timeout; only sysDescr is returned.

## RDP (3389)

```bash
nxc rdp <host> -u <user> -p <pass>
xfreerdp /v:<host> /u:<user> /p:<pass> /cert:ignore
nmap -p3389 --script rdp-enum-encryption <host>
```

Criteria: the login succeeds; NLA is disabled; the certificate information leaks the hostname/domain.
False positives: NLA is enforced; the account is locked out.

## WinRM (5985/5986)

```bash
nxc winrm <host> -u <user> -p <pass> -x whoami
nxc winrm <host> -u <user> -H <ntlm> -x hostname
evil-winrm -i <host> -u <user> -p <pass>
```

Criteria: the command execution succeeds; `whoami /priv` shows high privileges.
False positives: 5985 is closed; only Kerberos is allowed; HTTP is blocked by a proxy.
