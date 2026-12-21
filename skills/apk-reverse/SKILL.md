---
name: apk-reverse
description: Invoke this skill when the target only provides an APK/installation package, or when the APP's interfaces, signature algorithm, hardcoded keys, risk-control/certificate validation/root detection, repackaging, Frida dynamic hooking, and .so triage must be analyzed. Covers the full static+dynamic chain of jadx/apktool/aapt/adb/frida/objection; when no real device is available, gives a static+traffic-simulation alternative path.
tags:
  cwe: [CWE-312, CWE-321, CWE-295, CWE-489, CWE-798, CWE-926, CWE-1104]
  attack: [T1409, T1426, T1430, T1516, T1521]
  class: [mobile, android, reverse, forensics]
---

# APK Reverse Engineering · Internal Working Specification

Black- and grey-market distribution often only hands over an APK / installation package. This skill is responsible for taking the package apart and getting at the underlying material:
**interfaces, signature algorithm, keys, risk-control logic**, and fixing all of it as evidence.

## Integration with This Platform (Read This First)

| Scenario | Platform capability to use |
|---|---|
| The sample itself is the evidence | `save_evidence` archives the original APK and records its SHA-256 (hash first, then unpack) |
| Interfaces / keys / conclusions | `record_fact` persists them to the database (class names, methods, algorithms, key locations) |
| Backend interface testing | After reversing and obtaining the interfaces, switch to `http_probe` / `auth_request` / `diff_responses` |
| Traffic reconstruction | Platform traffic capture (on by default) or mitmproxy; inspect the requests in `traffic` |
| Known component CVE | `search_vulns` / `scan_with_nuclei` (server side) |

## Environment Facts (Server Form)

- The toolchain is installed by `install.sh` / the Docker image / the host environment page: `java`, `apktool`, `aapt`,
  `adb`, `jadx`, `frida`, `objection`.
- **The server usually has no real device/emulator**:
  - A device is present (USB/remote adb, e.g. `adb connect 127.0.0.1:7555`) → take the real-device dynamic chain;
  - No device → **static-first + traffic simulation**: read the logic with jadx/apktool, verify the interfaces with the
    platform traffic capture/proxy, do not do the Hooks that require a device (state clearly "can only be completed once a device is available").
- Do not install an emulator on the server; when dynamic verification is needed, ask the user for a device or an authorized environment.

## Bundled Scripts (Prefer These)

| Script | Purpose |
|---|---|
| `scripts/decode.sh` | Runs jadx + apktool once, prints the package/java_files/smali_dirs/so_files summary |
| `scripts/frida-run.sh` | Device/process listing, spawn/attach injection, avoids mistakes from mixing `-f/-n/-U` |
| `scripts/rebuild-sign-install.sh` | `apktool b` → zipalign → apksigner → optional `adb install` |

```bash
bash scripts/decode.sh -ApkPath /data/sample/app.apk -Clean
bash scripts/frida-run.sh -Usb -ListProcesses
bash scripts/rebuild-sign-install.sh -ProjectDir apktool_out -Install -Reinstall -DeviceSerial 127.0.0.1:7555
```

One-liners can be called directly, no wrapper needed: `adb devices`, `adb logcat`, `frida-ps -U`,
`jadx --version`, `apktool --version`.

## Workflow

### 1. Triage (Classify First, Do Not Touch Anything)

1. Hash the original package first with `sha256sum app.apk` → `save_evidence` (the start of the evidence chain).
2. `jadx -d jadx_out app.apk` produces the Java; `apktool d app.apk -o apktool_out` produces smali+resources.
3. Look first at: `AndroidManifest.xml` (permissions/exported components/main entry/debuggable/allowBackup),
   whether `package`, `application`, `lib/**/*.so` exist, the package name and signature (`apksigner verify --print-certs`).
4. Quick threat-shape lookup: transparent/hidden icons (`aapt dump badging` to read label/icon),
   Magisk/script device-cloning features, persistence paths (`service.d`/`priv-app`)—**record the features and URLs as evidence, do not execute**.

### 2. Java Logic (jadx)

Read from `jadx_out`: MainActivity/Application, login, network, encryption, risk control, SDK initialization.
Keywords: `login` `sign` `encrypt` `cipher` `token` `root` `certificate` `trust`
`okhttp` `retrofit` `webview` `baseUrl` `api` `secret` `accessKey`.

Produce three things: the **interface inventory** (full URL/path/parameters), the **signature/encryption algorithm** (restored at smali level down to a recomputable form),
and the **hardcoded credentials** (AK/SK/token/appSecret, written into facts in full, masked in the report).

### 3. Smali and Resource Layer (apktool)

When jadx is incomplete/heavily obfuscated/a patch is needed, switch to `apktool_out`: `smali*/`, `res/values/strings.xml`,
`AndroidManifest.xml`. Patchable: `android:exported`, `debuggable`, the return value of root detection,
login validation, certificate validation branches.

### 4. Repackaging (Only When Needed)

```bash
apktool b apktool_out -o rebuilt.apk
# align + sign + install (the debug keystore is generated automatically and reused)
bash scripts/rebuild-sign-install.sh -ProjectDir apktool_out -Install -Reinstall
```

**Boundary**: repackaging is only for **analysis verification** of authorized samples; the modified package must not be used for distribution/secondary redistribution.

### 5. Dynamic Hooking (Only With a Device)

Java layer first, then native:
- Hook login/signature/encryption: `javax.crypto`, `MessageDigest`, `OkHttp`/`Retrofit` interceptors;
- Bypass: root detection, SSL pinning, debug detection (for objection try one command first:
  `objection -g com.example.app explore` → `android sslpinning disable`);
- Principle: print the parameters and return values first, then decide whether to change the return value.

Scripts and reusable script templates are in `references/frida-cookbook.md` and `references/frida-bypass-kit.md`.

### 6. `.so` Triage

Java is only a JNI wrapper / the core signature lives in native code / the logic disappears after `System.loadLibrary()` / the validation is in the `.so`
→ switch to native immediately: start with `strings`, `readelf -s`, a quick radare2 triage; for deep decompilation use
`ida-reverse` or Ghidra. The `.so` inside the APK can be extracted with `unzip -j` and archived separately.

### 7. Backend Interface Verification (The Main Battlefield)

Reversing is only about getting the key. Once you have the interfaces, use the platform tools to hit the authorized domains directly:
unauthorized access/unauthorized access (swap id/token)/injection/logic; once the signature algorithm can be recomputed, construct the requests yourself.
By the forensics standard you **may export the samples and data**, but you must control the rate in batches and record the hashes (`save_evidence` computes SHA-256 automatically).

## Output Requirements

State at least: the package name and signature, the entry component, which layer the key logic lives in (Java/smali/`.so`),
the interface inventory, the signature/encryption algorithm, the hardcoded credentials (masked), the confirmed sensitive points
(login/signature/root/SSL/WebView/JNI), the exact locations of the patch or Hook, and **what was not accomplished**
(for example, dynamic verification not performed because there was no device).

## Prohibitions

- Do not modify smali right away; look at the manifest and the main entry first.
- Do not equate an incomplete jadx decompilation with "the logic cannot be analyzed" (switch to smali/switch tools before judging).
- Do not grind on the Java layer when the `.so` obviously carries the core logic.
- Do not reverse/test APPs outside the authorized scope; do not bypass payment or copyright protection for non-testing purposes.
- Do not execute any command/script inside the sample (`curl|sh`, device-cloning commands)—only extract the features as evidence.

## Reference Files (Open as Needed, Do Not Read Through)

| File | Content |
|---|---|
| `references/apk-security-checklist.md` | Checklist for packaging/components/storage/network/encryption |
| `references/frida-cookbook.md` | Common Hook scripts (Java/native/network/encryption) |
| `references/frida-bypass-kit.md` | Collection of anti-debug / anti-root / SSL pinning bypasses |
| `references/android-advanced.md` | Advanced topics: hardening, dynamic loading, JNI, unpacking, etc. |

## Completion Self-Check

- [ ] The original APK has been hashed and `save_evidence`d
- [ ] The manifest/entry/exported components have been reviewed
- [ ] The interface inventory, signature algorithm, and key locations have been written into facts
- [ ] With a device, Hook verification is completed; without a device, the missing device and the alternative verification are stated
- [ ] The location and purpose of the patch/Hook are clearly written (reproducible)
