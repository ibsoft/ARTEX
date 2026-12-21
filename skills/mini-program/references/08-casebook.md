# 08 · Casebook (masked)

| # | Case | Type | Key technique | Reusable point |
|---|---|---|---|---|
| 1 | A training mini program | Missing authorization + admin password leak | Decompile and find `user/getUserInfoByUsername`; craft `username/school` to get the admin MD5 password directly; then log in with `loginByUsernameAndPassword` | The route naming `xxxByUsername/ByPhone/ById` is a high-incidence spot for missing authorization |
| 2 | Same | Authorization bypass + logic | Bypass by removing the `token` parameter; log in by changing the response to `code=0`; enumerate the Cookie `NetId` | Removing the authorization parameter, response packet tampering, unauthorized access through a Cookie parameter |
| 3 | Same | Arbitrary password reset + AppSecret leak | The verification code at the password change can be bypassed; `%%` triggers an error that echoes the appid / secret | Error echo, verification code logic |
| 4 | Four charity mini programs of a public SRC | Information leak / frontend bypass / unauthorized access | Emptying `phone/mobilePhone` returns all the orders; the response `code=0`, `false→true` enters the admin backend; `member_id` enumerates the shipping addresses | Fuzzy query with empty parameters, response tampering, `member_id` IDOR |
| 5 | Arbitrary user login in a mini program | session_key leak | Capture `encryptedData/iv/sessionKey`; AES-decrypt and change `phoneNumber`; re-encrypt and replay; query the user info with the interface | A `sessionKey` appearing in a request is already high severity; AES-128-CBC/PKCS#7 |
| 6 | A sign-encrypted mini program | Signature reverse engineering + account takeover + IDOR | Determine the sign parameters by subtraction; find the HMAC-MD5 in the decompiled code; reproduce it in Python; change the sessionKey to log in as someone else; `addressId` enumerates the orders | Reverse engineering the signature algorithm, parameter sorting, URL decoding |
| 7 | A cloud development mini program | Cloud database unauthorized access | The decompiled code shows `wx.cloud.database().collection("checkUser").where({userId})`; repackage to change the query; `inotifywait` to replace the cached package | Direct frontend queries against the cloud DB, repackaging / replacing the package |
| 8 | A crowdsourced testing mini program | Missing authorization detour | The `Access-Control-Allow-Origin` response header reveals another domain; the 405 page has a customer service QQ; learns that only one province's IP is allowed; changing the IP reaches the H5 test page | Detour through the response header / customer service / geo restriction |
| 9 | A graduate exam mini program | Hardcoded secret + IDOR + payment bypass | The cloud storage SecretKey and the SMS key; `GET /certifications/:uid` reads someone else's name / school; `PUT /certifications/:id` overwrites; the local cache decides the VIP | Cloud storage keys, RESTful IDOR, client-side entitlement decisions |
| 10 | A university check-in mini program | Client-side key forging tokens | Teachers and students share the same API base; the frontend SecretKey can sign a token for any student number; check in on their behalf / forge a leave request | Shared API base, client-side token signing |
| 11 | An e-commerce mini program | Payment amount tampering | The client sends `total_fee`; the server does not recompute; a 0.01 yuan order succeeds | Server-side price calculation, consistency of the order amount |
| 12 | A content mini program | Subscription message abuse | `touser` can be any openid; `page` is controllable; a phishing page is sent to a test account | An allowlist for `touser/page`, rate limiting |

## Common patterns

- The entry point is a "normal page + normal request", the vulnerability is in the "parameters" and the "backend trust".
- High-incidence parameters: `xxxByUserId/ByPhone/ByUsername`, `member_id`, `addressId`, `orderId`, `uid`, `openid`, `role`, `status`.
- High-incidence root causes:
  - the frontend hides a button instead of authorizing
  - the response packet is treated as the permission
  - the client computes the price / decides the VIP
  - the cloud function only checks the login
  - the DB rule is `read:true`
  - the secret is hardcoded
- High-incidence evidence: the A/B pair of accounts, the response differences, the order amount comparison, the session_key decryption, a cloud function returning someone else's data.

## Quick breakthroughs

1. Search for the `ByUserId/ByPhone/ByUsername/ByOpenId` routes.
2. Search for the client-controllable fields `role/isAdmin/vip/level/status`.
3. Search for `session_key/sessionKey/encryptedData/iv`.
4. Search for `appsecret/mch_key/aesKey/iv/privateKey`.
5. Search for the `cloud.callFunction` function names, especially `admin/delete/export/listAll`.
6. Search for the `collection(` collection names, together with the `read:true` rules.
7. Search for the `getPhoneNumber` binding logic.
8. Search for the `sign/hmac/md5/sha` signing functions.
9. Search for `web-view src` and `navigateToMiniProgram`.
10. Search for `check_path/env_version/trial/develop`.
