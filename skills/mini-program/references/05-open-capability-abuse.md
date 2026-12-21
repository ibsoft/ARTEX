# 05 · WeChat open capability abuse

| Capability | Key interface / parameters | Abuse method | Test focus | Evidence |
|---|---|---|---|---|
| Mini-program code | `wxacode.getUnlimited`: `scene`(≤32), `page`, `check_path`, `env_version` | Inject SQL/NoSQL/URL through `scene/page`; `check_path:false` opens an unpublished page; `env_version:develop/trial` opens the test version | Whether the server concatenates user input; a `page` allowlist; whether `env_version` is client-controllable | The generated code / request, the opened page |
| URL Link | `urllink.generate`: `path`, `query`, `expire_*`, `env_version` | Open redirect, phishing, long-lived links, quota abuse | Whether the target page trusts the `query`; an arbitrary path; an overly long expiry | The link, the landing page, the request |
| URL Scheme | `generatescheme`: `jump_wxa.path/query`, `expire_*` | Scheme hijacking, phishing, test-version entry | Whether `env_version` is controllable; source validation | The scheme, the opening effect |
| Short Link | `shortlink.generate`: `page_url`, `is_permanent` | Permanent short-link phishing, bypassing domain detection | An arbitrary page_url; permanent | The short link, the landing page |
| Subscription message | `subscribeMessage.send`: `touser`, `template_id`, `page`, `data` | Sending a message to any openid, `page` phishing, template data injection, repeated subscription | `touser` limited to the current user; a `page` allowlist; data escaping | The send request, the received screenshot |
| Customer service message | `customerServiceMessage.send`: `touser`, `msgtype`, `miniprogrampage.pagepath` | Impersonating customer service, phishing pages, harassment | `touser` controllable; `pagepath` controllable; the 48h window | The send request, the message screenshot |
| WeChat Pay | `requestPayment`, order placement / callback / refund / shipping | Amount / quantity tampering, callback forgery, replay, over-refunding, zero-price purchase | The server recomputes from the DB price; callback signature verification; cumulative refund validation; the state machine | The order details, the payment parameters, the callback logs |
| Shipping information | `uploadShippingInfo`, `notifyConfirmReceive`, `setMsgJumpPath` | Fake shipping, order ownership tampering, logistics injection | Order ownership; shipping someone else's order; the logistics tracking number | The request, the order status |
| Content security | `msgSecCheck`, `mediaCheckAsync` | Bypassing the check, abusing the quota | Encoding / segmentation / image variants; frontend-only invocation | The request, the check result |
| Share / moments | `onShareAppMessage`, `onShareTimeline`, `shareTicket` | Parameter injection, CPRF, group information leak | Whether the `path` parameter is trusted; over-collection when decrypting `shareTicket` | The share path, the victim's state |
| Cross mini-program navigation | `navigateToMiniProgram`, `openEmbeddedMiniProgram`: `appId/path/extraData/envVersion` | Phishing with an arbitrary appId/path, trusting extraData, the test version | User-controllable appId/path; envVersion; the target page trusting extraData | The navigation request, the landing page |
| WeRun (WeChat Sports) | `wx.getWeRunData` | Step count forgery, excessive privacy collection | Server-side decryption; watermark validation | The decrypted result |
| Biometric authentication | `wx.startSoterAuthentication` | Challenge replay, result forgery | The challenge is one-time; server-side signature verification | The request, the authentication result |

## Mini-program code / URL Link issuing chain

1. Find the backend issuing interface (the wrapper around `getUnlimited`/`urllink.generate`).
2. Observe whether `page/path/query/scene` comes from user input.
3. Construct your own test values (do not inject real SQL; use a harmless marker such as `test123`).
4. Open the generated code / link and see whether the landing page treats the parameters as trusted input (redirect, query, rendering).
5. Test whether `check_path:false` and `env_version:develop/trial` can open unpublished / test-version pages.
6. Test whether `expire_type/time` can be set to long-term / permanent.

## Payment checklist

- [ ] The order price comes from the server-side database, not from the client.
- [ ] Consistency of the product ID / quantity / price / coupon.
- [ ] The amount unit (cent / yuan), negative / 0 / decimal / oversized values, the currency.
- [ ] The order belongs to the openid; you cannot pay someone else's order; you cannot change `out_trade_no`.
- [ ] `prepay_id` is bound to appid/mchid/openid; the `requestPayment` parameters are signed correctly.
- [ ] Callback signature verification (`Wechatpay-Signature` + platform certificate / public key), the timestamp window, `Wechatpay-Serial`, decryption with the APIv3 key.
- [ ] The callback validates `mchid/appid/out_trade_no/amount.total/payer.openid`.
- [ ] `return_code=SUCCESS` is not accepted as the only basis; a client-side "payment successful" is not accepted.
- [ ] Refund: the permission, amount ≤ amount paid, cumulative ≤ amount paid, refund to the original route, callback signature verification, the state machine, concurrency.
- [ ] Shipping: the order ownership, the logistics tracking number, virtual shipping, `notifyConfirmReceive`.
- [ ] Reconciliation: the daily bill, abnormal orders, duplicate payments, dropped orders.

## Subscription / customer service message checks

- Whether `touser` can only be the current user.
- Whether `page` is on an allowlist.
- Whether the template data is escaped (to prevent phishing copy).
- Whether there is rate limiting / deduplication.
- Whether the customer service message `pagepath` is controllable (it can point to an external / phishing page).
- Whether the 48 hour window / session state is bypassed.
