---
name: mini-program
description: 'WeChat mini-program penetration testing: wxapkg decryption and unpacking, extraction of interfaces / secrets / cloud environments, session state and unauthorized access, cloud development, payment and open capabilities, evidence and reporting'
compatibility: "Mixed - the .wxapkg unpacking runs in the sandbox; the PC WeChat capture (Proxifier, WeChatAppEx.exe) needs a Windows desktop."
license: MIT
when_to_use: The user uploads a .wxapkg/.zip or mentions a WeChat mini program / AppID / mini-program code and asks for security testing, code audit, interface hunting or unauthorized-access verification
tags:
  cwe: [CWE-306, CWE-639, CWE-798, CWE-862]
  attack: [T1190, T1552]
  class: [mobile, api, cloud]
---

# WeChat mini-program penetration testing

The main body of mini-program vulnerabilities is **missing API authorization, horizontal / vertical unauthorized access, business logic, frontend trust, misconfigured cloud development, hardcoded secrets**, not traditional Web injection. Core idea: **the package is the entry point, the backend is the real battlefield**.

## 0. Input triage

- The attachment is usually in `tasks/<id>/uploads/` (task page) or `sessions/<id>/uploads/` (conversation page); the task description / message carries the absolute path.
- Supports a single `.wxapkg`, multiple packages (main package + subpackages), a `.zip` containing packages, or an already extracted directory.
- AppID extraction: the `wx[0-9a-f]{16}` in the path segment / directory name / file name; the user can also give it directly.
  **Do not take a WeChat account `wxid_...` as the AppID** — a wrong V1MMWX decryption key only produces garbage, it never reports a wrong password.
- The mini-program package may come from: PC WeChat 3.x/4.x cache, Android/iOS cache, user export. PC packages usually carry the `V1MMWX` wrapper; mobile packages are usually plaintext.

## 1. Unpacking (run this first)

```bash
bash "${SKILL_DIR}/scripts/miniapp_unpack.sh" \
  --in "<absolute path of the wxapkg, zip or directory>" \
  --out "<taskRoot>/miniapp" \
  --appid "<wx...>"          # optional, the script infers it from the path
```

Artifacts (`<taskRoot>/miniapp/<appid>/`):

| Path | Contents |
|---|---|
| `raw/` | Original files extracted by the in-house safe parser (path traversal prevented; JS/JSON can still be audited even if decompilation fails) |
| `decrypted/` | The package after V1MMWX decryption |
| `src_wedecode/` | wedecode quality unpacking (if installed; WXML bindings are best preserved, good support for 4.x) |
| `src_unveilr/` | unveilr quality unpacking (if `UNVEILR_DIR` is set; WXML cross-validation) |
| `src_killwxapkg/` | KillWxapkg fallback (sandbox / dedicated directory; WXML may lose its bindings) |
| `source` | The artifact with the highest quality score (symlink, use it for the audit first) |
| `manifest.json` | AppID, package hashes, tools, quality score, warnings |

The script: detects plaintext / `V1MMWX` / legacy mac encryption → decrypts when the AppID is known → pre-validates the index (rejects `../`, absolute paths, UNC, NUL, over-long names) → extracts safely → tries wedecode / unveilr / killwxapkg in order → runs every artifact through the quality gate → selects the best one.

**Do not only look at the tool exit code**: KillWxapkg may also exit 0 on failure; rely on `quality.status` in `manifest.json` and on whether `source` exists. When the quality is `partial`, close the gaps with dynamic verification first.

## 2. Static audit

```text
miniapp_audit(dir="<taskRoot>/miniapp/<appid>/source")
```

Output (`runDir/miniapp-audit/`):

- `report.json`: routes / endpoints / secrets / cloud / sign_candidates / sourcemaps / osv / summary
- `endpoints.txt`: each line `METHOD URL  # file:line`
- `secrets.txt`: masked value + type + `file:line` + context

Audit focus:
1. **Interfaces and domains**: `wx.request/uploadFile/downloadFile/connectSocket`, `wx.cloud.callFunction`, `collection`, `uploadFile/downloadFile`, `web-view src`, third-party SDKs.
2. **Secrets**: AppSecret (32 hex), payment keys, cloud AK/SK, map keys, JWT, AES key/iv, private keys, upload tokens.
3. **Cloud development**: `env`, cloud function names, collection names, storage paths.
4. **Signing / encryption**: the definitions and call sites of `sign/hmac/md5/sha/aes/encrypt/decrypt`.
5. **Routes**: the pages / subPackages / plugins of `app.json`/`app-config.json`; high-value pages (login / payment / order / address / membership / upload).
6. **sourcemap**: `*.js.map`, `//# sourceMappingURL`; a hit is high value.
7. **Dependencies**: `package.json` → OSV.

Output discipline: every interface / secret must carry `file:line`; keep only masked values for secrets; write guesses without evidence as `hypothesis`, do not treat them as confirmed.

## 3. Integration with this platform

| Mini-program finding | Platform action |
|---|---|
| AppID / the mini program itself | `insert_assets(type=app, bundle_id=<AppID>, app_name=<name>)` |
| Interface list | `insert_assets(type=endpoint)` (with the source and status codes) |
| Hardcoded secret | `record_fact` (full text, for later verification) + `save_evidence` (masked file / line number) |
| Cloud environment / functions / collections | `record_fact`; do read-only probing per `references/04-cloudbase-security.md` |
| Captured requests / responses | `traffic_search` / `traffic_get` + binding the traffic to the finding |
| Unauthorized-access candidates | `session_login` to create two identities A/B → `http_request` for comparison → `diff_responses` |
| Vulnerabilities | `report_finding` (source line + request and response + reproduction command + impact + fix) |
| Unpacking artifacts | `save_evidence` (source lines, manifest, audit JSON) |

Mini-program entries that already exist in the platform (do not reinvent the wheel):
- `skills/src-hunting/references/authbypass-test.md:108,309` (mini-program code / redirect code, empty `loginByOpenId`)
- `skills/src-hunting/references/idor-test.md:187,496` (cloud Registry, a token hardcoded in the bundled JS)
- `skills/src-hunting/references/` technique index (the short table):20,30-31,53,92 (cloud function Registry, customer-service chain, empty openId)

## 4. Dynamic verification

### 4.1 Traffic capture (PC WeChat / emulator / iOS)

The mini programs of PC WeChat 3.4.5+ are carried by the `WeChatAppEx.exe`/WMPF runtime, which **does not read the system proxy**. Force the forwarding per process with Proxifier:

- Process rules: `WeChat.exe;WeChatAppEx.exe;WeChatPlayer.exe;WechatBrowser.exe;WeChatAppEx*.exe`
- Point the proxy at the platform MITM address; install and trust the platform CA; tick `Use target hostname in proxy request if available`
- Android 7+ does not trust user certificates: use an Android 5/6 emulator, or root + Magisk system certificate, or Postern SOCKS
- iOS: Wi-Fi proxy + configuration profile + certificate trust settings
- No traffic captured: troubleshoot along the cause tree in `references/02-traffic-interception.md` (WMPF network stack / certificate / pinning / QUIC / proxy conflicts)

### 4.2 Session state and unauthorized access

- `session_login` supports form / JSON / Header / Cookie; mini-program tokens are often in `Authorization`, `X-Token`, `token` or the query string.
- Create sessions for two test accounts (A/B) and run the 10-state matrix against every sensitive interface (see `references/03-auth-and-session.md`).
- Compare object IDs with the A/B pair and take the smallest sample.
- `diff_responses` compares the structural differences of the A/B responses (length / fields / status codes).

### 4.3 Cloud development / payment / open capabilities

- Cloud functions: the full set of function names, minimized / emptied / swapped parameters, `getWXContext().OPENID` vs the openid in the input parameters.
- Database / storage: rules `read:true`/`write:true`, `doc.get`, `aggregate/watch`, fileID enumeration.
- Payment: server-side price calculation, callback signature verification, cumulative refunds, idempotency (test merchants / sandbox only).
- Open capabilities: mini-program code `scene/page`, URL Link `query`, subscription messages `touser/page`, cross-mini-program navigation `appId/path/extraData`.

## 5. Reference files (open as needed, never read them all)

| File | When to read it |
|---|---|
| `references/00-overview.md` | The first mini-program project, when you need the full flow |
| `references/01-recon-and-unpack.md` | Getting the package path, decryption, troubleshooting unpack failures |
| `references/02-traffic-interception.md` | No traffic captured / certificate / pinning |
| `references/03-auth-and-session.md` | Login chain, session_key, phone number, unauthorized-access matrix |
| `references/04-cloudbase-security.md` | Cloud function / database / storage rules |
| `references/05-open-capability-abuse.md` | Mini-program code / URL Link / subscription / customer service / payment / shipping |
| `references/06-vuln-catalog.md` | Trigger / steps / evidence / false positives of 43 vulnerability classes |
| `references/07-webview-plugin-worker.md` | web-view / H5 / plugin / Worker / cross-mini-program navigation / CPRF |
| `references/08-casebook.md` | Finding the breakthrough, seeing what real cases share |
| `references/09-checklists.md` | The five checklists: information gathering / interfaces / cloud development / payment / privacy |
| `references/10-automation.md` | AST / taint / LLM / dynamic auth matrix / deobfuscation |
| `references/11-reporting.md` | Report structure and the reasons SRC rejects |
| `references/12-sources.md` | Official documentation / tools / research sources |

## 6. Completion self-check

- [ ] The AppID, the package SHA-256, the unpacking tool and the quality score are written to `manifest.json`.
- [ ] The interface list has been registered with `insert_assets(type=endpoint)`, each entry with its source.
- [ ] Secrets are recorded with `record_fact`/`save_evidence`, with masked values.
- [ ] The cloud environment / functions / collections are registered and their rules assessed.
- [ ] The high-value pages (login / payment / order / address / membership / upload) are covered.
- [ ] The unauthorized-access matrix covers at least: no token, empty token, A→B, ordinary→admin, expired / forged token.
- [ ] Every finding has a source line / request and response / reproduction command / impact / fix; high/critical passes `evidence_check`.
- [ ] Limitations such as unsafe file names inside the package / a `partial` unpack are written down in the report.
