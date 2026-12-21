---
name: blackgray-hunting
description: "Invoke this skill when the task is black-and-grey-market infrastructure takedown and forensics: target identification, evidence collection and preservation, fund-flow tracing and correlation analysis for gambling / fraud / SMS-receiving / payment-relay / fourth-party payment / device-cluster control / card-selling / site-cluster / clone-app operations; open references/ by index."
tags:
  cwe: [CWE-284, CWE-287, CWE-89, CWE-434, CWE-22, CWE-502, CWE-639, CWE-918]
  attack: [T1595, T1590, T1190, T1078, T1133]
  class: [blackgray, forensics, evidence, methodology, recon]
---

# Takedown of black-and-grey-market infrastructure · Vertical specialty

This skill is a vertical, specialist playbook: it narrows "generic penetration testing" down to
black-and-grey-market infrastructure, and it changes the deliverable from a "vulnerability list" into a "**transferable evidence chain**".

## When to use

Use it when the task target matches any of the characteristics below (make a deterministic call against the recognition signals in references/object-types.md first, do not go by feel):

- Gambling / lottery / card-and-chess / live-casino sites (including bulk site building via "site packages")
- Fraud sites: pig-butchering scams, fake investment / fake exchange, order-brushing task boards
- Porn traffic-diversion sites (trial view — top-up — off-site payment redirect)
- SMS-receiving platforms, card suppliers / cat pools, payment-relay platforms, fourth-party payment
- Cloud-control / cluster-control platforms, card-selling sites, black-hat SEO site clusters, clone-app distribution
- Required work: page forensics, fund-flow reconstruction, multi-site correlation analysis, handover material preparation

**Not applicable**: ordinary corporate SRC, routine government/enterprise penetration testing, purely internal lateral movement. Those go to the `src-hunting` /
`web-attack-methods` skills; this skill's playbook leans "forensics first, liberal data extraction, no availability damage", using it wrongly slows the job down.

## Integration with this platform (read this first)

| Scenario | Platform capability |
|---|---|
| Asset mapping (same-origin site clusters / same C segment / same certificate) | MCP "FOFA asset mapping"; prefer `get_alerts_onefox` |
| Bulk liveness probing and fingerprinting | `http_probe` (one round trip returns a whole batch of summaries) |
| Facts / conclusions into the database | `record_fact` (write the key request/response lines together; write negative results too) |
| Vulnerability reporting | `report_finding` (critical/high must carry mechanical verification evidence) |
| Known CVE/PoC | `search_vulns` / `get_vuln` / `get_poc` / `scan_with_nuclei` |
| Front-end source and secrets | `js_audit` (must run on Vue/React sites: interface inventory + AK/SK) |
| Authorization comparison | `auth_request` + `diff_responses` |
| Callback / OOB verification | `listener_start` + `listener_sessions` |
| Evidence attachments | `save_evidence` (register screenshots/samples/logs written to disk; exported with the report) |
| Knowledge capture | `kb_search` first to check playbooks; new playbooks go into the database via `record_fact`, written into the report's "Methodology" section at delivery |

## Core rhythm (black-and-grey-market specific)

1. **Reconnaissance characterization (4 minutes, characterize only, do not act)**: site type → tech stack → admin panel location → anti-analysis
   facilities (CDN/anti-red/domain rotation) → difficulty assessment. Produce facts, do not go deep. See `references/object-types.md`.
2. **Find the real entry point**: the breakthrough on a black-market site is **usually not on the main site**, but on
   - the admin panel (separate second-level domain / separate port / deployed apart from the main site)
   - neighbouring sites and the same C segment
   - historical assets (old domains, old IPs, test environments)
   - the interface inventory and hardcoded secrets in the front-end JS
3. **Rank weaknesses by payoff**: panel/middleware unauthorized access > weak credentials > injection > upload > logic flaws.
   See `references/weakness.md`.
4. **Same-origin bulk work**: site-package / site-cluster / card-selling systems are often one template copied. After confirming one entry point, use
   "same front-end asset hash / same certificate / same API path / same error page" to find siblings in the mapping data,
   then verify them one by one with variant hunting.
5. **Forensic-style data extraction (this skill's default stance)**: to prove a chain you may **export/download the data needed** — admin-panel users/orders/
   configuration/fund-flow samples, sample files, APKs, logs, **with no row-count or volume cap**. The requirement is "throttle in batches + full trace",
   not "read one record and stop".
6. **Evidence is the deliverable**: every conclusion needs a reproducible command + response evidence + timestamp; page-type evidence needs a snapshot.
   See `references/evidence.md`.

## Evidence-first principle (the biggest difference from ordinary penetration testing)

- The goal is not "report more vulnerabilities" but "**prove this chain to the point of handover**".
- All three evidence classes are required:
  1. **Technical evidence**: request/response, admin-panel screenshots, configuration exports, interface snapshots;
  2. **Time evidence**: a unified clock (UTC+8) and the collection time; the page must carry a verifiable time anchor;
  3. **Correlation evidence**: the same template/certificate/payment-receiving account/customer-service account links several sites together.
- Fund chain: order numbers, merchant numbers, receiving accounts, on-chain TXIDs, channels and split-settlement configuration are exported as the forensics require
  (written to disk in batches + hash registration); exports go only into the evidence directory.

## Reference files (open as needed)

| File | Contents |
|---|---|
| `references/object-types.md` | Business chains, page structure and recognition signals of the 9 site types |
| `references/overseas-gambling.md` | Overseas gambling / black-and-grey-market activity: roles and licences, white-label layering, seamless wallet, odds settlement, agent systems, payments and infrastructure |
| `references/infra.md` | The four anonymity layers: second-dial IP / cat-pool SMS receiving / cloud control / payment-relay payments; CDN and anti-red countermeasures |
| `references/weakness.md` | Weakness ranking, verification points, false-positive traps (no payloads) |
| `references/evidence.md` | Standards and checklists for the four forensics classes: web page / server / funds / correlation |
