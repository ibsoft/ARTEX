# Authorization boundary: active testing vs evidence preservation

> This file takes precedence over any "how to attack" statement inside this skill. When anything is
> uncertain, ask the client / legal counsel first; do not replace "technically possible" with "legally permitted".

## 1. Written authorization (or law-enforcement cooperation documents) must be obtained in advance

- Any active scanning, port probing, directory brute force, vulnerability verification
- Logging into the admin panel, exporting data, uploading files, executing commands
- Internal lateral movement, privilege escalation, credential acquisition and reuse
- Testing third-party infrastructure (CDN, payment institutions, cloud vendors)
- Social engineering, phishing, domain takeover, supply-chain contact
- **Any active operation against cross-border targets** (judicial assistance required)

The authorization document should state at least:
1. The authorizing party (commissioning unit / rights holder) and the entrusted party
2. The target list (domains / IPs / apps / official accounts, etc., specific enough to identify)
3. The time window
4. The permitted scope of actions (verification / exploitation / data extraction / post-exploitation), and whether data export is allowed
5. Data handling and confidentiality requirements
6. Contacts

## 2. Belongs to evidence preservation, does not constitute intrusion

- Browsing public pages, screenshots, screen recordings, timestamps, notarization
- Whois / ICP / PDNS / certificate / open-source intelligence lookups
- Account data proactively provided by the victim (with consent and recorded)
- Lawful seizure, imaging, sealing, integrity verification (performed by qualified authorities)
- **Static** analysis of public samples (no execution)

## 3. Explicitly forbidden (no authorization exempts these)

- Unauthorized login, authentication bypass, database dumping, planting a webshell
- DDoS, data tampering / deletion, ransomware encryption
- Unauthorized action against overseas targets
- Using payloads from public writeups directly against real targets
- Creating real fund movements (transfers, withdrawals, orders)
- Launching tests against unrelated third parties (users, payment institutions, cloud vendors)

## 4. Platform-side execution discipline

- Identifying a black-and-grey-market domain only changes the **playbook** (forensics first), it does not change the **authorization scope**; targets outside the authorization are never touched.
- All write-operation intents under black-and-grey-market domains should be explicitly marked `requires_confirmation` (manual confirmation required).
- The report must contain the "not done" items and the "boundary notes".
- Evidence collection follows the principle of minimum necessity: take only the minimum sample needed for proof, do not bulk-pull.

## 5. Common "out of bounds" misconceptions

| Misconception | Why it is dangerous |
|---|---|
| "The same C segment means the same crew" | Under shared hosting / CDN it may be an unrelated third party |
| "Read-only is harmless" | Unauthorized access is itself illegal; even data extraction within authorization must stay within the list scope, be throttled and traced |
| "I did not change any data" | Uploading files, writing configuration, creating resources are all write operations |
| "Nobody polices overseas sites" | Cross-border action requires judicial assistance; acting without it is extremely risky |
| "The public writeup did it this way" | The authorization status of those cases is unknown and cannot be used as a compliant precedent |
| "Let me just register with a small account first" | Registration generates data and may constitute unauthorized use of the business system |

## 6. Three situations where you must stop and ask

1. The target's ownership is unclear (same IP / same certificate but the principal is unknown)
2. The test may affect third parties (payment channels, CDN, shared databases)
3. Continued verification requires a write operation (upload, status change, order placement)

**How to handle it**: record the current evidence and the open questions, use `add_task_hint` or a report note, and wait for a human decision.
Do not "do it first and sort it out later".
