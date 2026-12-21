# Weakness ranking and verification points (no payloads)

> The tech stack of black-market sites overlaps heavily with ordinary corporate sites, but the **payoff ranking differs**: panel/middleware
> unauthorized access often goes all the way in one step, while logic flaws cause the most damage in money scenarios. This file gives "how to judge and how far to verify",
> it does not give runnable payloads — choose the concrete command by the target at hand and stay inside the authorization scope.
>
> **This skill's stance (v0.6)**: once verified to "exploitable", continue downwards to extract data and preserve it, **with no export volume cap**.
> The only inviolable rules: do not damage production availability, do not create fund movements, do not move laterally to unauthorized targets, do not plant persistent backdoors.

## Payoff ranking (attack the top first)

| No. | Category | Typical location | Why it comes first |
|---|---|---|---|
| 1 | Panel/middleware unauthorized access | BT-style panels, phpMyAdmin, Redis, Elasticsearch, MinIO, Swagger, Actuator, Nacos, Druid | One step gets data or a command, no dependency on business logic |
| 2 | Weak credentials | Admin login, database, SSH, panel | Black-market operators have poor security habits, high reuse |
| 3 | Injection | Login form, search, order query, report filters | Can reach the database directly; stacked injection may go further to a command |
| 4 | File upload / arbitrary file read | Editors, avatars, attachments, backup/log download | Often chains into source-code and config leaks |
| 5 | Logic flaws | Amount/quantity tampering, withdrawal review, payment callback, order state machine | **Most damaging in money scenarios**, verify with the minimum amount only |
| 6 | Unauthorized access | Admin APIs that check login but not ownership | Horizontal unauthorized access can read others' data, the main entry for bulk extraction |
| 7 | Hardcoded secrets | JS bundles, APKs, config files, source code | Cloud AK/SK can pivot to an entire cloud asset range |
| 8 | Source/config leak | `.git`, `.svn`, `.env`, backup archives, editor backups | Getting keys and admin paths is getting the map |

## Verification points by category

### Panel and middleware unauthorized access
- Judgement: the port/path exists + data can be read or an action executed without credentials.
- After verification: database names / table structures / config / sample data **may be exported** for evidence preservation, written to disk in batches with hashes registered.
- Forbidden: writing keys, dropping databases, changing config, running destructive commands, encrypting files.
- Record: the request, key response lines, the time, the source IP (to prove it belongs to this collection).

### Weak credentials
- Judgement: login is allowed and the account belongs to the target itself (not a third party).
- After verification: once logged in, admin-panel data (users / orders / channels / logs) may be **exported** as the forensics require, throttled in batches.
- Forbidden: changing passwords, adding accounts (avoid locking yourself out), deleting or tampering with data.
- Note: credential-stuffing wordlists are only for authorized targets; **do not use credentials obtained elsewhere against this target** unless clearly linked.

### Injection
- Judgement: the input affects the query structure (boolean / time / error differences), not merely the echoed output.
- After verification: **the data needed for proof may be pulled** (database and table structures, sample rows), exported in batches and throttled, to avoid dragging the database down.
- Forbidden: writing files, privilege escalation, `xp_cmdshell`, dropping tables, locking tables, long full-table scans.
- Note: black-market sites often have a WAF; a WAF block is not "no vulnerability", change the encoding / position and judge again.

### File upload / file read
- Judgement: you can upload and then access the file, or you can read unexpected paths.
- After verification: upload a **harmless marker file** to confirm writability; readable unexpected files **may be exported** as evidence
  (config, keys, logs, source code); mask exported sensitive files to the minimum necessary.
- Forbidden: business webshell persistence, overwriting business files, deleting or modifying production files.

### Logic flaws (money-related)
- Judgement: amount / quantity / status can be influenced by the client and the server does not validate it.
- Verify to: **with the minimum amount and the minimum quantity** prove the missing validation (for example 0.01 or 1 unit),
  and stop immediately, do not repeat the order; after verification order / transaction data may be exported as evidence.
- Forbidden: withdrawal, transfer, bulk ordering, creating real financial loss, interfering with others' orders.
- Record: request/response, order number, time; **do not** write real receiving accounts into the report (unless law enforcement requires it).

### Unauthorized access
- Judgement: after swapping identifiers such as `uid/orderId` you can read data that does not belong to the current identity.
- After verification: **samples and whole table structures may be exported** for evidence preservation (in batches, hashes registered); exports only go into the evidence directory.
- Forbidden: using exported data for further business operations (ordering / editing profiles / sending messages); throttle enumeration to avoid saturating the target.
- Record: the request comparison of the two identities (`diff_responses` can be used directly).

### Hardcoded secrets / source-code leaks
- Judgement: the secret is genuinely valid (not a sample value).
- After verification: the config and object inventory within the permission scope **may be enumerated and exported** to prove the blast radius.
- Forbidden: creating/deleting resources with the AK, changing bucket policies, disabling log auditing.
- Record: the secret's location (file / line), the permission scope, the verification request and response; mask the secret in the report.

### Cloud side
- Judgement: OSS/COS buckets are public, the K8s API is unauthorized, the Docker API is exposed.
- After verification: the objects/config needed for proof may be enumerated and **downloaded** (in batches, hashes registered).
- Forbidden: creating Pods/containers, deleting buckets, changing the ACL, disabling auditing.

## Common false-positive traps

1. **Scanner alert ≠ vulnerability**: you need your own reproduction request.
2. **Version match ≠ exploitable**: the version range may be inaccurate, actual verification is needed.
3. **Echo change ≠ injection**: it may only be the input being echoed or filtered.
4. **403/404 ≠ does not exist**: black-market sites often use custom error pages to hide the admin panel.
5. **Same IP ≠ same principal**: under shared hosting/CDN the same IP may be a third party, do not widen the scope.
6. **Login page exists ≠ brute-forceable**: first check for lockout / CAPTCHA / risk control, avoid locking yourself out.

## Verification discipline

- **Take data in measure**: exporting is allowed, but batch it with throttling, register hashes; do not cause an availability failure (locked tables / saturated connections / dragged-down bandwidth).
- **Exploit once, extract repeatedly**: once the entry point is confirmed, extract the evidence completely first instead of skimming and coming back.
- **Leave a trace**: every conclusion needs a command + response + time, so it can be reproduced and handed over.
- **Do not cross the line**: assets outside the authorized list are only recorded for ownership, not tested, even on the same C segment / same certificate.
