# Password verification and lockout policy

## 1. Read the policy first, then attempt

| Target | Command/source | What to read |
|---|---|---|
| AD domain | `nxc smb <dc> -u <user> -p <pass> --pass-pol` | lockout threshold, observation window, lockout duration, password policy |
| Local Windows | `net accounts` | same (local machine policy) |
| Linux | `pam_tally2`/`faillock` configuration, `/etc/pam.d/common-auth` | failure count and unlock time |
| Application login | response text/captcha/429/latency | failure count, IP/account dimension, captcha trigger |

Write "threshold / window / lockout time / counting dimension (account/IP/device)" into a fact; every later attempt is computed from it.

## 2. Low-noise password verification

1. **Few attempts per account**: at most `threshold-1` attempts for the same account within one window; if the threshold is unknown, start with 1–2 attempts.
2. **Many accounts, one password** (password spraying): 1 attempt per account, prefer variants of the season/company name/product name;
   observe whether `locked`, `disabled`, `must change` differences appear.
3. **Fixed interval**: add 1–3 seconds of jitter between requests; in bulk use `nxc --delay` or a script sleep.
4. **Classify by response**:
   - `STATUS_LOGON_FAILURE` = wrong password;
   - `STATUS_ACCOUNT_LOCKED_OUT` = already locked, stop immediately;
   - `STATUS_PASSWORD_EXPIRED` / `STATUS_PASSWORD_MUST_CHANGE` = the password is right but must be changed;
   - `STATUS_ACCOUNT_DISABLED` = the account is disabled.
5. **Kerberos pre-authentication**: `GetNPUsers` only returns an AS-REP for accounts that "do not require pre-authentication", so it does not trigger a lockout;
   it is suitable for enumeration first.
6. **NTLM hashes**: PtH does not trigger the password failure counter (but it is still affected by disabled accounts/protected groups).

## 3. Common authentication surfaces

| Service | Tool | Note |
|---|---|---|
| SMB | `nxc smb` | `--continue-on-success` finds many hosts with the same password |
| WinRM | `nxc winrm` | on success `-x` can execute |
| LDAP | `nxc ldap` | can read password hints in the description field |
| MSSQL | `nxc mssql` | `sa` with an empty password is common inside a network |
| MySQL | `nxc mysql` | root empty password / only localhost allowed |
| SSH | `nxc ssh`/`hydra` | prefer keys; password attempts are affected by fail2ban |
| RDP | `nxc rdp` | NLA errors and password errors can be distinguished |
| Web | `http_request`/`session_login` | look at captcha/429/response differences |

## 4. Determine success

- The service returns an explicit login success (SMB `Pwn3d!`, WinRM `whoami` output, SQL `SELECT` result);
- Objects visible to that identity can be read (share/database/table/command);
- Record: account, source password/hash, target, service, success response, privilege level.

## 5. Keep the evidence of failures too

- Record the attempted account/password pattern, the number of attempts, the time window and the response classification;
- `locked/disabled/expired` are different conclusions, do not write them all as "wrong password";
- the results of the same password across several services can form a "password reuse" evidence chain.
