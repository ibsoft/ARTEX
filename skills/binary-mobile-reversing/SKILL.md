---
name: binary-mobile-reversing
description: Invoke this skill when the target has an APP (APK/IPA), a desktop client, or when a binary must be reversed to find interfaces / keys / vulnerabilities — static analysis, Jadx/apktool, common mobile vulnerabilities (hardcoded keys, exported components, certificate validation bypass, WebView), and the path from reversing results back to server-side testing.
tags:
  cwe: [CWE-798, CWE-312, CWE-926, CWE-295]
  attack: [T1409, T1552.001]
  class: [mobile, reverse, apk, ipa, binary]
---

# Mobile / Binary Reverse Engineering Quick Reference

## APK static analysis

1. `apktool d app.apk -o out/`: resources, `AndroidManifest.xml` (exported components/permissions/deep-link);
2. `jadx -d src/ app.apk`: restore the Java source code;
3. Find secrets (write a fact with the full text):
   ```bash
   grep -rnE "https?://|api[_-]?key|secret|token|password|AKID|accessKey" src/ | head -50
   gitleaks detect --source src/ 2>/dev/null
   ```
4. Capture the interfaces: `okhttp`/`retrofit` annotations, `/api/` constants, encrypted parameter construction logic (signature algorithm);
5. Exported components: `adb shell dumpsys package <pkg> | grep -A2 exported`, `activity`/`service`/`receiver` exportable → launch argument injection.

## IPA / desktop

- Unpack an IPA with `unzip app.ipa`, use `strings`/`otool` on Mach-O; for Flutter use the `flutter_engine` characteristics;
- Electron: unpack `app.asar` (`npx asar extract`) → find the preload and the IPC surface;
- Binaries: `strings -n8` to find URLs/keys; `radare2/Cutter`, `ghidra` to decompile (install the host tools as needed).

## Verification of common mobile vulnerabilities

| Vulnerability | Verification method |
|---|---|
| Hardcoded key | Extract AK/SK/token from the package → call the API directly to verify (being able to list data or call the interface is L3) |
| Unauthorized / over-privileged API | Get the interface from the reversing → call without a token → business data is returned |
| Exported component | `adb shell am start -n pkg/.Activity --es key value` to verify whether it can be launched and carry the argument |
| Certificate validation bypass | Only on your own test package (Frida/objection), not for third-party production; proving a man-in-the-middle is enough |
| WebView injection | A deep-link parameter enters `loadUrl`/`addJavascriptInterface` → construct a URL to verify |
| Backup/debug | `android:allowBackup=true` → export the data with `adb backup`; `debuggable=true` |

## From the client back to the server

- The interfaces / parameters / signature algorithm obtained by reversing are **the key to testing the server**:
  use a script to restore the signature → call the API directly to do unauthorized access / injection (far faster than clicking in the APP);
- Client-side checks (signature/encryption) are usually not validated on the server — the focus is verifying whether the server really validates;
- Put the interface inventory into a fact and hand it to `api-security-testing` to continue.

## Tools and boundaries

- Tools: jadx/apktool/frida/objection/radare2/ghidra (install the host environment pages as needed);
- Only reverse packages of authorized targets; do not crack paid/licence protection for non-testing purposes;
- Certificate validation bypass only on your own test environment, on production targets only the minimal proof of "the traffic can be read" is done.
