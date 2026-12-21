# 03 · Session state and unauthorized access

## Standard login chain

```
Mini program                  Developer server                  WeChat server
  | wx.login() -> code(5min,once)           |                                     |
  | ---- code ------------------->          |                                     |
  |                                         | GET /sns/jscode2session             |
  |                                         | appid+secret+js_code+grant_type     |
  |                                         | ----------------------------->      |
  |                                         | <---- openid, session_key, unionid  |
  |                                         | create custom token (bound to openid)|
  | <---- token -------------------         |                                     |
  | store in storage, send token later      |                                     |
```

- `code` is valid for 5 minutes and one-time; `code2Session` must be called from the server.
- `session_key` is the open-data AES key and **must not be sent to the client**; with a leak plus `encryptedData/iv` the phone number and more can be decrypted.
- `unionid` is used to link multiple applications on the same open platform; a leak allows cross-application correlation.
- Custom session state: a random token bound to the openid + an expiry time; do not use the openid / unionid as the token; do not put it in the URL.

## Phone number quick verification

New flow:
1. The `<button open-type="getPhoneNumber">` callback gets `e.detail.code` (5 minutes, one-time).
2. The server sends `POST https://api.weixin.qq.com/wxa/business/getuserphonenumber?access_token=...` with the body `{"code":"..."}`.
3. It returns `phone_info.phoneNumber / purePhoneNumber / countryCode / watermark`.
4. The server verifies `watermark.appid` and then binds.

Old flow: `encryptedData + iv + session_key`, AES-128-CBC/PKCS#7:
```
aeskey = Base64_Decode(session_key)
iv     = Base64_Decode(iv)
plain  = AES-128-CBC-Decrypt(aeskey, iv, Base64_Decode(encryptedData))
```
After decryption, verify `watermark.appid`.

Test points:
- `session_key`/`sessionKey`/`sk` appear in the request / response → high severity; verify whether decryption / re-encryption is possible.
- Whether the binding interface trusts only the client-side `phoneNumber`; swap in a second phone number / someone else's phone number.
- Whether the `code` can be replayed; whether the server consumes it only once; whether the appid is verified.
- Whether the decryption happens on the frontend, whether the frontend embeds the AES key.
- Whether rebinding the phone number skips the old verification.
- Whether the phone number is used as the login / authorization credential.

## Missing authorization / unauthorized-access matrix (at least 10 states per sensitive interface)

| # | Identity / credential | Purpose |
|---|---|---|
| 1 | No token | Missing authorization |
| 2 | Empty token / `Bearer ` / `null` | Empty-value authorization bypass |
| 3 | Expired token | Expiry validation |
| 4 | A's token + A's resource | Normal baseline |
| 5 | A's token + B's resource ID | Horizontal unauthorized access |
| 6 | B's token + A's resource ID | Bidirectional validation |
| 7 | Ordinary user token + admin interface | Vertical unauthorized access |
| 8 | Forged / tampered token (alg none, weak key, kid/jku) | Token forgery |
| 9 | Remove the token parameter / rename the parameter / change the method / change the Content-Type | Authorization bypass |
| 10 | Replay an old request / old code / old signature | Replay |

Additional:
- Replace `userId/openid/unionid/member_id/uid/customerId/phone`.
- `role/isAdmin/vip/level/status` — the client-controllable bits.
- Whether the backend misuses `X-WX-OPENID`/`X-WX-UNIONID`/`X-Forwarded-For`.
- The token in the URL / Referer / logs; invalidation on logout; concurrency from several devices.
- GraphQL: `node(id:)`, `viewer`, `me`, batch queries, introspection.
- Bulk / export: a larger `pageSize`, `export`, `download`, `listAll`.

## Common account takeover paths

1. session_key leaks → decrypt `encryptedData` → change the phone number → re-encrypt and replay.
2. The phone number binding trusts only the client → change `phoneNumber` in the request directly.
3. The verification code is echoed back / can be brute forced / can be deleted / can be reused.
4. Rebinding the phone number does not require verification of the old phone number.
5. The frontend signs the token (SecretKey hardcoded) → forge any userId/openid.
6. The backend trusts the `code=0`/`false→true` in the response packet.

## JWT checks

- Decode the header / payload; check `alg`, `exp`, `aud`, `iss`.
- `alg:none`, weak HMAC keys, `kid` injection, `jku/x5u`.
- Whether the server only decodes and does not verify; whether the token is in the URL.
- Whether an expired token still works; whether it is invalidated after logout.

## Session management

- Whether an old token can still access after logout.
- Whether simultaneous logins from several devices kick each other out.
- Token entropy / predictability.
- Session fixation / concurrent login.
