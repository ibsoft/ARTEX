---
name: rea-app-behavior-analysis
description: Invoke this skill when the runtime behavior of the target app must be observed — process/file/network/call behavior, dynamic hooking and instrumentation, Android/iOS app runtime observation, Electron/browser JS runtime behavior, desktop process behavior, and the cross-check of "static conclusions" against "runtime facts". Covers frida/objection dynamic instrumentation, traffic capture (platform traffic/mitmproxy), process and syscall observation (strace/gdb), and browser and Electron runtime observation (playwright-cli/--inspect). Problems that static analysis cannot explain (which branch is really taken, the runtime value of a secret, the domain actually called) must go through this skill to obtain runtime facts — no guessing.
tags:
  cwe: [CWE-321, CWE-312, CWE-295, CWE-798]
  attack: [T1059, T1120, T1518, T1409]
  class: [mobile, dynamic-analysis, runtime, reverse]
---

# App behavior analysis · rea methodology translation

> **Source**: this skill's methodology is translated and adapted from the `reverse-engineer-anything`
> skill of [morluto/rea](https://github.com/morluto/rea) (MIT License) and its
> `references/runtime-observation.md` (upstream commit eac728f39d5daa45654ba29363b13fe45a383973).
> Only the methodology and the toolchain mapping are done here; no rea code is copied. The upstream source
> mirror is in `references/upstream/`, maintained by `scripts/sync-rea-skills.sh` at the pinned version.

## Trigger conditions

**Use this skill**: for questions that static analysis (`rea-binary-reversing` / `binary-mobile-reversing`)
cannot answer and that require runtime facts — which way a branch really goes, the runtime value of a
signature/secret, the domains/APIs the app really calls, how to pass root/certificate checks, the JS behavior
of Electron/browser pages, which files the process writes and which ports it connects to, and whether "static analysis says it will do X" is true.

**Do not use this skill**: for questions pure static analysis can answer (strings, export tables, constants);
when there is no device/runtime environment, write "requires a device / requires a runtime environment" and go back to the static + traffic simulation path.

## Integration with the platform

| Scenario | Platform capability |
|---|---|
| Traffic behavior | Platform traffic capture (traffic_*, on by default) or mitmproxy; captured APIs go into `insert_assets` |
| Runtime evidence | Key outputs (hook logs, strace fragments, packet capture files) → `save_evidence` for archiving |
| Behavioral conclusion | `record_fact` (state the observation environment: device/process/injection method/time window) |
| Long background observation | Long-running instrumentation/capture → `job_start` background job |
| Static↔dynamic cross-check | Cross-link with the `rea-binary-reversing` conclusion: keep one fact on each side for the same behavior |

## Core discipline (rea translation)

1. **Observe whoever executes it**: first confirm which process/page/device is the executor (it may be
   several processes under adb, a service worker inside the browser), then attach the observation surface — attaching to the wrong process yields nothing but noise.
2. **Runtime observation is fact, static interpretation is inference**: hooking `loadUrl("https://x")` is fact;
   seeing the string `https://x` statically is only a candidate. Record both, but build conclusions only on the fact side.
3. **Do not widen the action surface**: observe and only observe — injection, spawning and attaching change
   the target's lifecycle by themselves, so record what you did (spawn/attach, which hooks you changed); never change the target's behavior on the side and then take the changed behavior as the conclusion.

## Workflow

### 1. Pick the observation surface (choose per question, not the full set)

| Question to answer | Observation surface |
|---|---|
| Which APIs/domains were called, with what parameters | Traffic capture (platform traffic or mitmproxy) |
| Actual parameters/return value of a function, which branch is taken | frida hook (log at function entry/exit) |
| How the check is passed (root/certificate/signature/frida detection) | frida hook the return of the check function; spawn injection as needed |
| Process behavior (files/network/child processes) | `strace -f -e trace=file,network` (desktop) or `adb logcat` |
| JS behavior of browser/Electron pages | playwright-cli scenario replay / Electron `--inspect` + CDP |
| Secrets/strings in memory | frida `Memory.scan` / gdb `find` |

### 2. Android/iOS dynamic chain (real device or emulator)

```bash
frida-ps -U                          # first confirm the target process name/pid (who executes)
frida -U -f <pkg> -l hook.js         # spawn injection (use spawn to see early startup behavior, otherwise attach)
objection -g <pkg> explore           # quick interactive: memory/file/ssl pinning probe
adb logcat -s <tag>                  # platform log for cross-corroboration
```

Hook template (write it into hook.js, log both input and output, with timestamps):

```js
Java.perform(function () {
  const Sign = Java.use('<full signature class name>');
  Sign.<method>.implementation = function () {
    console.log('[hook] in=' + JSON.stringify(Array.prototype.slice.call(arguments)));
    const r = this.<method>.apply(this, arguments);
    console.log('[hook] out=' + r);
    return r;
  };
});
```

- **Certificate/root checks**: only hook the bypass on your own test package (frida script or objection
  `ssl pinning`); the goal is the minimal proof that "traffic can be read", not third-party production use.
- **No device**: go back to static + traffic simulation (the alternative path of `binary-mobile-reversing`),
  and state clearly "dynamic behavior not confirmed, requires a device".

### 3. Desktop / native processes

```bash
strace -f -e trace=file,network,execve -o trace.log ./target 2>&1
gdb -batch -ex 'break <sym>' -ex run -ex bt ./target     # hit the breakpoint to get the call stack
frida -f ./target -l hook.js                             # native function hook (by symbol/offset)
```

### 4. Browser / Electron

- SPA/session-state scenarios: use `playwright-cli` (already installed on the platform) to replay clicks/navigation/typing,
  combined with platform traffic capture to get behavior and API evidence from two directions;
- Electron: `--inspect` or CDP to read the main-process JS behavior; js_audit gives the static surface,
  runtime behavior is confirmed with this chain (e.g. whether the IPC in preload is really called);
- Observe page behavior only; do not modify the DOM and then record the modified behavior as the original behavior.

### 5. Static ↔ dynamic cross-check (rea's signature workflow)

Record both sides of the same conclusion:
- static side: byte/string/disassembly facts (the facts from `rea-binary-reversing`);
- dynamic side: hook/capture/log facts (this skill);
- cross-check conclusion: consistent → raise the confidence; inconsistent → the dynamic side wins, and the static-side fact notes "conflicts with the runtime fact".
- Version comparison (rea's compare flow): take the hook output of the same function or the capture of
  the same path from both versions, record the difference as a "fact difference", do not infer motives.

## Output specification

- Every fact must carry: the observation environment (device/process/page), the injection method (spawn/attach), the time window, raw log excerpts;
- Hook logs / capture files → `save_evidence` (store as-is, do not process);
- Conclusions only state "what was observed"; "why it is like that" is marked separately as inference;
- When static and dynamic conflict, state explicitly which one overrides which, and keep evidence links on both sides.

## Toolchain mapping (rea bridge → existing platform capability)

| rea capability | Platform implementation | Decision |
|---|---|---|
| frida instrumentation (bridge/android) | Bash `frida`/`objection` (host environment, reuse the scripts shipped with apk-reverse) | Direct mapping |
| mitmproxy traffic (bridge/mitmproxy) | Platform traffic capture / mitmproxy host | Direct mapping, platform first |
| Process capture (bridge/process) | `strace`/`gdb`/`frida attach` | Direct mapping |
| Browser scenario replay (capture_browser_scenario) | `playwright-cli` skill | Direct mapping |
| Electron runtime observation (list_electron_targets) | `--inspect` + CDP + js_audit | Direct mapping |
| pwndbg/pwntools (bridge) | Host gdb/pwntools, referenced by `rea-vuln-verification` | Reuse the host |
| AgentEnv environment packaging (environments/desktop-build) | Not ported (rea-specific product form, the platform has no equivalent concept) | Not ported, see docs |
