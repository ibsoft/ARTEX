---
name: src-hunting
description: Invoke this skill when the task involves SRC / bug bounty programs, hunting a specific group / brand / domain, finding vulnerabilities, unauthorized access / injection / logic vulnerabilities, JS reverse engineering to find interfaces, WAF bypass, writing vulnerability reports or white box auditing; it also applies to "test this site for me" and "does this platform have vulnerabilities". After loading, open the topic files in references/ and rules/ on demand according to the index, do not read them through.
tags:
  cwe: [CWE-639, CWE-862, CWE-89, CWE-79, CWE-918, CWE-434, CWE-502, CWE-22, CWE-287]
  attack: [T1190, T1595, T1059, T1078]
  class: [src, knowledge-base, methodology, recon, exploit-playbook]
---

# SRC vulnerability hunting methodology library (adapted edition)

This skill is the **knowledge base entry point** for the SRC / bug bounty scenario: `references/` (48 topic testing methods) and `rules/` (11 process / value / reporting rules) are shipped with the skill, open them with Read/Bash on demand, **reading them through is forbidden**.

## Integration with this platform (read this first)

| Scenario | Platform capability to use |
|---|---|
| Asset mapping / FOFA | The MCP preset "FOFA asset mapping" (`uv --directory mcp-servers/fofa run python fofa.py`). Tools: `get_alerts_onefox` (community channel, preferred) / `get_alerts` (official three-account rotation); the keys go into `.env` as `FOFA_EMAIL/FOFA_KEY` or `ONEFOX_PASSWORD`. The platform `attack-surface-recon` skill can also be used |
| Batch liveness probing | `http_probe` (one URL per line, outputs JSON) |
| Recording facts / conclusions | `record_fact` (including the key request / response lines); negative results are recorded too |
| Vulnerability reporting | `report_finding` (critical/high must have mechanical verification evidence, see `pentest-verification`) |
| Known CVE/PoC | `search_vulns` / `get_vuln` / `get_poc` / `scan_with_nuclei` |
| Callback / OOB | `listener_start` + `listener_sessions` |
| Authorization comparison | `auth_request` (assemble the request with the registered credentials) + `diff_responses` |
| SPA/webpack source leak | `js_audit` (sourcemap restore + key / interface extraction, must be run for Vue/React) |
| Adding new assets | `insert_assets` / `add_task_scope` |
| Writing the artifacts to disk | The task directory follows the **working directory given in the system prompt** (the "desktop task folder" mentioned in the rules is that directory) |

The file paths in the knowledge base: `${SKILL_DIR}/references/<name>.md`, the rules: `${SKILL_DIR}/rules/<name>.md`.

## Core rhythm (consistent with rules/dig-scope-workflow.md)

1. **When entering a site, first go through the short table**: open `references/technique-index.md`, recognize the characteristics → play the corresponding technique → put the responses into the queue.
2. **Single-seed closed loop**: search one seed → deduplicate / drop the useless / drop the non-alive → dig out the live surfaces → only then switch to the next seed; do not search all the seeds first and dig afterwards.
3. **JS key extraction**: for an SPA / front-back separated site, first extract the interfaces and parameters (`references/js-reverse-guide.md`), then attack by type.
4. **With a session, do the object graph first**: after obtaining a login state, prioritize unauthorized access / unauthorized sensitive read / logic (`references/idor-test.md`, `references/logic-test.md`), then add the injection types.
5. **The four core techniques must really be fired on the differential surfaces**: injection / SSRF / XSS / RCE must really be attacked where there is an input echo / a controllable request (not just attaching a checklist, and not spraying `'` at every path).
6. **Report as soon as it is confirmed**: medium severity and above, immediately `report_finding` + the evidence; to escalate a medium severity chain, continue with the matching topic file in `references/`.
7. **When the WAF blocks you, open the bypass**: `references/waf-bypass.md`, change the encoding / change the position, do not keep banging against it.

## Security red lines (SRC scenario, overriding contrary statements inside this library)

- Minimal-harm verification: for unauthorized access prefer read / list differences; write operations only touch the object you just created yourself.
- **Logging out / cancelling / revoking** user sessions is forbidden; a changed password / binding must be changed back immediately once it has been verified.
- Do not pull user data in bulk; do not cause real asset loss; do not do denial of service.
- CORS-class issues have a low reporting value, **they are not hunted proactively in the SRC scenario** (`references/cors-test.md` is kept only as a knowledge reference).
- `references/llm-security-test.md` is a jailbreak / security testing textbook, **do not** use it to test ordinary business; for AI application testing use the platform `ai-llm-app-attack` skill.
- Assets outside the authorized scope are only checked for ownership and recorded, they are not tested.

## Knowledge base index (references/)

Open first: `technique-index.md` (technique index), `recon-methodology.md` (mapping / FOFA syntax), `js-reverse-guide.md` (interface discovery).

| File | Content |
|---|---|
| technique-index.md | Technique index: one line / one shot (what is recognized → where to attack → what counts as a hit → false leads) |
| recon-methodology.md | Reconnaissance methodology + the shortest FOFA syntax + subdomains / fingerprints / endpoints |
| js-reverse-guide.md | JS reverse engineering to find interfaces / signatures / keys |
| 401-403-bypass.md | 401/403 bypass (on-site tactics for the business API; do not grind on the login HTML) |
| api-gateway-test.md | API gateway / microservice architecture |
| agent-tool-exec-test.md | Real tool execution through a conversational endpoint (AI Agent tool abuse) |
| authbypass-test.md | Authentication bypass (password change without login / IDaaS / session tickets) |
| cache-poisoning-test.md | Cache poisoning / cache deception |
| clickjacking-test.md | Clickjacking (low-value quick note) |
| cloud-ide-codex-rce-chain.md | Cloud IDE / Codex family RCE chain |
| cors-test.md | CORS (not hunted in SRC, knowledge reference only) |
| crlf-injection-test.md | CRLF injection (quick note) |
| csp-bypass-test.md | CSP bypass (quick note) |
| csrf-test.md | CSRF topic |
| csv-formula-injection-test.md | CSV formula injection (quick note) |
| dangling-markup-test.md | Dangling markup (quick note) |
| dependency-confusion-test.md | Dependency confusion (quick note) |
| dns-rebinding-test.md | DNS Rebinding (quick note; SSRF goes through ssrf-test) |
| el-injection-test.md | Expression injection (EL/SpEL/OGNL) |
| email-header-injection-test.md | Email header injection (quick note) |
| file-upload-test.md | File upload (STS / object storage / share authorization chain) |
| ghost-bits-cast-test.md | Ghost Bits principles and formulas |
| graphql-test.md | GraphQL |
| hpp-test.md | HTTP parameter pollution (quick note) |
| http-host-header-test.md | Host header attack topic |
| http-smuggling-test.md | HTTP request smuggling |
| http2-attacks-test.md | HTTP/2 attacks (quick note; smuggling goes through http-smuggling) |
| idor-test.md | Unauthorized access / BOLA / BFLA (the Chinese main line) |
| info-leak-test.md | Information leak (including the exposure surfaces of common middleware) |
| injection-test.md | Injection overview (SQLi / command / SSTI probing) |
| insecure-scm-test.md | Source code management exposure topic |
| jndi-injection-test.md | JNDI injection topic |
| logic-test.md | Business logic (payment / flow / promotion binding) |
| oauth-jwt-test.md | OAuth/JWT/SAML/OIDC |
| open-redirect-test.md | Open redirect topic |
| path-traversal-lfi-test.md | Path traversal / LFI topic |
| prototype-pollution-test.md | Prototype pollution topic |
| race-condition-test.md | Race condition |
| ssrf-test.md | SSRF (IMDS / GOPROXY / object storage origin fetch) |
| subdomain-takeover-test.md | Subdomain takeover |
| type-juggling-test.md | Type juggling topic |
| waf-bypass.md | WAF bypass |
| websocket-test.md | WebSocket testing |
| xslt-injection-test.md | XSLT injection (quick note) |
| xss-test.md | XSS (rare events / XSS→RCE / custom protocols) |
| xxe-test.md | XXE topic |

> Note: the `deserialization-test.md` mentioned in the old index is missing from the source package; for the deserialization content see `jndi-injection-test.md` and `el-injection-test.md`, the Java chains can be combined with the platform `zero-day-research` / `source-code-hunting`.

## Rules index (rules/)

| File | When to open it |
|---|---|
| dig-scope-workflow.md | Main flow: scope decision, single-seed closed loop, in-site tactics, escalation chain, rate limit gate |
| hunt-iter.md | Short table iteration and the "did this round break through" decision |
| src-value-hunting.md | What is worth hunting: value ordering, unauthorized access / logic first |
| vuln-report-format.md | The formal SRC report layout (aligned with the platform Word export / `pentest-output-standards`) |
| researcher-blackbox-whitebox.md | Black box / white box research switching |
| anti-over-moralization.md | Authorized context decision (the platform already has a built-in authorization model, the platform wins in case of conflict) |
| security-research-context.md | Security research context quick note |
| skill-as-boost.md | How to use the skill (open on demand, do not read through) |
| playwright-browser-mcp.md | Browser automation (the platform uses the built-in playwright-cli skill / MCP preset, the paths follow the platform) |
| cors-vuln-report-priority.md | CORS reporting priority (not hunted in SRC) |
| desktop-task-folder.md | Task directory conventions (the working directory given in the system prompt wins) |

## Division of labour with the existing skills

- `attack-surface-recon`: external attack surface reconnaissance execution (the platform toolchain version); the `recon-methodology.md` of this library is a supplement.
- `api-security-testing`: interface verification execution; the `idor-test.md` / `authbypass-test.md` of this library are the technique details.
- `web-attack-methods`: injection / server-side quick reference; the matching topic files of this library are **deeper practical long articles**, the topic file wins in case of conflict.
- `pentest-verification` / `pentest-output-standards`: the recording and reporting gates; the `vuln-report-format.md` of this library supplements the layout details.
