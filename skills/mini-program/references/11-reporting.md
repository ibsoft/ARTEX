# 11 · How to write the report

## Structure

1. **Basic information**: mini-program name, AppID, owner, version, base library, WeChat version, device / OS, entry path / mini-program code, cloud environment ID.
2. **Vulnerability overview**: the type, the CWE / OWASP mapping, the severity, the impact scope.
3. **Reproduction environment and accounts**: the accounts A / B, the time, the IP, the authorization basis, the amount of test data.
4. **Reproduction steps**: numbered steps, the page path, the verbatim request / response, the A / B comparison, the key parameters highlighted.
5. **Impact and evidence**: the readable fields, the record count (≤5), the business impact; screenshots / screen recordings; the evidence hash.
6. **Root cause analysis**: frontend trust, a missing authorization on the backend, a wrong cloud rule, a signing / encryption defect, the payment state machine.
7. **Remediation advice**: backend authorization, cloud function validation, DB / storage rules, server-side price calculation, secret rotation, privacy rectification.
8. **Evidence attachments**: the Burp XML / project, screenshots, screen recordings, the request ids, the timestamps.

## Differences from a Web report

- Target identification: **AppID + page path + cloud environment / function / collection**, not a URL.
- Session state: `code→openid→token`; state the account, the openid (masked) and how the token was obtained.
- The requests may be signed / encrypted; explain how to decrypt / re-sign.
- Cloud development has no traditional URL; write the envId, the function names, the collection names, the rule configuration.
- The evidence must contain a screenshot or screen recording of the mini-program name / page path.
- Record the version / base library / WeChat version.
- A client-only "success" does not count; you must prove a change in the backend state / data.

## Grading reference

| Type | Common grading |
|---|---|
| Unauthorized access to sensitive data / admin interfaces | high/critical |
| Horizontal unauthorized access reading a large amount of sensitive user data | high |
| Ordinary unauthorized access (a small amount, not sensitive) | medium |
| Vertical unauthorized access to the admin backend | high |
| Payment amount tampering / zero-price purchase | critical/high |
| A cloud function performing an admin operation without authorization | high/critical |
| An open cloud database / storage read of the full data | high |
| A hardcoded AppSecret/AKSK (valid) | high/critical |
| Only a source leak / decompilable with no sensitive information | low/info (often rejected) |
| Privacy compliance issues | According to the regulatory reading, usually medium or high severity |

## Common rejection reasons

- Only the frontend / the response packet was changed and the backend did not accept it; no actual data.
- Reading public information / product data; nothing sensitive.
- Bulk reading / dumping the database.
- Using someone else's real account / phone number; the evidence is unusable.
- Not reproducible; the request / response / page path is missing.
- A duplicate of a known / repeated vulnerability.
- An asset / third party that is not authorized was tested.
- The payment vulnerability is only a theoretical guess / the sandbox does not take effect.
- Only "it can be decompiled / it is not hardened / the source leaks" but no sensitive information.

## Evidence requirements

- The verbatim request / response (or the platform traffic id).
- A screenshot of the page path / mini-program code.
- The A / B account comparison (masked).
- Source file:line (the path of the unpacked artifact).
- The package SHA-256, the tool version, the quality score.
- The reproduction command (curl / Python / the platform http_request parameters).
- The remediation advice is actionable (down to the interface / rule / configuration).
