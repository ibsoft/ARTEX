# 02 · Capture schemes and troubleshooting

## Scheme comparison

| Scheme | Applicable to | Advantages | Limitations |
|---|---|---|---|
| PC WeChat + Proxifier + Burp/Yakit | Windows/macOS desktop mini programs | The most stable; captures the mini program + the built-in browser; does not depend on root | Forwarding must be per process; a WeChat update may change the process names |
| PC WeChat + Fiddler + Burp as a second proxy | When Proxifier is not available | Fiddler uses the system proxy, Burp is upstream | Requires the Fiddler root certificate; restart WeChat |
| Android emulator + Burp/Charles | When root / a system certificate / an old WeChat version is needed | A system certificate can be installed; packages can be modified / repacked | Android 7+ does not trust user certificates; new WeChat versions only trust their own certificate list |
| Real Android device + Postern/SOCKS | Real device behaviour | Close to the real environment | Requires root or VPN mode; certificate problems |
| iOS + Burp/Charles | iOS mini programs | The system proxy usually works; certificates are simple | iOS 15+ needs the manual "certificate trust settings"; some pinning |
| Transparent proxy / Clash TUN / mitmproxy | When the system proxy is not used | Does not depend on the application proxy settings | Requires a gateway / DNS / certificate; troubleshooting is complex |
| r0capture / Frida / objection | SSL pinning / mutual authentication | Captures plaintext at the Java layer; bypasses pinning | Requires root / jailbreak; risk of account ban |
| CDP / WMPF debugging | When you need F12 / to see the routes / to change the JS | Dynamic debugging, reading the storage, executing JS | Version sensitive; risk of account ban |

## PC WeChat (recommended)

1. Enable the recording MITM on the platform and get the MITM address and the CA.
2. Install Proxifier on Windows:
   - Point the proxy server at the platform MITM address.
   - Rule processes: `WeChat.exe;WeChatAppEx.exe;WeChatPlayer.exe;WechatBrowser.exe;WeChatAppEx*.exe`.
   - Tick `Use target hostname in proxy request if available` (avoid the target seeing an SNI difference for the proxy IP).
3. Install the platform CA into the "Trusted Root Certification Authorities" store and restart WeChat.
4. Baseline verification: first visit an HTTPS site in the browser to confirm that the capture works, then open the mini program.
5. Restart WeChat after every change to the rules / certificates.

## Android

- Prefer an Android 5/6 emulator (user certificates are still trusted).
- Newer versions: root + Magisk system certificate; or a global Postern SOCKS; or Frida/JustTrustMe/r0capture.
- The scoped storage of Android 11+ may restrict `/sdcard/Android/data`, prefer `/data/data`.

## iOS

- Point the Wi-Fi proxy at Burp; install the configuration profile; in "About This Device > Certificate Trust Settings" enable full trust.
- On iOS 15+ every newly installed certificate has to be enabled again.

## Cause tree for capturing nothing (in order)

1. **The mini programs of PC WeChat 3.4.5+ are carried by `WeChatAppEx.exe`/WMPF and do not read the system proxy** → force the forwarding per process with Proxifier/ProxyCap.
2. **Android 7+ does not trust user certificates; WeChat only trusts its own certificate list** → system certificate / Android 5-6 / Frida / r0capture.
3. The certificate is not installed / not trusted / installed in the wrong place; Burp listens on `127.0.0.1` instead of `0.0.0.0`; the firewall; a different network segment.
4. Proxy software conflicts (Clash/Proxifier loop detection); DNS pollution; IPv6; QUIC/HTTP3.
5. Application-layer SSL pinning / mutual authentication → Frida/objection/r0capture/client certificate.
6. WebSocket / long connections and private protocols (WeChat mmtls) do not pass through Burp; usually not the business interfaces.

## Importing request samples

- After capturing a request you can replay it directly with the platform `http_request`; a HAR can be converted with a tool.
- The `Referer`/`User-Agent` of a mini program may differ from the browser's; keep the original headers when replaying, to avoid triggering risk control.
- Session state: take the token from the storage / request headers; use `session_login` to establish the session, then `http_request(session=...)` carries the Cookie automatically.
- Signing: see the signature restoration flow in `10-automation.md`.
