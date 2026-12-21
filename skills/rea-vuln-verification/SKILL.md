---
name: rea-vuln-verification
description: Invoke this skill when reversing or analysis has produced a "conclusion" that must be pushed to a "recomputable/reproducible minimal verification" — recomputing a signature algorithm, actually calling a hardcoded secret, actually hitting a reversed API once, a minimal PoC for a suspicious path (overflow/check bypass/weak encryption), verifying the behavior difference between two versions/two samples, and closing the evidence chain (the observation/inference/unknown split, cross-check records). Division of labor with pentest-verification — pentest-verification is the impact-ladder self-check before filing, this skill is the technical execution chain from reversing to verification; the two work one after the other.
tags:
  cwe: [CWE-321, CWE-327, CWE-798, CWE-489]
  attack: [T1587.004, T1200, T1059]
  class: [verification, reverse, poc, evidence]
---

# Reverse-engineering conclusion verification · rea methodology translation

> **Source**: this skill's methodology is translated and adapted from the `reverse-engineer-anything`
> skill of [morluto/rea](https://github.com/morluto/rea) (MIT License) and its
> `references/evidence-workflows.md` (upstream commit eac728f39d5daa45654ba29363b13fe45a383973).
> Only the methodology and the toolchain mapping are done here; no rea code is copied. The upstream source
> mirror is in `references/upstream/`, maintained by `scripts/sync-rea-skills.sh` at the pinned version.

## Trigger conditions

**Use this skill**: reversing has produced a secret/algorithm/API/suspicious path (from `rea-binary-reversing` /
`rea-app-behavior-analysis` / `binary-mobile-reversing`) and it must be turned into a **recomputable fact**;
or the behavior difference between two versions/two samples must be proven, a crash/out-of-bounds path reproduced, a static lead pushed to a minimal PoC.

**Do not use this skill**: pure Web parameter-level injection/unauthorized access verification → `web-attack-methods`; the impact-ladder
self-check before filing → `pentest-verification`; general hunting of an unknown vulnerability surface → `vuln-hunting`.

## Integration with the platform

| Scenario | Platform capability |
|---|---|
| PoC skeleton | `poc_scaffold` (sqli/ssti/lfi/ssrf/idor/jwt/upload/cmdi/race categories) generates a runnable skeleton, change the parameters and run it |
| Recompute/reproduce script | Bash + Python (host); the script and the output are written to disk into the runDir |
| Server-side verification | Reversed API → `session_login`/`http_request`/`auth_request` to hit the real API |
| Callback verification | For SSRF/blind classes use the platform `listener_start` callback (public oast domains are forbidden) |
| Evidence fixation | Values before/after the recomputation, the script, the output → `save_evidence`; conclusions → `record_fact` / `report_finding` |
| Crash/overflow path | gdb/pwntools (installed on the host as needed), only on your own samples |

## Core discipline (rea translation)

1. **Verification = recomputation, not restatement**: a reversing conclusion only counts when it is independently recomputed/reproduced.
   The signature algorithm must be implemented by you once and the results compared; the secret must actually call an API once; "it looks like it" is not verification.
2. **Minimal proof first**: make the cheapest proof first (the levels that can be proven are in the impact ladder of pentest-verification),
   do not write the PoC as a complete exploit chain for the sake of "completeness"; the exploitation only goes as far as proving the impact.
3. **Keep a cross-check at every step**: the value/request before the change, the request, the value after the change; record the difference as a "fact difference",
   do not infer motives; for what cannot be verified write "not verified + reason", do not fudge it.

## Workflow

### 1. Conclusion registration (set up the ledger first)

Pick the items to verify from the facts of the upstream skill and register them one by one:
`conclusion → source evidence → verification method (recompute/call/difference cross-check) → expected → actual → status`.
Finish one verification before starting the next, to avoid "conclusion after conclusion" and ending up unable to attribute.

### 2. Recomputation kind (signature/encryption/serialization)

```python
# skeleton: independently implement the reversed algorithm and compare the outputs with the same input
# input: the input samples in the reversing fact; expectation: the output matches the target/traffic output
```

- Restore the algorithm to a "recomputable" state: fill in the parameters (salt/IV/padding mode/encoding order), and state the basis of every step;
- Prefer **runtime facts** as the comparison target (the hook output of `rea-app-behavior-analysis` or the real values in the capture);
- Inconsistent → go back over the reversing conclusion and find the missing step (is a timestamp involved? lexicographic order? a random salt?).

### 3. Invocation kind (actually call the secret/API once)

- Hardcoded secret → call the API directly: being able to list data/call the API = L2/L3 evidence (rate it together with pentest-verification);
- Reversed API → build a request and access it for real: hit it once with no token/a low-privilege token/a swapped object id, and record the status and the differences;
- Checks that only the client does (signature/encryption) → focus the verification on **whether the server really validates it**: recompute the signature, tamper with the parameters
  and send it again, and see whether the server accepts it.

### 4. Path kind (minimal PoC for overflow/check bypass/weak encryption)

- Crash/out-of-bounds: a minimal triggering sample with gdb/pwntools (your own sample/test environment), record the crash point and the stack;
- Check bypass (root/certificate/signature): only on your own test package, proving "the traffic can be read / the check can be bypassed" is enough;
- Weak encryption (weak algorithm/hardcoded IV/key schedule) → prove it up to the level of "the traffic of that channel can be decrypted";
- Everything only goes as far as **proving the impact**, no complete backdoor/persistence (the red line is the same as in pentest-verification).

### 5. Difference cross-check kind (version/sample comparison)

- Same function: take the disassembly/hook output from each of the two versions and compare the differences line by line/byte by byte;
- Same API: hit it once with each of the two samples and cross-check the response differences;
- Write the conclusion as a "fact difference list"; the motive explanation is marked separately as inference.

### 6. Wrap-up (evidence chain and status)

- Every item to verify is closed out as: **verified (with the recomputation script + output) / partially verified (state which step is missing) / not verified (reason)**;
- Verified and reaching the impact ladder → `report_finding` (first pass the `pentest-verification` checklist);
- After everything is closed out, write one fact summarizing the ledger, for later intents/reports to reference.

## Output specification

- Recomputation script + input + output → `save_evidence` (the script being re-runnable is a hard requirement);
- Every fact must carry: the conclusion text, the verification method, the basis of the recomputation, the result and the confidence (observation/inference/unknown);
- Finding evidence must contain at least: the target, the method, the request/command, the raw response/output, the impact level (L0-L4);
- Not verified/partially verified must also be recorded as a fact — state the blocker, that is better than leaving it blank.

## Toolchain mapping (rea bridge → existing platform capability)

| rea capability | Platform implementation | Decision |
|---|---|---|
| Evidence referencing/paging/cross-check (evidence-workflows) | the fact/evidence system + the ledger discipline of this skill | Methodology mapping |
| `compare_functions` / `match_native_functions` | r2/Ghidra two-version cross-check + diff | Direct mapping |
| pwntools/pwndbg (bridge) | host gdb/pwntools, installed as needed | Reuse the host |
| Crash dump analysis (inspect_recorded_crash) | load the core in gdb and replay | Direct mapping |
| Server-side verification (no bridge equivalent, platform native) | session_login/http_request/poc_scaffold/listener | Platform native capability |
