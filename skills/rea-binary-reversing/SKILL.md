---
name: rea-binary-reversing
description: Invoke this skill when the task involves binary reversing of native binaries, firmware or packaged artifacts — format-aware parsing of ELF/PE/Mach-O/.so/.dylib, UEFI firmware and ESP images, Go/Rust/.NET NativeAOT binaries, PyInstaller/Bun/Deno packaged executables, kernel modules, crash dumps, PE certificates/import tables/overlays. Covers the full chain of "route by format first, then break it down statically" — sample fixation, format identification, hardening checks, symbol/string/metadata recovery, disassembly and pseudocode reconstruction, and the evidence discipline of "static conclusion ≠ runtime fact". The Java/resource layer of a mobile APK/IPA goes to binary-mobile-reversing or apk-reverse; this skill covers the native (.so/Mach-O) part of it plus desktop/server binaries.
tags:
  cwe: [CWE-798, CWE-312, CWE-200, CWE-489, CWE-295]
  attack: [T1027, T1105, T1409, T1587.001]
  class: [reverse, binary, native, forensics]
---

# Binary reversing · rea methodology translation

> **Source**: this skill's methodology is translated and adapted from the `reverse-engineer-anything`
> skill of [morluto/rea](https://github.com/morluto/rea) (MIT License) and its `references/native-and-artifacts.md`
> (upstream commit eac728f39d5daa45654ba29363b13fe45a383973). Only the methodology and the toolchain mapping are done here,
> no rea code is copied. The upstream source mirror is in `references/upstream/`, maintained by `scripts/sync-rea-skills.sh`
> at the pinned version.

## Trigger conditions

**Use this skill**: the task gives or discovers a `.so/.dylib/.exe/.elf/Mach-O executable`, a firmware image, a kernel module,
a core/crash dump, a PyInstaller/Bun/Deno single file, PE resources/certificates/overlays, Go/Rust metadata recovery,
a `.so` split out of an APK/IPA for deep analysis, Unity IL2CPP `global-metadata.dat`, and so on.

**Do not use this skill**:
- Pure source repository analysis → `source-code-hunting` (code_audit/code_trace toolchain);
- The Java/Smali/resource layer of an APK/IPA → `binary-mobile-reversing` (entry point) and `apk-reverse` (depth);
- Mini-program packages → `mini-program`; the JS layer of JS/Electron → js_audit + `rea-app-behavior-analysis`.

## Integration with the platform (read this first)

| Scenario | Platform capability |
|---|---|
| Sample fixation | On receiving the binary, first `sha256sum` → `save_evidence` to archive and register the hash (hash before touching it) |
| Breakdown conclusions | Functions/strings/secrets/metadata → `record_fact` into the database (address, source file, confidence) |
| Secrets/APIs/signatures | After reversing, switch to verification: `rea-vuln-verification`; the APIs go into `insert_assets` |
| Known component CVE | After the version/dependency is recovered → `search_vulns` / `scan_with_nuclei` |
| Long analysis task | Bulk extraction from large firmware → `job_start` background job, do not burn the single-intent wall clock |

## Core discipline (rea's three rules, translated)

1. **Route first, then act**: for any binary, determine the format with `file` + magic bytes first, then pick the toolchain.
   A wrong format makes everything after it noise — do not guess the format from the file name/extension.
2. **Observation / inference / unknown, three ways**: label every conclusion with which kind it is. What static analysis sees is a **fact candidate**,
   not a runtime fact; a "static difference" must not be written as a "behavior difference" — runtime confirmation goes to `rea-app-behavior-analysis`.
3. **Summary first, page for detail**: for a large binary, first get the file header/section table/import-export summary,
   then focus on functions/strings/byte ranges as needed; do not lay out the entire disassembly at once.

## Workflow

### 1. Sample fixation and format routing (Triage)

```bash
sha256sum target.bin          # hash first → save_evidence
file target.bin               # magic identification, do not look only at the extension
xxd target.bin | head -4      # read the magic by eye: \x7fELF / MZ / CF FA ED FE(Mach-O) / 0xE9(ESP)
```

| Format | Routing |
|---|---|
| ELF | readelf/objdump; for `.so` focus on: the export table, PLT/GOT, init_array |
| PE | a pefile script or `objdump -x`; focus on: the import table, TLS callbacks, overlays, Authenticode |
| Mach-O / universal binary | `lipo -thin` then `otool -l`; focus on: `__text`/`__objc`, LC_* |
| Firmware/ESP | binwalk/uextract layered unpacking; ESP looks at the `0xE9` header; unpack, then recurse layer by layer |
| Go binary | `go version -m target.bin` or readelf to find `go.buildinfo`; the symbol table restores the function names |
| Rust | the cargo-auditable section (`readelf -S` to find `.dep-v0`) |
| .NET NativeAOT | go the native PE/ELF way; for metadata recovery see `references/native-and-artifacts.zh.md` |
| PyInstaller/Bun/Deno single file | unpack by container first (pyinstxtractor / bun module graph / deno vfs), then analyze the inner layer |
| IL2CPP | `global-metadata.dat` paired with the binary, recover the class/method names (the il2cppdumper way of thinking) |
| Crash dump/core | load it in gdb and replay the stack; for Apple `.ips` use a symbolication tool |

### 2. Hardening and metadata check (scan the surface first)

```bash
checksec --file=target.bin            # PIE/NX/RELRO/canary summary
readelf -hW target.bin                # header and type
readelf -SW target.bin | grep -E '\.(text|rodata|data|bss|init_array)'   # section layout
objdump -T target.bin | grep -iE 'exec|system|socket|crypt|mmap'          # dangerous imports
readelf -Ws target.bin | grep -iE 'key|secret|pass|token|sign|verify|decrypt'  # sensitive symbols
strings -n8 target.bin | grep -iE 'https?://|api[_-]?key|secret|BEGIN |password' 
```

Outputs: a **hardening surface list** (which mitigations are on/off), a **dangerous import table**, a **set of sensitive symbols and strings**.
Everything goes into facts; keep URLs/secrets in full (mask them in the report).

### 3. Disassembly / decompilation (focus on the question, do not lay out the whole package)

- **Answer only the current question**: get the function list → locate the entry/callback → xrefs → pseudocode, focusing layer by layer;
  do not decompile every function just for the sake of being "comprehensive".
- Host toolchain (install as needed): `radare2` (`r2 -A target.bin` → `afl`/`axt`/`pdf @ main`),
  `ghidra` (headless: `analyzeHeadless <proj> <name> -import target.bin -postScript ...`),
  `objdump -d -M intel` (the fallback when there is no tool).
- Quick lookup of target function types: cryptographic functions (AES round constants), signature/check branches (a `strcmp`/`memcmp` right before `verify`),
  protocol framing (the length field before `send`/`recv`), anti-debugging (`ptrace`/`IsDebuggerPresent`).

### 4. Conclusions and evidence

- Every conclusion states clearly: **observation (byte/assembly fact) → inference (meaning) → unknown (what is still missing)**;
- Secrets/algorithms/suspicious paths → `record_fact` + into the verification queue of `rea-vuln-verification`;
- Hardening defects (e.g. NX disabled, no signature verification) → `report_finding` (with the raw checksec/readelf output as evidence);
- When a static conclusion says "needs runtime confirmation" → dispatch/switch to `rea-app-behavior-analysis`, do not guess.

## Toolchain mapping (rea bridge → existing platform capability)

| rea capability (bridge/MCP tool) | Platform implementation | Decision |
|---|---|---|
| `inspect_binary_hardening` | Bash `checksec` / `readelf -lW` | Direct mapping, no wrapper |
| `inspect_pe_imports/certificates/load_config` | `objdump -x` / a one-line pefile Python script | Direct mapping |
| `inspect_native_exports` / `inspect_elf_*` | `readelf` / `objdump -T` | Direct mapping |
| `inspect_go_binary` / `inspect_rust_binary` | `go version -m` / readelf section parsing | Direct mapping |
| `open_binary` + Ghidra/IDA/Cutter provider | Host tools (r2/ghidra headless/objdump), `hosttools` installed as needed | Reuse the host, no Go wrapper (reason in docs/rea-skill-integration.md) |
| `inspect_il2cpp_metadata` / `inspect_python_pyc` / the packaged formats | Bash + ready-made open-source small tools (il2cppdumper/pycdc etc., installed on the host as needed) | Reuse the host |
| `extract_firmware` (binwalk/unblob) | Bash `binwalk -e` / `unblob` | Direct mapping |
| `inspect_yara_matches` | Bash `yara` (host) | Direct mapping |

## Output specification

- Every fact must carry: the sample sha256, the source file, the raw byte/symbol evidence, the confidence (observation/inference/unknown);
- Every finding must carry: the raw checksec/readelf/objdump output (stored as evidence), the impact surface (who can exploit it);
- Do not claim that static analysis saw runtime behavior; when unsure write "not confirmed at runtime, dynamic observation required";
- Wrap-up: `references/native-and-artifacts.zh.md` has the deep-dive quick reference for each format, expand it as needed.
