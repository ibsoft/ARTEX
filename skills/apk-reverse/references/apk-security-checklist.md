# APK Security Testing Quick Reference

> Compiled based on OWASP MASTG (Mobile Application Security Testing Guide).
> Covers six dimensions: static analysis, dynamic analysis, network communication, data storage, authentication and authorization, and code protection.

---

## Static Analysis Checklist

### Manifest Audit

```text
□ android:debuggable="true" → debuggable (must not appear in production)
□ android:allowBackup="true" → data can be backed up and extracted
□ components with android:exported="true" → exposed Activity/Service/Receiver/Provider
□ custom permission protectionLevel → whether it is normal (it should be signature)
□ scheme in the intent-filter → whether a custom deeplink can be hijacked
□ android:usesCleartextTraffic="true" → cleartext HTTP is allowed
□ minSdkVersion too low → security features may be missing
```

### Code Audit Key Points

```text
□ Hardcoded keys/Tokens (search for "key", "secret", "password", "api_key")
□ Insecure randomness (java.util.Random instead of SecureRandom)
□ Insecure encryption (ECB mode, DES, MD5 for passwords)
□ WebView configuration (setJavaScriptEnabled + addJavascriptInterface = RCE risk)
□ SQL injection (rawQuery concatenating user input)
□ Path traversal (the openFile of ContentProvider does not validate the path)
□ Log leaks (Log.d/Log.i printing sensitive information)
□ Clipboard leaks (ClipboardManager storing sensitive data)
□ Implicit Intent leaks (sendBroadcast without a package name)
```

### Third-Party Library Audit

```text
□ Outdated OkHttp/Retrofit versions (known vulnerabilities)
□ Outdated WebView engine
□ SDKs with known vulnerabilities (check the CVEs)
□ Data collection scope of the ad SDK
□ Push SDK configuration (does it leak the token)
```

---

## Dynamic Analysis Checklist

### Frida Hook Priority Targets

| Target | Hook point | Purpose |
|------|---------|------|
| Login authentication | `LoginActivity.login()` | Observe the credential handling |
| Signature generation | `*Sign*`, `*sign*`, `*encrypt*` | Restore the signature algorithm |
| SSL Pinning | `CertificatePinner.check` | Bypass traffic capture |
| Root detection | `*root*`, `*su*`, `*magisk*` | Bypass the detection |
| Encryption operations | `javax.crypto.Cipher` | Extract the key/IV |
| Token storage | `SharedPreferences.getString` | Observe the token reads/writes |
| Network requests | `OkHttpClient.newCall` | Observe the request construction |

### Common Frida One-Liners

```bash
# Trace all encryption operations
frida-trace -U -f com.target.app -j '*Cipher*!*'

# Trace all HTTP requests
frida-trace -U -f com.target.app -j '*OkHttp*!*'

# Trace the SharedPreferences reads/writes
frida-trace -U -f com.target.app -j '*SharedPreferences*!*'

# Trace all native function calls
frida-trace -U -f com.target.app -i 'Java_*'
```

### Objection Quick Commands

```bash
# Connect
objection -g com.target.app explore

# Common commands
android hooking list activities
android hooking list services
android sslpinning disable
android root disable
android clipboard monitor
env                              # view the app directory
sqlite connect <db_path>         # connect to the database
```

---

## Network Communication Security

### Traffic Capture Configuration

```text
Method 1: System proxy + Burp/mitmproxy
- Set the WiFi proxy → the Burp listening address
- Install the CA certificate on the device
- Android 7+ requires network_security_config or a Frida bypass

Method 2: VPN mode (recommended)
- Use HttpCanary / Packet Capture
- No root required, no proxy configuration needed
- But it cannot decrypt the SSL Pinning traffic

Method 3: Frida + r2frida
- Intercept the network calls directly inside the process
- Not restricted by the proxy/VPN
```

### Checks

```text
□ Whether HTTPS is used (all API calls)
□ Whether there is SSL Pinning (certificate binding)
□ Whether the certificate validation is correct (self-signed is not accepted)
□ Whether there is a certificate transparency (CT) check
□ Whether the API keys are transmitted in cleartext in the request
□ Whether the tokens have an expiration mechanism
□ Whether there is a request signature against tampering
□ Whether there is replay attack protection (nonce/timestamp)
□ Whether the WebSocket is encrypted
□ Whether sensitive data is in the URL parameters (it gets logged)
```

---

## Data Storage Security

### Locations to Check

| Location | Risk | Check command |
|------|------|---------|
| SharedPreferences | token/password stored in cleartext | `adb shell cat /data/data/pkg/shared_prefs/*.xml` |
| SQLite database | unencrypted sensitive data | `adb pull /data/data/pkg/databases/` |
| External storage | readable by any app | `adb shell ls /sdcard/Android/data/pkg/` |
| App logs | debug information leaks | `adb logcat \| grep pkg` |
| Backup files | allowBackup=true | `adb backup -f backup.ab pkg` |
| Keyboard cache | input history | Check whether `inputType` is `textPassword` |
| Screenshot protection | sensitive pages can be screenshotted | Check `FLAG_SECURE` |

### Comparison of Encrypted Storage Options

| Option | Security | Description |
|------|--------|------|
| SharedPreferences in cleartext | ❌ | read directly after root |
| EncryptedSharedPreferences | ✓ | AndroidX Security library |
| SQLCipher | ✓ | encrypted SQLite |
| Android Keystore | ✓✓ | hardware-level key protection |
| Custom AES encryption | ⚠️ | depends on the key management |

---

## Authentication and Authorization

### Common Vulnerabilities

| Vulnerability | Test method |
|------|---------|
| Weak password policy | Try 123456, password, etc. |
| No lockout mechanism | Brute force the login interface |
| Tokens never expire | Replay an old token after logging out |
| Unauthorized access | Modify the user_id in the request |
| SMS verification code is brute-forceable | 4/6 digits with no rate limit |
| Misconfigured OAuth | The redirect_uri can be tampered with |
| Biometric authentication bypass | Hook BiometricPrompt |
| Device binding bypass | Modify the device_id |

### Test Payloads

```bash
# Unauthorized access test
curl -H "Authorization: Bearer USER_A_TOKEN" \
     "https://api.target.com/users/USER_B_ID/profile"

# Token replay
# 1. Log in normally to obtain a token
# 2. Log out
# 3. Request with the old token → it should return 401

# SMS verification code brute force
for code in $(seq 0000 9999); do
    curl -X POST "https://api.target.com/verify" \
         -d "phone=13800138000&code=$code"
done
```

---

## Code Protection Assessment

| Protection measure | Detection method | Bypass difficulty |
|---------|---------|---------|
| ProGuard obfuscation | Use jadx to check whether the class names are a/b/c | low (renaming only) |
| String encryption | Search for the decryption function, Hook it to get the plaintext | medium |
| Anti-debug | Try to attach a debugger | medium (Frida can bypass it) |
| Root detection | Run it on a rooted device | medium (a generic script bypasses it) |
| Emulator detection | Run it on an emulator | low-medium |
| Integrity check | Modify the APK and install it | medium (patch the verification function) |
| Hardening/packer | Inspect the entry class and the .so | medium-high (unpacking required) |
| Native protection | The core logic is in the .so | high (IDA analysis required) |
| VMP virtualization | The code is executed in a virtualized way | extremely high |

---

## Quick Test Workflow (30 Minutes)

```text
1. [5min] Unpack + Manifest audit
   apktool d app.apk
   Check debuggable/allowBackup/exported/cleartext

2. [10min] Quick code audit
   jadx -d out app.apk
   Search: password, key, secret, token, http://

3. [5min] Network test
   Configure the proxy → operate the APP → check for cleartext/weak encryption

4. [5min] Storage check
   adb shell → check shared_prefs and databases

5. [5min] Dynamic verification
   Frida hook the key functions → confirm the findings
```
