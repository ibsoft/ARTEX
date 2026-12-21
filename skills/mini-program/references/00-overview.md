# 00 · Methodology overview

## Standard flow

| Stage | Action | Output |
|---|---|---|
| 1 Information gathering | Mini-program name / AppID / owner / service domains / privacy policy / plugins / related official accounts | Asset table |
| 2 Getting the package | PC cache / Android / iOS; main package + subpackages + plugins; record the version and hash | `*.wxapkg` + SHA-256 |
| 3 Decryption and unpacking | V1MMWX decryption; restore the project tree; quality gate | Source tree + manifest |
| 4 Static audit | Routes / interfaces / secrets / cloud environment / signing / web-view / plugins | Interface list, secret list |
| 5 Traffic capture | PC Proxifier / emulator / iOS / transparent proxy | Real request samples |
| 6 Interface mapping | Walk every page; record token / openid; authorization matrix | Route table, interface × identity matrix |
| 7 Interface testing | Missing authorization / unauthorized access / logic / injection / upload / payment / cloud development | Candidate vulnerability list |
| 8 Minimal verification | Two accounts; IDOR ≤5 cases; no bulk; no real payment | PoC + request and response |
| 9 Evidence | Masking, hashing, timestamps, page paths, versions | Evidence package |
| 10 Reporting and retest | Submit per the template; retest after the fix | Report + retest conclusion |

## Differences from Web / APP testing

- The target is located not by URL but by **AppID + page path + cloud environment / function / collection**.
- The session state is `wx.login → code → code2Session → openid/session_key → custom token`, not a Cookie.
- Requests may be signed / encrypted; the report must explain how to decrypt / re-sign.
- Cloud development has no traditional URL; write down the envId, the function names, the collection names and the rules.
- The evidence must contain a screenshot or screen recording of the mini-program name / page path; record the WeChat version / base library version.
- A client-only "success" does not count; you must prove a change in the backend state / data.

## Three unique attack surfaces

1. **WeChat login and open data**: code2Session, session_key, unionid, getPhoneNumber.
2. **Cloud development (CloudBase)**: cloud functions, database rules, storage rules, HTTP API, shared environment, not-logged-in mode.
3. **WeChat open capabilities**: mini-program code / URL Link / Scheme, subscription messages, customer service messages, WeChat Pay, shipping information, content security, share / moments, cross-mini-program navigation.

## Deliverables list

- Asset table: AppID, owner, domains, cloud environments, plugins, related applications.
- Interface list: METHOD + URL + source file:line + authorization method + test status.
- Secret list: type + masked value + file:line + validity verification conclusion.
- Route table: main package / subpackage / plugin pages + high-value markers.
- Authorization matrix: interface × identity (anonymous / A / B / admin / expired / forged).
- Evidence package: requests and responses, screenshots, screen recordings, source lines, package hashes.
- Report: reproduction, impact, fix and evidence for every vulnerability.
