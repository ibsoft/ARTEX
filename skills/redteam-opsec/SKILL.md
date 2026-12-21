---
name: redteam-opsec
description: "Invoke this skill when action traces and noise have to be controlled (authorized red-team exercises, blue-team adversary simulation, avoiding ban/WAF/EDR triggers): identity and infrastructure isolation, traffic pacing, log and trace discipline."
tags:
  cwe: []
  attack: [TA0005]
  class: [opsec, stealth, red-team]
---

# Operational security (OPSEC) quick reference

## Core principles

- **Every action must be explainable in origin**: test traffic inside the authorized scope should also be as low-noise as possible, to avoid harming the business;
- Once blocked by a WAF/EDR/ban, stop and analyze first; do not hard-force it from another IP (that widens the exposure).

## Identity and infrastructure

- Do not mix identities: use a different egress and UA for different tasks/different targets;
- The platform already provides an egress proxy pool (proxypool) and a MITM logging proxy — route test traffic through them;
- Do not build your own public C2, do not leave trusted long-term backdoors on the target (when an authorized exercise has its own rules, follow those rules).

## Traffic pacing

- Probe in small steps: single request → small group → batch; before a batch, confirm it will not trigger risk control;
- Rate-limit login/SMS/payment interfaces (≥2s/request), do not run them concurrently;
- Use a large wordlist for brute force only when authorized and explicitly allowed, and check the lockout policy first.

## Traces and logs

- Record the path of uploaded tools/scripts and clean them up before the task ends (within the authorized scope);
- Do not write plaintext markers on the target; when a marker is needed, use a harmless, explainable file name;
- Every action has traffic/command records (the platform logs automatically); the report only cites real records.

## Alerting and abort

- On finding a target alert / captcha escalation / blocked connection → record the phenomenon, pause that class of requests, change direction;
- On a blue-team response (ban/honeypot) → write a fact and report to the operator, do not fight back on your own;
- Honeypot identification: an overly smooth path, an abnormally open service, data that does not match the business → verify first, then go deeper.
