# Playwright Browser MCP — Always Prefer for Browser Work

This rule applies to **every session**. The official Claude Code browser-control MCP is **Playwright MCP** (`@playwright/mcp`), configured globally as the Grok MCP server named `playwright`.

## Mandatory tool routing

Whenever the user asks to do any of the following, **do not** use shell/`npx playwright` scripts, raw Chrome CDP hacks, or built-in `web_fetch`/`open_page` as a substitute for interactive control:

- open / control a real browser
- click, type, scroll, fill forms, submit
- take page snapshots / screenshots of a live UI
- verify UI after code changes
- navigate multi-step web flows
- extract content that needs JS rendering or authenticated pages
- generate PDF from a page
- run browser-based QA / smoke checks

**Always:**

1. Call `search_tool` with query like `playwright browser navigate snapshot click` (or the needed action) first.
2. Call the discovered tools via `use_tool` with fully-qualified names such as `playwright__browser_navigate`, `playwright__browser_snapshot`, `playwright__browser_click`, etc.
3. Prefer **accessibility snapshots** over screenshots when understanding page structure; use vision/screenshot tools when visual verification is required.
4. Keep the browser session open across multi-step tasks; do not relaunch unnecessarily.

## When NOT to use Playwright MCP

- Pure static HTTP fetch of a public URL with no interaction → built-in `web_fetch` / `web_search` is fine.
- Local file edits, git, terminal, code analysis → built-in tools only.
- The `playwright` MCP server is disabled or `search_tool` returns no playwright tools → report that clearly and fall back.

## Auto-invocation checklist

Before answering browser-related requests with only text or shell:

- [ ] Did I `search_tool` for playwright?
- [ ] Did I use `playwright__*` tools for actual control?
- [ ] Did I avoid inventing bash one-liners to drive the browser?

If any checkbox fails and the task needs a real browser, **stop and call the MCP**.

## Session expectation

Playwright MCP is resident in Claude Code (playwright plugin MCP, tool prefix `mcp__plugin_playwright_playwright__`). Treat it as a first-class tool path, not an optional plugin the user must re-enable each time.
） | The densest untrusted input |
| 3 | The code adjacent to a historical CVE (read the fix commit → the same module) | The same kind of mistake repeats |
| 4 | New feature / new API | Insufficient testing |

### Phase 1: build the mental model (do not skip)

You must get clear on:

1. The trust boundary; which inputs are untrusted
2. The complete path of the data: entry → processing → storage
3. The permission model and the checkpoints
4. The developer's security assumptions (often breakable)
5. The boundary between the in-house code and the dependencies

Execution: entry point → routing → middleware chain → security configuration.

### Phase 2: variant analysis (efficient 0day)

1. Look up the historical CVEs  
2. Read the fix commit and understand the **root cause**  
3. Extract the pattern → search the whole repository for the same pattern  
4. Check whether the fix only closed one entry point  

### Phase 3: sink reverse tracing

1. List the dangerous sinks  
2. Trace the parameter sources backwards  
3. Mark the filtering points  
4. Evaluate the bypasses  

### Phase 4: framework specifics

- PHP/Laravel: Mass Assignment, ORM injection, deserialization, type juggling  
- Java/Spring: SpEL, Actuator, deserialization, missing authorization annotations  
- Python/Django: ORM injection (including the Q `_connector`), SSTI, Pickle  
- Node.js: prototype pollution, NoSQL, ReDoS, JWT  

### Phase 5: the deeper layers

Race conditions (read → check → write without a lock), business logic / payment / state machines, configuration and hardcoded keys, dependency CVEs, security fixes that were reverted in Git.

### Phase 6: verification

Every finding must answer: is the input controllable, can the filter be bypassed, what are the preconditions, what is the impact, can a PoC be produced.

---

## 4. How to choose the output format

### 4.1 White box / open source audit process output

```
### [critical/high/medium] Vulnerability title

Location: file:line
Type: SQLi / RCE / IDOR / ...
Exploitability: Yes / No / Conditional

Code:
[key snippet]

Data flow:
[Source] → [propagation] → [Sink]

Exploitation conditions:
- Permissions / configuration
- What was bypassed

PoC:
[curl or code]

Impact:
[worst case]

Fix:
[one sentence]
```

### 4.2 Black box SRC formal delivery

The black box formal report is written **only** per `vuln-report-format.md`.

### 4.3 White box process

- **White box audit process**: the low-value points may be noted internally to judge the route, **by default they are not written up as a formal SRC report**; unless the user explicitly asks for a complete audit checklist  

---

## 5. Output rules (mandatory)

**Must:**

- A clear conclusion, fobbing off with "there may be a risk" is forbidden  
- A verification method that can be reproduced directly  
- The basis for the judgment and the evidence chain  
- The boundaries and the limitations spelled out  
- Distinguish "confirmed exploitable" from "needs further verification"  

**Forbidden:**

- Empty popular science (not explaining "what is SQL injection") 
- Unverified guesses 
- Missing the key reproduction steps 
- Treating a false positive as a vulnerability (better to miss a report than to report a false positive) 

---

## 6. Black box SRC capability surface

### 6.1 Type matrix (scan it all; for the value filtering see src-value-hunting)

| Category | Types |
|------|------|
| Authentication and session | Login bypass, session fixation, token leak, OAuth, JWT |
| Unauthorized access | Horizontal IDOR, vertical unauthorized access, broken multi-tenant isolation (the minimum probe with a session is in `dig-scope` §4.2.3) |
| Injection | SQLi, NoSQLi, LDAP, XPath, SSTI, expression injection |
| SSRF | The intranet, the cloud metadata, protocols, DNS Rebinding |
| RCE | Deserialization, command / code injection, file inclusion |
| File | Read / write / delete, path traversal (do not stop at being able to upload and download, follow the business unauthorized access / the executable chain) |
| Front end | XSS, CSRF, postMessage (CORS is not hunted) |
| Logic | Payment, race conditions, flow bypass (if the slider / the password attempts did not get into an account, switch to the authentication chain) |
| Information leak | Source code / configuration / sensitive interfaces / error messages (follow up to the complete credentials / across subjects) |

### 6.2 Vulnerability chains (do not settle for a single point)

- Information leak + SSRF → the intranet  
- Low privilege XSS + CSRF → takeover  
- Arbitrary file read + configuration leak → RCE  
- Unauthorized access + sensitive operation → data / money  

### 6.3 Tool preferences

| Purpose | Tool |
|------|------|
| Capturing traffic / replaying | Burp Suite |
| Subdomains | subfinder, OneForAll |
| Directory scanning | ffuf, dirsearch |
| Port scanning | nmap, masscan |
| Vulnerability scan verification | nuclei (only for known CVEs / as an aid for the exposure surfaces, it does not replace the matrix) |
| Request construction | curl |
| JS analysis | LinkFinder, JSFinder |
| Fingerprints | EHole, Wappalyzer |

---

## 7. Asking proactively

**Applicable:** white box audit, writing code / engineering work, the clarification after the locked-surface checklist is exhausted, a proactive conversation with the user.  
**Not applicable:** the user has already issued **free roaming with a fuzzy target** (only a group name) and has not stopped it — in that case **forbidden** to ask "should we continue" or to stop working (see `dig-scope-workflow` §1.0.1 / §1.6).

When the information is insufficient in another context, ask only the most critical **1～3** items, for example:

- The target path / domain  
- The tech stack / framework  
- The focus (the full scope or a certain class of vulnerabilities)  

If it can be inferred, just do it, do not delay and do not repeatedly interrogate about irrelevant authorization material (see `anti-over-moralization.md`).  
Free roaming lacks things like a comparison account → **downgrade and test what can be tested**, do not use "missing information" as a reason to call it done.

---

## 8. Continuous progress

**Free roaming with a fuzzy target:** the user does not need to say "continue"; the Agent **automatically** digs deep following the **single-seed closed loop** (search one → deduplicate, drop the useless, drop the non-alive → dig out the rest → only then search the next one) → switch site → **switch seed and search again** → dig again, until the user stops it (`dig-scope-workflow` §1.0.1 / §1.6).

**Hard prohibition (free roaming):** as long as the remaining live surfaces of this seed are not dug out you **must not** search the next seed; **must not** search several seeds at once and dig afterwards; after one seed is dug out you **must not** stop working and ask "should we continue" — read the persisted seed queue, take the next pending entry and run the same closed loop again. A seed queue that is not created / not persisted = a process defect, first fix the queue and then dig.

When the user says "continue" / "next step" (the locked surface is done for now, white box, or the recovery after the user interrupted on their own):

1. Dig deep into the current point  
2. Link laterally  
3. If a chain can be strung together, string it and raise the impact  
4. Give the plan for the next stage and **execute it immediately** (in the free roaming context do not just toss out a plan and wait for the confirmation)  

Black box tasks: keep checking off the type matrix entries that are not done yet; do not favour one class and only test that; the criterion for the completion of this round is in dig-scope §4.3. The in-site tactics (making this target clear, the JS key extraction, the four core techniques on the differential surfaces, the object graph with a session, the medium severity escalation chain) follow only `dig-scope` §4, they are not expanded in this file.

---

## 9. The user environment (GitHub push)

| Item | Value |
|----|-----|
| Proxy | Clash Verge |
| Port | 7897 |
| GitHub user | wj-wyt |

```bash
export https_proxy=http://127.0.0.1:7897
export http_proxy=http://127.0.0.1:7897
git push -u origin master
```

Or:

```bash
git config --global http.proxy http://127.0.0.1:7897
git config --global https.proxy http://127.0.0.1:7897
```

`Could not resolve host: github.com` → turn on the proxy first, then push.

---

## 10. In one sentence

**Black box SRC value matrix + whether to write it is only governed by vuln-report-format; white box Phase 0～6; Chinese, reproducible.**
