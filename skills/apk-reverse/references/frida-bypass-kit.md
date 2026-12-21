# Frida Bypass Kit — Generic Android Security Bypass Framework

> Source: [FridaBypassKit](https://github.com/okankurtuluss/FridaBypassKit) (2025)
> Applicable scenarios: during APK dynamic analysis, when root detection, SSL pinning, emulator detection, and anti-debug must be bypassed

## Overview

FridaBypassKit is a Frida script that integrates four bypass capabilities. It needs no customization for a specific APP and works out of the box.

## The Four Bypass Capabilities

### 1. Root Detection Bypass

- Hook `File.exists()` to hide the su binary
- Intercept the root check calls of `Runtime.exec()`
- Hide the root-related packages (Magisk, SuperSU, etc.) from the PackageManager
- Modify the system properties so that the device looks unrooted

### 2. SSL Pinning Bypass

- Hook `TrustManagerImpl.verifyChain()`
- Hook `TrustManagerImpl.checkTrustedRecursive()`
- Bypass the certificate chain validation
- Return an empty certificate chain to avoid the validation
- Compatible with OkHttp, Retrofit, and custom implementations

### 3. Emulator Detection Bypass

- Forge the TelephonyManager return values
- Return a fake phone number and carrier name
- Modify the Build properties

### 4. Anti-Debug Bypass

- Hook `Debug.isDebuggerConnected()`
- Block the debugger detection
- Bypass the anti-debug checks

## Usage

```bash
# Prerequisites
pip install frida-tools
adb push frida-server /data/local/tmp/
adb shell chmod 755 /data/local/tmp/frida-server
adb shell su -c /data/local/tmp/frida-server &

# Inject into the target APP
frida -U -f com.example.app -l FridaBypassKit.js
```

## Other Recommended Frida Bypass Scripts

| Project | Feature | Link |
|------|------|------|
| httptoolkit/frida-interception-and-unpinning | MitM all HTTPS traffic directly | [GitHub](https://github.com/httptoolkit/frida-interception-and-unpinning) |
| 0xCD4/SSL-bypass | Generic, non-customized SSL bypass | [GitHub](https://github.com/0xCD4/SSL-bypass) |
| incogbyte/ssl-bypass gist | Bypass the common SSL pinning methods | [Gist](https://gist.github.com/incogbyte/1e0e2f38b5602e72b1380f21ba04b15e) |
| Zero3141/Frida-OkHttp-Bypass | Specifically targets the OkHttp CertificatePinner | [GitHub](https://github.com/Zero3141/Frida-OkHttp-Bypass) |

## Integration with This Package

In the `apk-reverse` workflow, use it when you hit the following situations:

1. The APP detects root and refuses to run → enable Root Detection Bypass
2. During traffic capture the HTTPS requests show no plaintext → enable SSL Pinning Bypass
3. The APP detects an emulator and refuses to run → enable Emulator Detection Bypass
4. The APP crashes after attaching Frida → enable Debug Detection Bypass

Recommended combination: first run the complete FridaBypassKit, then adjust in a targeted way.
