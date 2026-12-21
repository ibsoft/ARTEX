# 06 · Full catalog of vulnerability types

> Each entry gives: trigger condition / test steps / required evidence / common false positives. Grouped by category.

## Authentication and authorization

### 1 Unauthorized access
- Trigger: the interface has no authorization or the authorization can be bypassed; a public business flow does no login check.
- Test: remove / empty the token, rename the parameter, change the method, change the Content-Type, access the route directly.
- Evidence: a request without credentials returns sensitive data; compare with the response of an authenticated session.
- False positive: 401/403; public products / announcements; the response returns empty data.

### 2 Horizontal unauthorized access (IDOR)
- Trigger: the object ID is predictable / replaceable; the backend only queries by ID and does not check the ownership.
- Test: A/B two accounts; `id±1`, UUID replacement, bulk interfaces, export / download, GraphQL `node(id:)`.
- Evidence: A's token reads B's name / phone number / order; take the smallest sample.
- False positive: 403; the data belongs to the same user; the ID is not guessable and there is no enumeration.

### 3 Vertical unauthorized access
- Trigger: the role / permission check is missing; an admin interface is exposed.
- Test: an ordinary account accesses an admin route; change `role/isAdmin`; use a hidden interface of another menu.
- Evidence: an ordinary account successfully calls the admin interface / sees the admin data.
- False positive: the interface is public by design; the admin data is not sensitive.

### 4 Arbitrary user login / account takeover
- Trigger: `session_key` leaks; the phone number binding trusts only the client; the verification code can be bypassed; rebinding without verification of the old one.
- Test: capture `encryptedData/iv/sessionKey`; decrypt, change the phone number, encrypt again and replay; verify with your own two accounts; change the phone number in the binding request.
- Evidence: logging in as B with A's session; `watermark.appid` matches; a screen recording.
- False positive: only the local display changed; the server rejects it; the session_key is already invalid.

### 5 Arbitrary password reset
- Trigger: the verification code is echoed back / can be brute forced / can be removed; the response packet is changed to `code=0`; user enumeration; Host header injection.
- Test: your own two accounts; remove the verification code parameter; modify the response; replay; swap the phone number.
- Evidence: after the reset you can log in with your own test account B; the request / response.
- False positive: the frontend reports success but the backend did not change anything; the verification code is still validated.

### 6 JWT problems
- Trigger: `alg:none`, a weak HMAC key, `kid` injection, `jku/x5u`, `exp/aud/iss` not validated, the token in the URL.
- Test: decode the JWT; change the alg / claims; hashcat the weak key; swap the `kid`; replay an expired token.
- Evidence: the forged token is accepted by the server; someone else's data is reached.
- False positive: the frontend only decodes; the server verifies the signature correctly; a short TTL and no sensitive operation.

### 7 Session management
- Trigger: logout does not invalidate, the token is predictable, session fixation, several devices do not kick each other out, the token never expires.
- Test: replay after logout; log in concurrently; access with an old token; token entropy analysis.
- Evidence: the old token still works after logout; several devices are valid at the same time.
- False positive: a short TTL; the server has a blacklist; a display-only interface.

### 8 SMS / email bombing
- Trigger: no graphic captcha / rate limiting / human check; the parameters can be removed; no limit on both the phone number and the UID dimensions.
- Test: only your own phone number; a small number, or 0 messages; observe the response codes; test removing the parameter, changing `scene`, changing `mobile`.
- Evidence: the count of successful consecutive sends, the response time.
- False positive: there is rate limiting but only per IP; there is a graphic captcha; test environment only.

### 9 User enumeration
- Trigger: the login / registration / password recovery responses differ; the timing differs.
- Test: compare the status code, the wording, the length and the time for a known / unknown phone number.
- Evidence: a stable difference;
- False positive: uniform wording; WAF interference; timing noise.

## Data and information

### 10 Hardcoded secrets
- Trigger: the AppSecret, AK/SK, merchant keys, the SMS key, the map key, the JWT secret, the AES key, private keys.
- Test: a global search over the decompiled code; entropy detection; confirm whether it is valid (minimal, read-only).
- Evidence: the file / line number, the masked secret, the context; proof of validity.
- False positive: a placeholder / test key; already rotated; a public key; a public appId.

### 11 Information leak (sourceMap / debug / errors)
- Trigger: the sourceMap is accessible, `vConsole` is not disabled, `wx.setEnableDebug`, error stack traces, Swagger, `.git`, the test environment.
- Test: request `*.map`, `/debug`, `/swagger`, `/.git/config`; look at the error echo.
- Evidence: the URL, the response, screenshots of the source / configuration.
- False positive: only minified code; no sensitive information; public documentation.

### 12 Plaintext in local storage
- Trigger: `wx.setStorageSync` stores the token / phone number / ID number / bank card.
- Test: inspect the storage in the developer tools / on a real device; whether it is cleared after logout.
- Evidence: a screenshot of the key / value pairs (masked).
- False positive: only non-sensitive cache is stored; it is encrypted; short-lived.

### 13 Log leak
- Trigger: `console.log` prints the token / PII; real-time log reporting.
- Test: look at the console with vConsole / the developer tools; search for the logging code.
- Evidence: a log screenshot; the code location.
- False positive: debug builds only; no sensitive fields.

### 14 Crawler enumeration
- Trigger: auto-incrementing IDs, no rate limiting, no login / human check.
- Test: 5 consecutive IDs; observe whether the data of different users is returned.
- Evidence: the difference between the consecutive requests and responses.
- False positive: public data; rate limiting exists; the ID is not predictable.

### 15 File download / IDOR
- Trigger: `fileId`/`path` is replaceable; the download interface has no ownership check.
- Test: swap in your own other file ID; swap in someone else's ID (a few); path traversal.
- Evidence: the downloaded content, the file metadata.
- False positive: a signed URL; a public file; no sensitive content.

## Business logic

### 16 Payment amount / quantity tampering
- Trigger: the server uses the client-side price / quantity; negative / decimal / 0; the coupon is computed on the frontend.
- Test: change `amount/price/total_fee/quantity`; use 0.01 yuan / the sandbox; use the sandbox / test merchant flow.
- Evidence: the comparison of the order amount with the original product price; the order request / response.
- False positive: the server recomputes; the payment page shows the correct value; the sandbox.

### 17 Payment callback forgery / replay
- Trigger: no signature verification, only `return_code` is checked, the amount / merchant number / order number are not validated, no idempotency.
- Test: the sandbox / test merchant; craft a callback; replay the same callback; change the amount / order number.
- Evidence: the order status is changed; the callback request / response; the signature verification logs.
- False positive: the signature verification is correct; the sandbox does not take effect; no real money.

### 18 Refund logic
- Trigger: the refund amount > the amount paid; several refunds accumulate over the amount paid; refunding someone else; the refund has no permission.
- Test: your own test order; a small amount; test the accumulation; test the concurrency.
- Evidence: the refund records, the balance change (test account).
- False positive: the refund is rejected; there is a cumulative check; test environment.

### 19 Coupons / points / membership
- Trigger: concurrent claiming, negative values, stacking, unlimited claiming, IDOR, the client decides the VIP state.
- Test: 5-10 concurrent attempts; change `couponId/userId/count`; change the local VIP flag.
- Evidence: the records of several successes; the VIP content read by an account that did not pay.
- False positive: idempotency / a lock; frontend display only; blocked by risk control.

### 20 Race condition
- Trigger: claiming / redemption / lottery / withdrawal without a lock.
- Test: 5-10 concurrent requests; observe the number of successes.
- Evidence: several successes; abnormal stock / balance (test account).
- False positive: an idempotency key; a queue; only one success.

### 21 Step skipping / state tampering
- Trigger: a multi-step flow can skip steps; the state is passed by the client.
- Test: call the later interface directly; change `status/step`; remove the preceding parameters.
- Evidence: the later interface succeeds; an abnormal order state.
- False positive: the backend validates the state machine; display only.

### 22 Response packet tampering / frontend bypass
- Trigger: the frontend decides based on the response `code/status/isAdmin`; the backend does not re-verify.
- Test: change the response to `code=0`, `false→true`; change the local cache; refresh.
- Evidence: entering the admin / seeing the data; but you must also prove that the backend accepted the subsequent requests.
- False positive: only the frontend page changed and the backend interface returns 403; no actual data.

## Injection and execution

### 23 SQL injection
- Trigger: SQL concatenation; parameters concatenated into `order by`/`like`/`in`.
- Test: single quote / boolean / time-based blind injection; prove it read-only; do not dump the database.
- Evidence: an error / boolean difference / delay; read one record only.
- False positive: blocked by the WAF; parameterized queries; a uniform error page.

### 24 NoSQL injection
- Trigger: the Mongo / cloud database query takes the object directly; `$ne/$gt/$where/$regex`.
- Test: `{"$ne":null}`, `{"$gt":""}`, array / object type confusion.
- Evidence: the login is bypassed / more data is returned.
- False positive: type validation; an allowlist; only the sorting is affected.

### 25 Command injection
- Trigger: `child_process.exec`, `system`, `popen` concatenate user input (cloud functions / admin backend).
- Test: the harmless `; echo test`, `| echo test`; do not run destructive commands.
- Evidence: the command output / delay; a textual proof.
- False positive: a parameterized call; an allowlist; no output.

### 26 SSRF
- Trigger: the image proxy, the URL preview, the webhook, the cloud function `axios(userUrl)`.
- Test: your own collaborator domain; internal addresses; cloud metadata; `file://`.
- Evidence: the DNS / HTTP callback; the response difference.
- False positive: the egress is blocked; an allowlist; only an image is returned.

### 27 File upload
- Trigger: the type / extension / MIME validation is missing; the cloud storage is publicly writable; SVG/HTML; path traversal; overwrite.
- Test: a harmless `.txt` / SVG; change the `Content-Type`; change the file name to contain `../`; a large file.
- Evidence: the successful upload, the reachable URL, the content type.
- False positive: stored but not executable; a separate domain; there is an AV scan.

### 28 Path traversal
- Trigger: the `path/file` parameter is concatenated; the download / read interfaces.
- Test: `../`, encoding, double writing; only read your own test files.
- Evidence: reading a file outside the expectation (not sensitive); the response difference.
- False positive: normalization; an allowlist; no file content.

### 29 XSS (web-view / H5)
- Trigger: reflected / stored XSS in the H5; the `web-view` loads a business domain; the JSSDK.
- Test: your own account; `console.log` / a pop-up; insert a stored payload and then remove it.
- Evidence: a screenshot / screen recording; the execution context; the impact (cookie / JSSDK).
- False positive: self-XSS; WeChat blocks it; frontend only with no sensitive data.

### 30 Open redirect
- Trigger: `redirect_url/returnUrl/url` is not on an allowlist; the H5 redirect.
- Test: `https://trusted.com/redirect?url=https://evil.com`; `//evil.com`; encoding bypass.
- Evidence: the redirect to an external domain; a screenshot of the landing page.
- False positive: an allowlist; the same domain; WeChat blocks it.

### 31 CSRF / CPRF
- Trigger: the mini-program request relies on the local token / openid; the share page parameters are controllable; there is no CSRF token.
- Test: craft a share path / mini-program code; the state changes after the victim opens it; use your own two accounts.
- Evidence: the victim's account state changes; the request logs.
- False positive: a user confirmation is required; no state change; the token is validated.

## Cloud development / open capabilities

### 32 Unauthorized access / unauthorized access in cloud functions
- Trigger: `invoke:true`, the default only checks the login, no role / ownership check inside the function.
- Test: call every function with your own account; empty parameters / swap the ID / add an `openid`; compare A and B.
- Evidence: the function returns someone else's data / performs an admin operation; the envId + function name.
- False positive: the function only returns public configuration; there is an internal check; 403.

### 33 Cloud database rule mistakes
- Trigger: `read:true`, `write:true`, the rule only checks the login, the `doc` query is bypassed, `get()` traversal.
- Test: query directly with the client SDK; `where`/`doc`/`aggregate`/`watch`; A/B.
- Evidence: the collection name, the query, the returned data of someone else.
- False positive: public products; the rule is correct; only your own data is returned.

### 34 Unauthorized cloud storage
- Trigger: `read:true`, `write:true`, the fileID is enumerable, the temporary URL stays valid for a long time.
- Test: download someone else's fileID; upload any file; overwrite; delete; list the directory.
- Evidence: the file content / URL / upload result.
- False positive: a public resource; a signed URL; no sensitive content.

### 35 Mini-program code / URL Link parameter injection
- Trigger: `scene/page/query` concatenates SQL / URL / template; `check_path:false`; `env_version` is controllable.
- Test: craft a malicious `scene`/`query`; open the test version; observe the landing page.
- Evidence: the generated code / link, the landing page, the injection result.
- False positive: the parameters are escaped; the page has no sensitive data; internal only.

### 36 Subscription message / customer service message abuse
- Trigger: `touser/page` is controllable; no rate limiting; the template data is not escaped.
- Test: send to your own two accounts; change `touser` to your other account; change `page`.
- Evidence: a screenshot of the received message, the request.
- False positive: it can only be sent to yourself; the template is reviewed; there is rate limiting.

### 37 Payment callback forgery
- Trigger: no signature verification / the verification can be bypassed; the amount / merchant number are not validated; no idempotency.
- Test: the sandbox / test merchant; forge / replay; change the amount.
- Evidence: the order status changes; the callback request / response.
- False positive: the signature verification is correct; the sandbox; no fund loss.

## Client and supply chain

### 38 Reversible / bypassable signature algorithm
- Trigger: the signing key is hardcoded; the signature does not cover all parameters; the timestamp is not validated; the signature can be removed; MD5/HMAC is weak.
- Test: remove the `sign`; change the body without recomputing; replay an old `sign+timestamp`; reverse the frontend algorithm and reproduce it.
- Evidence: two different bodies with the same sign are accepted; the replay succeeds.
- False positive: the server still has a token / risk control; the signature is not the only control.

### 39 Plugin / third-party SDK supply chain
- Trigger: a third-party plugin, an npm package, an analytics SDK or a payment SDK pulls in malicious / vulnerable code.
- Test: walk `plugin.json`, `requirePlugin`, `usingComponents` and the SDK versions; look up the CVEs; check the permissions.
- Evidence: the plugin AppID / version, the code location, the permission list.
- False positive: an official plugin; no sensitive permissions; a patched version.

### 40 Debug mode / sourceMap
- Trigger: the production package calls `wx.setEnableDebug`, vConsole, a public sourceMap.
- Test: turn on the debug mode; request a `.map`; look at the console.
- Evidence: a screenshot of the debug panel, the sourceMap URL.
- False positive: the development build only; no sensitive information.

### 41 Privacy compliance
- Trigger: collecting before consent; excessive collection; PII transmitted / stored in plaintext; no cancellation / withdrawal; undisclosed SDKs.
- Test: capture the traffic and look at the PII; read the privacy policy; look at the permission pop-ups; look at the local storage; compare with what is actually collected.
- Evidence: the request / response, a screenshot of the privacy policy, a screen recording of the permission pop-up.
- False positive: necessary information; consent was given; masked; required by law.

### 42 Transport security
- Trigger: HTTP; plaintext fields; Base64 treated as encryption; the PII is placed in the URL / Header.
- Test: capture the traffic and look at the scheme / the fields; a regex / Luhn check; look at the logs.
- Evidence: the plaintext of the request, a screenshot of the fields.
- False positive: HTTPS and the fields are encrypted; internal only; masked.

### 43 Interface signature reverse engineering
- Trigger: the signature algorithm is on the frontend; the parameter sorting / concatenation is reproducible; the key is hardcoded.
- Test: determine the participating parameters by subtraction; locate the HMAC/MD5 in the decompiled code; reproduce it in Python/Node; modify the packet and replay.
- Evidence: the recomputed request is accepted; two different bodies give a different sign.
- False positive: the server still has a timestamp / random number / risk control; the signature is not the only control.
