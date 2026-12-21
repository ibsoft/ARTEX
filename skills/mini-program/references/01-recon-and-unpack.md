# 01 · Information gathering, package retrieval and unpacking

## Package paths

### Windows WeChat 3.x
```
C:\Users\<user>\Documents\WeChat Files\Applet\<appid>\<version>\
  __APP__.wxapkg        # main package
  __FULL__.wxapkg       # full package (present in some caches)
  __SUBCONTEXT__.wxapkg # subcontext
  _pages_xxx_.wxapkg    # subpackage
  plugin.wxapkg         # plugin
```
- Usually `V1MMWX` encrypted; the folder name is the AppID.
- `publicLib`/`publicTestLib` are base libraries, not business code.

### Windows WeChat 4.x (Radium)
```
C:\Users\<user>\AppData\Roaming\Tencent\xwechat\radium\users\<hash>\applet\packages\<appid>\<version>\
C:\Users\<user>\AppData\Roaming\Tencent\xwechat\radium\Applet\packages\<appid>\<version>\
C:\Users\<user>\AppData\Roaming\Tencent\WeChat\radium\Applet\packages\<appid>\<version>\
```
- `xwechat_files` is the chat file directory and usually contains no wxapkg.
- Still mostly `V1MMWX`; subpackages are downloaded on demand, **pages never opened are not written to disk** — before testing, have the user walk the target pages.
- Both radium paths may exist, a recursive scan is needed.

### macOS
```
~/Library/Containers/com.tencent.xinWeChat/Data/.wxapplet/packages/<appid>/<version>/__APP__.wxapkg  # 3.x
~/Library/Containers/com.tencent.xinWeChat/Data/Documents/app_data/radium/users/<hash>/applet/packages/<appid>/<version>/  # 4.x
~/Library/Containers/com.tencent.xinWeChat/Data/Documents/app_data/radium/Applet/packages/<appid>/<version>/
```
- 3.8.0+ is mostly plaintext; <3.8.0 is AES-ECB + the trailing `WAPkgEncryptedTagForMac`, the key must be extracted with Frida; for 4.x look at the file header.

### Android
```
/data/data/com.tencent.mm/MicroMsg/<hash>/appbrand/pkg/*.wxapkg
/data/data/com.tencent.mm/MicroMsg/appbrand/pkg/general/*.wxapkg
/data/user/999/com.tencent.mm/MicroMsg/<hash>/appbrand/pkg/
```
- Root / rooted emulator required; the package name is mostly numeric, not the AppID; usually plaintext.

### iOS
```
/var/mobile/Containers/Data/Application/<UUID>/Library/WechatPrivate/<hash>/WeApp/LocalCache/release/<appid>/<n>.wxapkg
```
- Jailbreak required; the folder name is the AppID; usually plaintext.

### Developer tools
There is no stable path on which "opening any mini program gives you a plaintext wxapkg"; `WeappFileSystem` is the runtime file system and `WeappVendor` is the framework code.

## AppID

- Format: `wx` + 16 lowercase hex digits.
- PC / macOS / iOS: the name of the `packages/<appid>/<version>` folder.
- Android: the package name is not the AppID; confirm it with "more info" / traffic capture / configuration correlation.
- **`wxid_...` is a WeChat account, not an AppID**; a wrong value only produces garbage.

## Package format (plaintext)

```
0xBE + u32 info1 + u32 indexLen + u32 bodyLen + 0xED + u32 fileCount
+ entries(nameLen + name + offset + size) + data
```
Compatibility:
- `indexLen` may or may not include the 4B fileCount → `14+indexLen+bodyLen` or `18+indexLen+bodyLen`.
- The offset may be absolute or relative to the data area; decide with the offset of the first file.
- The data area may overlap; do not assume it is contiguous.
- File names may start with `/` and contain `__plugin__/`, `plugin-private://`.

## V1MMWX decryption

```python
key = PBKDF2-HMAC-SHA1(appid, b"saltiest", 1000, 32)
head = AES-256-CBC-decrypt(key, IV=b"the iv: 16 bytes", data[6:1030])[:1023]
xor = ord(appid[-2])
plain = head + bytes(b ^ xor for b in data[1030:])
```
After decryption, verify `plain[0]==0xBE`, `plain[13]==0xED` and a self-consistent length.

## Unpacking tool ladder

1. **In-house safe extraction**: `scripts/wxapkg_safe.py` — index pre-validation, rejects `../` / absolute paths / UNC / NUL, safe extraction. Even if decompilation fails, JS/JSON can still be audited.
2. **wedecode** (if installed): the best support for 4.x / subpackages, WXML bindings are preserved.
3. **unveilr** (if `UNVEILR_DIR` is set): WXML quality cross-validation.
4. **KillWxapkg** (fallback): fast, MIT; but the WXML may lose `{{}}/wx:if/wx:for`, and a failure may still exit 0, so you must look at the artifacts.

## Quality gate

- `app.json/app-config.json` is parsable and `pages` is not empty.
- WXML non-empty rate, binding rate (`{{`), placeholder ratio.
- JS non-empty rate, `Page({data:{}})` placeholder ratio.
- Detecting `batchAddCompiledTemplate`/`__wxCodeSpace__` → `partial`.
- When the quality is `partial`, the WXML logic may be missing, close the gaps with dynamic verification first.

## Common failure causes

| Symptom | Cause |
|---|---|
| Garbage output / wrong first marker | Wrong AppID (a wxid was used / wrong case) |
| No file found at all | `-in` was given the AppID directory instead of the version directory (KillWxapkg does not recurse) |
| File count is 0 | Incompatible index length variant / offset base |
| Path traversal warning | A file name inside the package contains `../` (untrusted package) |
| Empty WXML shells | New template / insufficient tool restore capability / subpackage not downloaded |
| Plugin configuration lost | Some tools delete `plugins`, they must be restored from `app-config.json` or the plugin package |
