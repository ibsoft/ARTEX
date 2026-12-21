# Native and packaged artifacts deep-dive quick reference (rea translation)

> Translated and condensed from the `reverse-engineer-anything` skill of morluto/rea (MIT License),
> `references/native-and-artifacts.md` (upstream commit eac728f39d5daa45654ba29363b13fe45a383973);
> the rea MCP tool names have been mapped to the Bash/host tools available on the platform. The source mirror is in `references/upstream/`.

## 0. General discipline

- For every sample, first fix its **SHA-256 identity** (`sha256sum` → `save_evidence`); all later conclusions hang on this identity,
  and when the file is swapped or repackaged the identity changes — old conclusions must not be mixed in.
- **Summary first**: for a large binary, first get "the file header + the section table + the import/export summary", and only take single functions/byte ranges when focusing;
  do not lay out the whole disassembly at once.
- A static conclusion ≠ a runtime fact: everything in this file is a static technique; "whether it is really reached at runtime" is
  the job of `rea-app-behavior-analysis`, and the static side only writes candidates.

## 1. Route by format (quick table)

| Target | Preferred toolchain | Key points |
|---|---|---|
| ELF (Linux binary/.so) | `readelf -hW/-SW/-lW`, `objdump -d -M intel` | Look at `init_array` (what runs before main), PLT/GOT, the `-z` section permissions |
| PE (Windows exe/dll) | `objdump -x` or a pefile script | Import table, TLS callbacks, overlay (overlay: `certutil -dump` or compute the offset from the end of the section table), Authenticode |
| Mach-O | `lipo -thin` then `otool -l/-tv` | Thin the universal binary first; LC_* and the `__objc` section |
| Firmware/ESP | `binwalk -e`, `unblob` | ESP looks at the `0xE9` magic; unpack the filesystem, then recurse layer by layer |
| Go binary | `go version -m target.bin`; readelf to find `go.buildinfo` | The symbol table carries the function names (when not stripped); the strings are `(ptr,len)` with no NUL |
| Rust | `readelf -S` to find the `.dep-v0` section (cargo-auditable) | The dependency list can be used for CVE matching (→ `search_vulns`) |
| .NET NativeAOT | Go the native PE/ELF way, look up the metadata separately | Pseudocode may be available; metadata recovery is limited, refer to the NativeAOT section of the upstream source |
| PyInstaller | Unpack the CArchive the pyinstxtractor way | The bootloader is only the shell, the application layer is inside the CArchive |
| Bun single file | The module graph is the application layer | Extract the embedded JS, then go through js_audit |
| Deno single file | The embedded vfs is the application layer | Extract the files and the compatible JS, then analyze; record the env values and CA bytes by count/length, do not run the program |
| IL2CPP | `global-metadata.dat` + the paired binary | Recover the class/method names first, then go into the disassembly |
| Kernel module (.ko) | `modinfo`, `readelf` | Record the version together with the `CONFIG_*` |
| Crash dump core | Load and replay it in gdb with `-batch -ex bt` | Do not pick a live process for a historical PID; use a symbolication tool for `.ips` |
| Certificate/signature kind | `osslsigncode`/`codesign`/`apksigner` | Only take the identity and integrity facts, do not draw a "trusted" conclusion |

## 2. Hardening check (equivalent to `inspect_binary_hardening`)

```bash
checksec --file=target.bin
readelf -lW target.bin | grep -E 'GNU_STACK|GNU_RELRO'   # NX / RELRO
readelf -hW target.bin | grep Type                        # PIE
```

Output a "mitigations on/off list" → weak mitigations (e.g. executable stack, no RELRO) are finding material (with the raw output as evidence).

## 3. Metadata and symbol recovery

- **Go**: `go version -m` (build version, module versions, build settings); the `include_string_literals` way of thinking =
  find word-aligned `(ptr,len)` UTF-8 strings in the read-only section (`strings -n8 -el` or `r2 /az`).
- **Rust**: cargo-auditable dependency list → the CycloneDX way of thinking → straight to `search_vulns`.
- **Maven/Gradle metadata**: the dependency versions in pom.xml / .module → CVE matching.
- **PE certificate/import/load config**: record them separately, do not infer "signed = trustworthy".
- **Export table**: `objdump -T` (ELF) / the `dumpbin /exports` way of thinking (PE) — a list of the API surface.

## 4. Focused disassembly (answer only the current question)

1. Function list: `r2 -A target.bin -c 'afl'` or `nm`;
2. Locate the entry/callback: main, init_array, exported functions, event callbacks (the GUI message table);
3. Cross references: `axt <addr>` (r2) or Ghidra references;
4. Pseudocode: ghidra headless `analyzeHeadless` + a decompilation script (installed on the host as needed), or read the assembly directly;
5. Cryptography identification: AES round constants, SHA initial vectors, the Base64 table; look for `memcmp/strcmp` before a signature check.

The platform-side equivalent of Ghidra's cross-process editable analysis (the upstream checkpoint workflow):
fix the project directory to the task runDir, register the analysis database path with `save_evidence`, reuse it in later intents,
and do not repeat the cold import.

## 5. Packages and extraction

- First look at the container identity (ZIP/APK/IPA/MSIX/DMG/PyInstaller), then use the matching unpacker;
- Register a hash for every file of the unpacked output (`save_evidence`), so the "source file scope" stays traceable;
- A partial unpack failure ≠ the file does not exist (state it clearly in the coverage declaration).

## 6. Version comparison (equivalent to native function matching)

- Take the function list of each of the two versions + the bytes/pseudocode of the matched functions, pair them by unique name first, then compare the bytes;
- Decompiling every function just for the sake of "matching" = waste; do it only for the selected functions;
- A difference = a "static difference (behavior candidate)"; a behavior difference needs runtime cross-check confirmation from `rea-app-behavior-analysis`.
