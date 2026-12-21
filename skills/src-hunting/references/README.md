# Knowledge base index

Practical methodology / test checklists / scenario matrix. Used together with the `SKILL.md` workflow.

## Usage conventions

- On entering a target, read the short table first; if it matches, open the corresponding module to see the details. If the file is short, open it in full; for very long ones, open the named section first and keep going if it is not enough. Do not read through this directory for every target
- Only open a dedicated topic file when an `*src-experience.md` file exists on disk; not having one is not a gap. Opening `SKILL.md` no longer brings the group diary
- The short table and "injection / SSRF / XSS / RCE" are not the ceiling. This site goes through the full type matrix; the four core techniques are fired at differential surfaces (to avoid a hollow result), it is not only about testing these four classes, and it is not spraying `'` on every path. With a session, unauthorized access / logic is just as hard as the four core techniques (`dig-scope` §4.2.3)
- Convenience and capability first; saving tokens is a side effect and does not block opening a module
- The techniques named in the short table are searched by title. For long fat files that have pointers, only keep the practical Chinese text + the pointer section; forbidden / almost-never-reported files have been collapsed into one line. Technique rows are not deleted, and "counts as a hit" is not lowered.
- In-document jumps have already been changed to real files in this directory (`idor-test.md` and the like); do not follow `../xxx/SKILL.md` anymore
- When there is a conflict with `~/.grok/rules`, **the rules win** (what to hunt `src-value`; CORS is not hunted `cors-vuln-report-priority`; whether to write it up `vuln-report-format`)
- **`cors-test.md` / `llm-security-test.md`: not hunted / forbidden to open for jailbreaks.** `401-403-bypass.md` does not grind the login HTML.
- Official SRC report format: `~/.grok/rules/vuln-report-format.md`

## File list

| File | Description |
|------|------|
| the short table | Vulnerability hunting technique index (one line / pointer; the body text stays in each module) |
| `401-403-bypass.md` | **Forbidden to open to grind the login HTML** (already collapsed into one line); business API 401 you fire yourself on the spot |
| `api-gateway-test.md` | API gateway |
| `agent-tool-exec-test.md` | Real tool execution through a conversational endpoint (not jailbreak, not cloud IDE RPC) |
| `authbypass-test.md` | Authentication bypass (password change without login / IDaaS + short table pointers; the English encyclopedia has been cut) |
| `cache-poisoning-test.md` | Cache poisoning / cache deception (original + additions) |
| `clickjacking-test.md` | Missing header, not written up (already collapsed into one line) |
| `cloud-ide-codex-rce-chain.md` | Cloud IDE / Codex family: weak credentials → RPC RCE → cluster / API key chain (pointers are in the short table) |
| `cors-test.md` | **Not hunted, do not open** (already collapsed into one line) |
| `crlf-injection-test.md` | Almost never reported (already collapsed into one line) |
| `csp-bypass-test.md` | Almost never reported (already collapsed into one line); XSS goes through `xss-test.md` |
| `csrf-test.md` | Topic knowledge (imported or merged from hack-skills) |
| `csv-formula-injection-test.md` | Almost never reported (already collapsed into one line) |
| `dangling-markup-test.md` | Almost never reported (already collapsed into one line) |
| `dependency-confusion-test.md` | Almost never reported (already collapsed into one line) |
| `deserialization-test.md` | Topic knowledge (imported or merged from hack-skills) |
| `dns-rebinding-test.md` | Almost never reported (already collapsed into one line); SSRF goes through `ssrf-test.md` |
| `el-injection-test.md` | Topic knowledge (imported or merged from hack-skills) |
| `email-header-injection-test.md` | Almost never reported (already collapsed into one line) |
| `file-upload-test.md` | File upload (STS / bucket listing / share authorization pointers and the like) |
| `ghost-bits-cast-test.md` | Ghost Bits principles + common characters + formula; the two byte-by-byte tables have been cut |
| `graphql-test.md` | GraphQL (original + additions) |
| `hpp-test.md` | Almost never reported (already collapsed into one line) |
| `http-host-header-test.md` | Topic knowledge (imported or merged from hack-skills) |
| `http-smuggling-test.md` | Request smuggling (original + additions) |
| `http2-attacks-test.md` | Almost never reported (already collapsed into one line); smuggling goes through `http-smuggling-test.md` |
| `idor-test.md` | Unauthorized access (Chinese main line + short table pointers) |
| `info-leak-test.md` | Information leak |
| `injection-test.md` | Injection (OR+total / email subscription iframe / SSTI probing; the English encyclopedia has been cut) |
| `insecure-scm-test.md` | Topic knowledge (imported or merged from hack-skills) |
| `jndi-injection-test.md` | Topic knowledge (imported or merged from hack-skills) |
| `js-reverse-guide.md` | JS reverse engineering |
| `llm-security-test.md` | **Forbidden to open as a jailbreak tutorial** (already collapsed into one line); conversational tools go through `agent-tool-exec-test.md` |
| `logic-test.md` | Business logic (payment / flow + merchant promotion binding) |
| `oauth-jwt-test.md` | OAuth/JWT/SAML/OIDC (original + multi-source additions) |
| `open-redirect-test.md` | Topic knowledge (imported or merged from hack-skills) |
| `path-traversal-lfi-test.md` | Topic knowledge (imported or merged from hack-skills) |
| `prototype-pollution-test.md` | Topic knowledge (imported or merged from hack-skills) |
| `race-condition-test.md` | Race condition (original + additions) |
| `recon-methodology.md` | Reconnaissance methodology |
| `ssrf-test.md` | SSRF (IMDS path difference / GOPROXY / object storage origin fetch) |
| `subdomain-takeover-test.md` | Topic knowledge (imported or merged from hack-skills) |
| `type-juggling-test.md` | Topic knowledge (imported or merged from hack-skills) |
| `waf-bypass.md` | WAF bypass |
| `websocket-test.md` | WebSocket (original + additions) |
| `xslt-injection-test.md` | Almost never reported (already collapsed into one line) |
| `xss-test.md` | XSS (Chinese opening + rare events + XSS→RCE / custom protocol) |
| `xxe-test.md` | Topic knowledge (imported or merged from hack-skills) |

**Total: 48 knowledge files** (excluding this README). The official SRC report format is not in this knowledge base: see `~/.grok/rules/vuln-report-format.md`. Only the format decides the severity, this knowledge base does not set it.
