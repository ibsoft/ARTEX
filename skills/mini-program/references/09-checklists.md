# 09 · Checklists

## Information gathering

- [ ] Mini-program name, AppID, owner, developer, customer service, version, update time, base library version.
- [ ] The service and data URLs of "more info" (the request/upload/download/socket domain allowlist).
- [ ] Related official accounts / channels / APP / website / ICP filing / trademark / software copyright.
- [ ] Mini-program code / URL Link / Short Link / URL Scheme; the share card path.
- [ ] Main package / subpackages / independent subpackage / plugins; the full route set of `app.json`; `sitemap.json`.
- [ ] The cloud development envId, the cloud function names, the collection names, the storage paths.
- [ ] Interface domains / subdomains / C segment / ports / fingerprint / WAF / CDN / test environments (dev/test/uat/pre).
- [ ] GitHub/Gitee leaks, sourceMap, `.git`, Swagger, error pages, debug pages.
- [ ] Privacy policy, third-party SDK list, collected fields, permission requests.
- [ ] Company information: subsidiaries, e-mail, employees, supply chain.
- [ ] Historical versions: third-party mini-program stores, captured traffic caches, old subpackages.
- [ ] Business model: e-commerce / finance / healthcare / education / government, lock onto the high-value interfaces.

## Interface testing

- [ ] Authentication: no / empty / expired / someone else's token, JWT tampering, alg none, weak key, kid/jku.
- [ ] Authorization: horizontal / vertical / cross-tenant; replace `userId/openid/unionid/member_id/orderId/addressId`.
- [ ] Method / Content-Type: GET↔POST, JSON↔form, parameter pollution (`id=1&id=2`).
- [ ] Parameters: empty/null/0/negative/decimal/oversized/array/object/Unicode/truncated/repeated.
- [ ] Injection: SQLi, NoSQLi, command, SSTI, SSRF, XXE, deserialization.
- [ ] Upload: extension / MIME / magic / SVG / HTML / zip / path traversal / overwrite / size / cloud fileID.
- [ ] Download: replace `fileId/path/url`, path traversal, signed URL expiry, bulk export.
- [ ] Payment: amount / quantity / currency / coupon / order ownership / prepay_id / callback / refund / shipping.
- [ ] Messages: SMS / e-mail rate limiting, verification code reuse / echo / brute force, user enumeration.
- [ ] Business: step skipping, state tampering, response tampering, concurrency, stock, points, lottery, membership.
- [ ] Cloud development: function names / authorization / DB rules / storage rules / HTTP API / shared environment.
- [ ] Open capabilities: mini-program code / URL Link parameters, subscription touser/page, customer service messages, navigation appId/path.
- [ ] Privacy: plaintext PII, collecting before consent, excessive collection, local storage, logs.

## Cloud development specific

- [ ] envId leak; whether the test / production environments are distinguished.
- [ ] The full set of `callFunction` function names; whether every function only checks the login.
- [ ] Whether the security rule `*` is `invoke:true`; whether the anonymous case is excluded; function-level exceptions.
- [ ] Whether the function body uses `getWXContext().OPENID` instead of the input parameter openid; the role / ownership check.
- [ ] Inputs: SQL/NoSQL / command / SSRF / path traversal / eval / `require(userInput)`.
- [ ] The collection list; the read/write/create/update/delete rules of each collection.
- [ ] Whether it is `read:true`/`write:true`; whether it only checks `auth != null`.
- [ ] `doc.get/update/remove`; `where` in bulk; bypassing `aggregate/watch/count`.
- [ ] Whether `get()` can traverse; the correct use of the `{openid}` variable.
- [ ] The cloud storage read/write; fileID enumeration; the validity period of the temporary URL; the upload type / size; overwrite / delete.
- [ ] The source of the HTTP API access_token; the AppSecret leak; the HTTP trigger on the public internet.
- [ ] A shared environment across mini programs; the not-logged-in mode `auth == null`.
- [ ] The cloud function logs / environment variables leaking secrets / internal addresses / connection strings.

## Payment specific

- [ ] The order price comes from the server-side DB; the product / quantity / price / coupon are consistent.
- [ ] The amount unit (cent / yuan), negative / 0 / decimal / oversized / currency.
- [ ] The order belongs to the openid; you cannot pay someone else's order; you cannot change `out_trade_no`.
- [ ] `prepay_id` is bound to appid/mchid/openid; the `requestPayment` signature is correct.
- [ ] The callback: signature verification, the time window, `Wechatpay-Serial`, the APIv3 key decryption, the amount / merchant number / order number validation, idempotency.
- [ ] `return_code=SUCCESS` is not accepted as the only basis; a client-side "payment successful" is not accepted.
- [ ] Refund: the permission, amount ≤ amount paid, cumulative ≤ amount paid, refund to the original route, callback signature verification, the state machine, concurrency.
- [ ] Shipping: the order ownership, the logistics tracking number, virtual shipping, `notifyConfirmReceive`.
- [ ] Reconciliation: the daily bill, abnormal orders, duplicate payments, dropped orders.
- [ ] Sandbox / test merchant / 0.01 yuan; no real shipping.

## Privacy compliance

- [ ] The privacy pop-up on the first run; not pre-checked; the basic functions still work after a refusal.
- [ ] Before collecting, the purpose / method / scope / retention period is stated; separate consent for sensitive information.
- [ ] The items actually collected in the captured traffic match the privacy policy / SDK list.
- [ ] Permissions: location / camera / microphone / photo album / clipboard / contacts / device information; the minimum necessary.
- [ ] Transport over HTTPS; the PII is not plaintext in the URL / Header / Body; field-level encryption (AES-GCM/ChaCha20-Poly1305 with iv/tag); the signature / HMAC resists replay.
- [ ] Storage: no plaintext token/PII locally; encrypted / masked on the server; the retention period.
- [ ] User rights: query / correct / delete / withdraw / cancel the account / complain.
- [ ] Third-party SDKs: the list / purpose / shared fields / separate consent / anonymization.
- [ ] Minors / sensitive personal information / cross-border transfer.
