---
name: network-service-enumeration
description: Invoke this skill when enumerating services one by one after ports or internal hosts appear — fingerprints, anonymous/default credentials and readable-surface criteria for FTP/SSH/SMB/LDAP/Kerberos/MSSQL/MySQL/Redis/Mongo/ES/Docker/K8s/RDP/WinRM.
tags:
  cwe: [CWE-306, CWE-521, CWE-284, CWE-1392]
  attack: [T1046, T1078, T1110, T1021]
  class: [network, service-enumeration, smb, ldap, database, lateral]
---

# Network service enumeration

After obtaining ports/internal hosts, confirm service by service "what can be read, which identity can be used, where the next step leads".

## 0. Map the service surface first

```bash
nmap -sV -sC -Pn -p- --min-rate 2000 <host> -oN nmap_full.txt
nmap -sV -Pn -p 21,22,25,53,80,88,139,389,443,445,636,1433,1521,2375,2379,3306,3389,5432,5900,5985,6379,8080,8443,9200,10250,27017 <host>
nmap -sU -Pn --top-ports 50 <host>
```

Look at first: banner/version, anonymous access, default credentials, admin panels without authentication, readable shares/databases, executable APIs.
Record a fact for each: host:port / service / version / auth method / objects read / command output.

## 1. Service matrix

| Service | Port | Try first | Criteria for an open surface |
|---|---|---|---|
| FTP | 21 | `ftp <host>` → anonymous | anonymous directory listing/download; banner version |
| SSH | 22 | `ssh -v` to see the auth methods; `nxc ssh` | password/key login works; version is a lead only |
| SMTP | 25/465/587 | `VRFY`/`EXPN`/`RCPT TO` | user enumeration; open relay |
| DNS | 53 | `dig AXFR @host`, `dnsrecon` | zone transfer succeeds; recursion/cache poisoning surface |
| SMB | 139/445 | `nxc smb --shares --users` | null session/guest lists shares; readable and writable shares |
| LDAP | 389/636 | `ldapsearch -x -H ldap://host -s base` | anonymous/empty credential reads namingContexts, users |
| Kerberos | 88 | `nxc kerberos`, `GetNPUsers` | domain users / accounts without pre-authentication can be enumerated |
| MSSQL | 1433 | `nxc mssql -u sa -p ''` | sa/weak password login; `xp_cmdshell` available |
| MySQL | 3306 | `mysql -h host -u root` | root empty/weak password; `FILE`/`sys_exec` surface |
| PostgreSQL | 5432 | `psql -h host -U postgres` | weak password/trust; `COPY PROGRAM` surface |
| Redis | 6379 | `redis-cli -h host INFO` | unauthenticated read/write; `CONFIG GET dir` |
| MongoDB | 27017 | `mongosh mongodb://host` | unauthenticated listing of databases/collections |
| Elasticsearch | 9200 | `curl host:9200/_cat/indices` | unauthenticated index/document read |
| Docker API | 2375/2376 | `curl host:2375/version` | list containers/images/exec |
| K8s API | 6443 | `/version`, `/api/v1/namespaces` | anonymous/SA token can list resources |
| Kubelet | 10250 | `/pods`, `/metrics` | anonymous pod listing |
| etcd | 2379 | `/v2/keys`, `etcdctl` | unauthenticated key read |
| IPMI | 623/UDP | `ipmitool -I lanplus -H host -U ADMIN -P ADMIN chassis status` | default credentials; SOL/power control |
| SNMP | 161/UDP | `snmpwalk -v2c -c public host` | public/private reads of system/processes/interfaces |
| RDP | 3389 | `nxc rdp`, `xfreerdp` | weak password login; NLA information |
| WinRM | 5985/5986 | `nxc winrm -u user -p pass -x whoami` | password/hash allows command execution |

Per-service commands and sample responses are in `references/services.md`.

## 2. Authentication verification order

1. **Anonymous/empty credentials**: FTP anonymous, SMB null/guest, LDAP anonymous, Redis without authentication, ES without authentication, Docker API.
2. **Default credentials**: product default passwords (`admin/admin`, `root/root`, `sa/''`, `postgres/postgres`, `redis` with no password);
   first check the default accounts matching the banner/version, do not run large wordlists.
3. **Reuse of existing credentials**: usernames and passwords obtained from assets/configuration/traffic/other services, tried one by one per `host:port`;
   the same password often works across SMB/LDAP/WinRM/MSSQL.
4. **Password policy**: read the lockout policy first, then decide the number of attempts; the method is in `references/auth-lockout.md`.
5. **Hashes/tickets**: SMB/WinRM use PtH; Kerberos uses TGS/TGT; databases use hash authentication (e.g. MSSQL).

## 3. From service to next step

| Objects read | Next step |
|---|---|
| Share directory | look for configuration/backups/scripts/credentials; recursive listing with `smbclient` |
| Database | list/count/fields; look for user tables, tokens, configuration; read-only queries for samples |
| Redis | `KEYS *`, `GET` session/token, `CONFIG GET *`; for the write surface check the RDB/AOF paths |
| ES | `_cat/indices`, `_search` for samples; look for credential/log/user indices |
| Docker API | `containers/json`, `exec` into a container; check mounts/environment variables |
| K8s/Kubelet | list pods/secrets; SA token privilege escalation surfaces are in `cloud-k8s-hunting` |
| IPMI/SNMP | device model/firmware/processes/interfaces; default credentials allow power control |
| WinRM/RDP | command execution/desktop; pivot laterally to hosts in the same domain |

## 4. Evidence

- raw banner (`nc host port` or the nmap `-sV` output);
- request and response of successful/failed authentication (do not just write "weak password");
- list of the objects read: databases/tables/indices/shares/containers/key names, with counts and samples;
- command execution: raw output of `id`/`whoami`/`hostname`;
- large datasets written to disk with `save_evidence` + sha256; bind traffic with `traffic_refs`.

## 5. Common false positives

- The port is open but the service is a honeypot/proxy/port reuse; when the banner and the behaviour disagree see `references/deception-signals.md`.
- Redis returning `NOAUTH` is not unauthorized access; ES returning 401 is not open; Docker 2375 may expose only `/version`.
- SMB can list shares but has no read permission; LDAP anonymous can only read the schema.
- The database `root` login succeeds but the `FILE` privilege has been revoked; being able to read a database is not the same as being able to execute system commands.
