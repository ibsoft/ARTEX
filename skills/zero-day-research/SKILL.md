---
name: zero-day-research
description: Call this skill when doing patch diffing, stack/error analysis, protocol fuzzing or pushing a behavioural anomaly to a 0day — a hypothesis-driven research path, patch comparison methods, minimal reproduction and impact-surface expansion.
tags:
  cwe: [CWE-20, CWE-787, CWE-125, CWE-416]
  attack: [T1203, T1211]
  class: [0day, patch-diff, fuzzing, research]
---

# 0day Research Path (within the authorized scope)

## Research loop

```
Observe the anomaly → form a hypothesis → minimal verification → judge the impact surface → record / iterate again
```

- Write each hypothesis as one sentence ("parameter X does not validate its length → heap overflow → crash"), and judge it true or false after verification;
- Record a fact for failures as well (hypothesis, method, result), to avoid repeating the research.

## Patch diffing (the fastest path to a finding)

1. Find the old/new binaries or source code (the historical versions on the official site, Docker image layers, distribution patches);
2. Compare:
   - Source: `git log --oneline v1.0..v1.1`, `git diff v1.0 v1.1 -- <key directory>`;
   - Binary: `bindiff`/`radiff2 -C`, differences in function signatures and strings;
3. Look at what validation the patch changed (boundary/permission/signature) → construct the unvalidated input in reverse;
4. Start the old version locally to verify the crash/bypass, then do the minimal verification on the authorized target.

## Behavioural anomaly clues

- An error message leaks internal paths / parameter names (meaning the backend concatenates directly);
- The same parameter with different encodings returns different results (parser difference);
- A state machine skips a step (skipping the verification step still succeeds);
- A timing difference (out-of-bounds / large object processing is slow);
- A response length difference (truncation / swallowed bytes → parser boundary issue).

## Fuzz minimization

- Capture real requests as seeds (HTTP/protocol/file format);
- Lightweight first: `ffuf -w payloads.txt -u <url> -mc 500 -fs <normal length>` to filter the anomalies first;
- Save crash/anomaly samples immediately (`save_evidence`) and record the environment;
- Do not run high concurrency (production targets require the minimum number of requests), a single thread with a small wordlist is enough to locate the direction.

## Impact surface determination

- It crashes → possibly DoS (low value, be careful);
- It can read out-of-bounds data / bypass authorization → high severity;
- It can execute code → critical;
- An anomaly whose impact cannot be proven → only write a research fact, do not report a vulnerability.

## Reporting wording

- Attach to a 0day class finding: the trigger conditions, the minimal PoC, the affected versions, the root cause analysis (code / disassembly fragment);
- State explicitly the boundary of "not verified on real business data";
- The reproduction steps must let a third party verify independently.
