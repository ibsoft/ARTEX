---
name: vuln-hunting
description: Invoke this skill when doing "active vulnerability hunting" in an authorized penetration test — finding new vulnerabilities from the target's actual behavior without relying on known CVEs (unauthorized access, logic flaws, race conditions, wrong resource assumptions, combination attacks, etc.). Use it when the planner wants to dispatch an intent of the "deeply hunt for unknown vulnerabilities in a given feature/interface" kind, or when a worker finds some behavior suspicious but cannot find a known CVE for it.
tags:
  cwe: [CWE-269, CWE-284, CWE-862, CWE-639, CWE-362, CWE-841, CWE-200, CWE-20, CWE-330, CWE-670]
  attack: [T1190]
  class: [authz, idor, race, enumeration, state-machine, logic, input-validation, combination]
---

# Vuln Hunting (Active Vulnerability Hunting Methodology)

Under an **authorized** engagement, find **vulnerabilities without a public CVE** in the target's **actual behavior**.

This skill is not a "vulnerability checklist"; it is **a thinking model that switches dimensions**: ask the same feature from a different angle and the answer may be different.

---

## Boundaries and Prohibitions (Must Read · Crossing Them Is Out of Scope)

| Allowed | Forbidden |
|---|---|
| Do **low-impact verification** within the authorized scope (read your own data, modify your own test data) | Destructive operations (deleting data, formatting, modifying other people's data) |
| Compare with **two identities** (your own low-privilege account vs your own high-privilege account) | Escalating privileges to an account that is not yours, changing other people's passwords |
| Use a **small scale** for concurrency/race verification (2~5 concurrent) | Large-scale stress testing, denial of service, flood |
| Read the data you are entitled to access to prove unauthorized access | Bulk database dumps, wide-scale reading of unrelated data |

**Decision criterion**: your verification must "**prove existence**", not "**cause damage**".

---

## Core Principle: Switch Dimensions, Not Payloads

The same interface and the same feature yield different problems when you **look at them from another dimension**. While hunting, do not only think "swap the payload and hit it again" — that is spinning inside a single dimension.

**Seven dimensions** (each has concrete techniques below):

### Dimension 1: Object Displacement — What happens when you call it as a different identity/role?

**Core question**: this operation succeeds when "you are you"; if **you are somebody else**, what happens?

Concrete techniques:
- **Horizontal unauthorized access**: replace the object ID in the request with **another object under your own account** (`user_id=1002` → `1003`). Success = unauthorized access.
- **Vertical unauthorized access**: change the role/permission field in the request to **higher privileges** (`role=user` → `role=admin`). Success = privilege escalation.
- **Unauthenticated call**: **remove entirely** the auth header/cookie and call the interface directly. Success = missing authentication.
- **Object type confusion**: change the type of the ID in the URL (`/order/123` → `/order/abc`, negative numbers, huge numbers, `0`).

**Verification point**: both accounts must be **your own** (low-privilege + high-privilege); prove it with the difference.

**How to compute the difference**: use the `diff_responses` tool — it compares the **structural differences** of two responses (status code, JSON key set, value differences) and automatically filters out noise such as timestamps/trace ids/random strings. **The extra keys are often the data obtained through unauthorized access**.
Usage: save each of the two responses to a file with `curl -i` (store them in this intent's working directory), then pass `file_a`/`file_b` to `diff_responses`.
**A difference is not a vulnerability by itself** — the tool tells you "where they differ"; whether it is a vulnerability is for you to judge with the semantics (for example, a differing `role` field is privilege escalation, a differing `email` is only different data).

### Dimension 2: Process Decomposition — What happens if you skip one step?

**Core question**: a normal business flow has three steps A→B→C; what happens if **you only do C**?

Concrete techniques:
- **Skip the validation**: the registration flow requires verifying the email, call the "set password" step directly
- **Skip the payment**: placing an order requires payment, call the "ship" interface directly
- **Skip the review**: content must be reviewed, call the "publish" interface directly
- **Call the follow-up interface directly**: pick a "last step" from the captured front-end traffic and call it directly
- **Replay**: resend a successful request as is (check the idempotency — it may charge or ship twice)

**Verification point**: find the step "the front end called but the back end did not validate the prerequisite state".

### Dimension 3: State Machine — Does the same interface behave differently in different states?

**Core question**: orders/tickets/approvals have a lifecycle; what happens when you call them **in a state where they should not be allowed**?

Concrete techniques:
- **Illegal state transition**: confirm the receipt without payment, publish without review, cancel an already cancelled order
- **State rollback**: run a completed flow again (roll back the approval, revoke the refund)
- **Race condition**: submit the same operation **concurrently** (2~5 concurrent) and see whether duplicate processing appears
  - Typical: concurrent ordering oversell, concurrent coupon redemption, concurrent transfer
  - Technique: send N copies of the same request **at the same time** (use `for i in $(seq 5); do curl ... & done; wait`)
  - Key point: **first check whether a uniqueness constraint exists** — most races with a unique index are not exploitable, do not waste time

**How to compute the difference**: take one response from the same interface in the "legal state" and one in the "illegal state", and compare them with the `diff_responses` tool — **a different status code or response body structure** means the server took a different branch for the illegal state (it may not validate, or it may only be blocked on the front end).

### Dimension 4: Data Boundaries — Where does the data come from, pass through whom, and go to where?

**Core question**: **which inputs are attacker-controlled**, yet the system treats them as trusted data?

Concrete techniques:
- **Trust boundary**: does the back end trust the fields in the front-end JS (`isAdmin`, `price`, `userId`)?
- **Hidden parameters**: change a parameter that does not appear in the UI (`role`, `is_vip`, `status`) and see whether the back end honours it
- **Injection points**: everywhere that flows into SQL/commands/templates/LDAP/expressions
  - Finding them: `grep` the source code (if available), or watch the error messages and the parameter echo
- **Second-order injection**: store it first (comment/nickname/note), then let it be parsed somewhere else

**Verification point**: **proving controllability** matters more than "finding a suspicious parameter" — you must see that it influences the result.

### Dimension 5: Resource Assumptions — What does the service assume?

**Core question**: what happens if this assumption does not hold?

| Assumption | How to break it | Consequence |
|---|---|---|
| **Uniqueness** | Submitting twice at the same time | Oversell, duplicate issuance, duplicate redemption |
| **Ordering** | Skipping the middle steps and going straight to the last one | Bypassing the review, bypassing the payment |
| **Concurrency** | Operating on the same resource simultaneously | Race overwrite (TOCTOU) |
| **Quota** | Exceeding the limit/bypassing the counter | Bypassing the rate limit, getting something for free |
| **Size/length** | Overlong/oversized input | Truncation bypass, DoS, resource exhaustion |
| **Existence** | Referencing an object that does not exist | Null pointer, default allow |

**Verification point**: find the places where "the system assumed something but did not validate it".

### Dimension 6: Error Paths — How does the system handle errors?

**Core question**: you have tested all the normal paths; what happens **when something goes wrong**?

Concrete techniques:
- **Error message leaks**: change a parameter to an illegal value and see whether the error message contains a path/table name/key/internal address/SQL fragment
- **Swallowed exception**: a step failed, does the flow still continue? (do the later steps use default values?)
- **Insecure defaults**: on failure it allows by default, defaults to admin, defaults to skipping the validation
- **Error code differences**: the same interface returns different results for "does not exist" and "no permission" → **enumerable**
  - Technique: sweep the ID upward from 1 and compare the status code/response length/response body differences
  - **Use `diff_responses` to compare the "exists" and "does not exist" responses**: different status code or different JSON key set → it is enumerable
  - **Precondition**: the two responses must be **the same identity, the same parameter shape** (only one ID value changed), otherwise the difference is noise, not signal

### Dimension 7: Combination — What about two individually harmless operations combined?

**Core question**: each one looks normal on its own, but **combined** they are not.

Concrete techniques:
- **Privilege escalation chain**: low-privilege can edit the profile → the profile has a field that grants escalation → change it and you escalate
- **Stored XSS**: write it in (comment/upload) → it triggers when others view it → take a high-privilege cookie
- **Cache poisoning**: the content was changed but the cache was not cleared → others see yours
- **Upload + parsing**: upload a file → the back end parses it → the parser has a hole (XXE, path traversal, SSRF)
- **Replay + parameter swap**: call it normally once to get a token/ticket, then use that token on a different object

---

## Hunting Workflow (Follow It, Do Not Skip Steps)

```
Step 0  Select the target    —— one concrete interface/page/flow (not "the whole site")
Step 1  Establish baseline   —— use it normally once, capture the full traffic (traffic_search / browser capture)
Step 2  Map the state/role   —— What roles are there? What states? What steps? What parameters?
         map of this feature   ★ This step cannot be skipped, skipping it means blind shooting
Step 3  Walk the dimensions  —— follow the 7 dimensions above, ask the core question of each
Step 4  Find the difference  —— the difference between the success and failure outcomes (response code/length/content/side effects)
Step 5  Minimal verification —— reproduce with the fewest possible steps, confirm it is not accidental
Step 6  Reproduce another   —— hit it once more with a different parameter order/different client/different identity
                             (★ Adversarial self-check: falsification is as valuable as confirmation)
Step 7  Write it back        —— really triggered + reproducible evidence + passed step 6 → report_finding
                             otherwise → record_fact (record an inferred entry: the suspect point + why it was not confirmed)
```

---

## The Difference from "Known Vulnerabilities"

| | Looking up CVEs | Hunting 0day |
|---|---|---|
| Basis | Public vulnerability databases | **The target's own behavior** |
| Starting point | "What vulnerabilities does this component have?" | "What is abnormal about this feature?" |
| Tools | `search_vulns` / `search_recent_critical` | Traffic review + parameter comparison + concurrency scripts |
| Output | "possibly affected" → needs an actual trigger | Directly "a real triggered defect" |

**The two are complementary, not substitutes**: first use CVE intelligence to attack the "known surface" (fast), then use this methodology to attack the "unknown surface" (slower but it may yield high-value results).

---

## Common Failure Modes (Self-Check)

| Failure mode | Symptom | Correction |
|---|---|---|
| **Blind shooting** | Guessing parameters without looking at the traffic | Step 1 must capture the baseline traffic first |
| **Spinning in one dimension** | Repeatedly swapping SQL payloads and encodings | Stop, and go through all 7 dimensions |
| **Treating a "version hit" as a vulnerability** | Reporting a finding as soon as a CVE is found | A finding requires an **actual trigger** |
| **Reporting without reproducibility** | Recording a finding after clicking manually once | It must be reproduced once via another path |
| **Crossing the line** | Deleting data, stress testing, escalating to another person's account | Use only **your own two accounts** for the comparison |
| **Wide-scale reading** | Exporting the whole database with one script | To prove unauthorized access you only need to read **one** unauthorized object |

---

## Companion Tools (Local)

| Purpose | Tool |
|---|---|
| See the real requests/responses | `traffic_search` / `traffic_get` / `traffic_blob` (query the traffic first, do not repeat the curl) |
| Get the interface inventory | the `api_contract` tool (read the target's OpenAPI/Swagger contract — more accurate than a crawler); without a contract use katana / the `api-recon` skill |
| Modify a packet and replay it | `curl` / `python3` scripts (write them into this intent's working directory) |
| Concurrency race verification | `python3` scripts (2~5 concurrent, small scale) |
| Parameter difference comparison | the `diff_responses` tool (structured diff of two responses, automatically filters noise such as timestamps/trace ids) |
| Directory/parameter enumeration | `ffuf` / `feroxbuster` / `gobuster` |
| Interface enumeration | `katana` / the `api-recon` skill |
| Web fingerprint | `whatweb` / `httpx` / `wafw00f` |
| Host/service side | `nmap` / `naabu` |

**Middleware protocol topics** (MQTT/AMQP/Mongo/MySQL/PostgreSQL/Redis/SOAP/GitLab/network devices) are in the "Middleware Protocols" group of the "Host Environment" page — once installed you can talk to the target directly with the corresponding library.

---

## Reference

`reference.md` —— the detailed checklist of each dimension, the common payload shapes, and the evidence record template.
