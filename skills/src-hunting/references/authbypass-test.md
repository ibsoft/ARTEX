# authbypass-authentication-flaws

If it opens to a login page / SSO → for the form shell follow `dig-scope` §4.1.1: find the business surface; do not run the wordlist / captcha / unlimited password attempts from the start of this file.  
Session issuing, reset, rebinding, ticket exchange and 2FA are probed per this file + `dig-scope` §4.2.2, do not skip the whole thing because of §4.1.1. The table is the per-site minimum, not the only shots you are allowed to fire.  
A middleware's bare default endpoints are recognizable at a glance. A slider / a code that was sent / a password attempt that did not get you in → switch to the authentication chain, do not stop halfway. Whether to write it up is decided only by `vuln-report-format.md`.
The English wordlist / the 20 captcha methods / the reset matrix have been cut; search the short table pointers by title. Host poisoning reset is in `http-host-header-test.md`. Scan-to-login CSRF is in `csrf-test.md` §18.

# Authentication Bypass

### Not-logged-in password change endpoint

Recognise: the last step of a password change / first password set / reset can be reached without logging in. The body commonly has the old password or the verification code field (`old_pwd` / `sms_code` style) + the new password + the identity id. The official page says it needs an SMS / the old password, but the interface may still accept an empty string.

Attack: without logging in. Blank out or omit the old password / verification code, the new password passes the complexity check. Controls: a wrong verification code should be blocked; a non-existent identity id should come back empty. If firing the same password again reports "duplicates a historical password", it has really been written to the database, it is not an empty success. Change it back immediately if it passed; if it cannot be changed back, stop, do not switch to another person and do not log in.

Out: Success without logging in, someone else's password has been changed.

False positives: it only returns 0 and nothing was written; the real old password / the real SMS is required; Success but the login goes through another IdP set and the password did not carry over.

### IDaaS security question that is not yet taken

Recognise: IDaaS forgot password. Submitting the username anonymously already issues a JWT, and the `scope` is `_` (not reset). The security question id pool is enumerable, writing to an id already bound to that account gives a 409. The common IDaaS skin has the path `forget_password/v2/sq`, the same shape with another skin is still attacked.

Attack:

1. Without logging in, POST sq, body `{"username":"admin"}` (or the account confirmed by the existence endpoint first).
2. With the token, GET question, note down the already-bound ids.
3. POST `update_question` to write the answer to an **unoccupied** id (do not force-write an already-bound id).
4. `verifyquestions?type=RESET_PASSWORD` with the three questions you wrote yourself, swap `self.password.expired.reset`.
5. `set_password`: if it passes, change it back immediately; if it cannot be changed back, stop at the response, do not leave the administrator's password changed. The policy rejects it and the security question was not written → half a finding, do not enter it into the table as a break-through.

Out: the security question answers are written onto someone else's account (rebinding), or you really change someone else's password with that token.

False positives: the sq token goes straight into set_password and reports `scope is not expected`; you can only write an already-occupied question (409); verify rejects the wrong answers; the policy rejects it and the security question was not written. A miss on a single site does not remove this line from the short table.


### Not-logged-in training binding endpoint (the short table has a pointer)

Recognise: the training / academy H5 gateway puts the account binding and query RPCs under a not-logged-in client prefix (`/spapi/v2/client/` style). The body takes the C-side uid (`mtUserId`) + the merchant number (`bAccountId`), no Cookie needed.

Attack (without logging in):

1. POST bind: swap the uid for another person's, the merchant number for one you make up  
2. POST querybind: carry only the uid or only the merchant number  

Counts as: the other party's phone number comes out, or the binding succeeds and rebinds.

False positives: it only answers not-logged-in / parameter error; the uid always has no phone bound and cannot be written. A miss on a single site does not remove this line from the short table. Real key values and a certain phone number do not go into the database.

### Federated login that only takes uin (the short table has a pointer)

Recognise: the issuing endpoint of a cloud campaign / hackathon / partner portal has a body with only `provider` + the cloud account `uin` (or a similar uid), and does not validate the OAuth `code` / `ticket` / `id_token`. A public list or by-code can ask out other people's UIN.

Attack (without logging in):

1. Copy the `uin` from a public partner/user list or fire by-code first  
2. `POST` the issuing endpoint with only `provider` + the other party's `uin`  
3. Take the JWT and fire `me` / the user info  

Counts as: me is the **other party's** UIN, it can be used as that account. Only an empty guest account comes out → does not count.

False positives: a real OAuth code is required; an unregistered uin is rejected outright; the ticket is issued but me is still yourself. A miss on a single site does not remove this line from the short table. Real key values and a certain JWT do not go into the database.

### The event lab login does not validate the federated ticket (the short table has a pointer)

Recognise: the event page login takes the federated `openid`+`acctype`+`access_token`, and the server **does not validate that ticket with the federated provider**. The control gate: the same parameter set with `acctype=wx` or with `access_token` left empty fails to log in; `acctype=qq`/`qc`/`pt` with a fake token still issues a ticket. It is not the generic empty password / omit gun, nor the cloud campaign entry that only takes uin. The front end `fx_act_helper.js` / the Milo login helper is a common skin, fire it even without that name.

Attack (without logging in):

1. POST `/api/login` (the event prefix follows the page, do not recognize only one path), fill `access_token` with a fake value, `acctype` with qq (fire once more each for qc/pt), `openid` with an enumerable number  
2. Take the JWT and fire getRoles (per server region) / bindRole style role endpoints. Controls: without the header it should ask you to log in; wx / an empty ticket should fail  
3. An empty role list is not no hole, switch the server region, switch the neighbouring number; follow the binding endpoint until it can bind. If it passed and you can change it back, change it back  

Counts as: the ticket holds the other party's openid, their role name / `charac_no` appears in the role list, or you can bind.

False positives: it only issues an empty account and the role list is empty, the game role cannot be bound; a real federated ticket is required. Real key values and a certain JWT do not go into the database. A miss on a single site does not remove this line from the short table.

### The session ticket in an operations config deep link (the short table has a pointer)

Recognise: the home page / operations config JSON that can be hit without logging in carries, in the banner redirect URL (skipPath / jumpUrl / schema) query, a string usable as a session such as `token` / `apptoken` / `access_token`. The control gate: hitting me without that string should report the session expired.

Attack (without logging in):

1. Copy the whole redirect URL from the config, put the ticket from the query into the Token / Authorization header  
2. Fire me / user info / the wallet  
3. Control: the same endpoint without that string should be expired  

Counts as: me is someone else's phone number / role, the session can be used as that account.

False positives: the ticket is expired or a placeholder string and you cannot log in; the config only holds the operations copy and no ticket. Real key values do not go into the database. A miss on a single site does not remove this line from the short table.

### A 302 on signature verification failure echoes the computed signature (the short table has a pointer)

Recognise: the envelope of a payment / open gateway has `sign_data`/`sign` + the merchant number. With a fake signature **GET / DELETE / OPTIONS / HEAD can all 302**, and the Location or `msg` carries the legal signature the server just computed (a `calculateSign is:` style). Some gateways only return HTML/ILLEGAL_SIGN on GET and only leak with another METHOD; some gateways **302 and leak the signature on GET itself**, do not recognize only DELETE/OPTIONS.

Attack (without logging in):

1. Fire the signing / order endpoint with a fake signature, **on GET first look at the Location** for `calculateSign`  
2. If GET carries no signature, switch to DELETE/OPTIONS/HEAD, decode the Location URL and copy the signature  
3. Put it back into `sign_data` and fire the query / order endpoint. Controls: the fake signature still fails, the real signature gives another merchant's order  

Counts as: passing the signature check reveals **another merchant's** unpublished order / account body (amount, order-closing reason, card type).

False positives: every METHOD only reports a signature verification failure and there is no computed signature; copying it back is still rejected. Real key values do not go into the database. A miss on a single site does not remove this line from the short table.

### The identity provider proxy call echoes the token in the error (the short table has a pointer)

Recognise: a business endpoint calls the identity provider on behalf of the front end. Three common skins: ① the mini program code / jump code endpoint, where you can fill in `path`/`page`/`pagepath`, and on an illegal page the message **carries `access_token=` back verbatim**; ② the QQ/OAuth ticket-exchange endpoint concatenates `client_secret` into the upstream URL, changing `redirect_uri` to an external domain makes the downstream HTTP 5xx, and the error URL spits `client_secret=` to the front end; ③ the not-logged-in business endpoint `GET /api/business/access-token` (or a similar ticket-issuing path) returns 200 with the ticket directly, no need to wait for the error echo. Firing the local callback with a fake code often only returns the business error code and no key, **do not stop**. The list has a ticket-issuing endpoint, do not only fire the code-issuing endpoint.

Attack (without logging in):

1. If the list has a ticket-issuing endpoint, GET it first; 200 with `data` being `access_token` means you already copied it, no need to go through an illegal pagepath  
2. Without a ticket-issuing endpoint: fill the path with an external site or an obviously illegal page; on the ticket-exchange endpoint first use a fake code + a local-domain `redirect_uri` as the control  
3. On the ticket-exchange endpoint also change `redirect_uri` to an external domain and copy `access_token=` or `client_secret=` from the error URL/message  
4. Use the identity ticket against the `identity provider API/cgi-bin/account/getaccountbasicinfo`, then `/wxa/generatescheme`; use the QQ AppSecret to exchange an authorization code for that application's access_token / hit the site's own ticket exchange  

Counts as: you can ask out the official account subject/appid, or you issue the official formal jump code; or the complete AppSecret can be exchanged for that application's access_token.

False positives: the error only has an ErrCode and no token/secret; the fake-code local callback carries no key; the token does not work against the identity interfaces; the secret cannot be exchanged for a ticket. Real key values do not go into the database. A miss on a single site does not remove this line from the short table.

### The provisioning page RPC hands out signKey (the short table has a pointer)

Recognise: the payment UISDK / provisioning page. Without logging in, fire the config or thrift endpoint; the body only has the enumerable `appId`. A dead application gives `APP_NOT_FOUND` and no key, a live one returns the complete `signKey`/`signMethod`. It is not the documentation/webpack hardcoding (that shot is in the next section).

Attack (without logging in):

1. Swap the `appId`. The control is that a dead number gives no key  
2. Copy the live number's `signKey`, sign on the fly with the returned `signMethod` (commonly MD5, the parameters concatenated in dictionary order with `&key=`)  
3. Fire the payment query. Controls: a fake key gives `SIGN_ERROR`, the real key passes the signature check  
4. Do not stop at the query once the signature passes. Fire the settlement card change `change/card`: the branch number differential yields `changeId`, only the original value reporting "no change" counts as written. SUCCESS but `changeId=null` / an unchanged fee rate does not count. Change it back immediately if it passed  

Counts as: the complete AppSecret and the real key passes the production signature verification; or you find out another merchant's ID card / card / pending order; or you create a virtual store poiId; or you change another merchant's settlement card / bank (the `changeId` has a value).

False positives: it returns a placeholder key that cannot pass the signature verification; both live and dead give `APP_NOT_FOUND` and no key. Real key values do not go into the database. A miss on a single site does not remove this line from the short table.

### The debug documentation hardcodes the AppSecret (the short table has a pointer)

Recognise: the documentation / Demo / official package / integration HTML / historic npm package hardcodes the **complete** AppSecret (appId+appSecret, signKey, merchant pfx, SDK key), not a `your-secret` / `YOUR_ACCESS_KEY` placeholder. **The wiki redacts the key into asterisks, but the same official zip / Demo / HTML example still has it in clear text, do not stop.** Do not treat an old npm version as taken down. Common skins: the debug guide `config.js`, the GitHub `properties` the FAQ links to, PNG screenshots of the documentation steps, `prod/config.properties` in the SDK zip / the Demo Java `baseInfo`, `MSDKConfig.json` in the integration HTML, `index.js` in a public npm package. There is a ticket-exchange endpoint or a production endpoint that signs on the fly per the documentation. The algorithm is in the attack steps below, do not pin one particular product.

Attack (without logging in):

1. Copy the appId/accessKey, the appSecret/secretKey from the documentation, the GitHub the FAQ links to, **or a screenshot of the documentation steps** (real values only go into the report, not into this library). OCR / read the image, do not stop at config.js  
1b. Enterprise IM / open address book: after the ticket exchange, `user/get` or `user/list` returning an empty mobile is **not the end**, fire `linkedcorp/user/get` (body `userid`). The control is that the address book endpoint has no phone while the federated enterprise endpoint gives the 11-digit phone number before the chain counts  
2. Ticket-exchange endpoint: fill the code with a fake string. Controls: changing the secret to an equal-length fake value should give "invalid business parameter"; the real secret gives "authorization code expired / invalid code". When this site has no `/proxy` and the ticket-exchange endpoint is not on the same business domain, POST `grant_type=client_credentials` straight to the standalone oauth `/oauth/v2/token` of the same product (control: a fake key gives `invalid_client`)  
3. Distribution / open query endpoint: sign per the documentation HMAC (the key concatenated in lower-case dictionary order, include the joint-debug parameters like `test=test` when present). Controls: a fake secret fails the signature, the real key gives the supply list under that application  
4. The official CLI endpoint that changes the debug / release package (`package/changeDebugVersion`, `changeVersion` style). Controls: a fake key gives "key error", the real key passing the authorization turns into "the game package resources do not exist", which also means the key is alive, do not stop at not having uploaded a real package. **Do not only fire upload / the version change endpoint on the package endpoint**, also fire the WASM sub-packages `packageBind` / `build` / `queryBuildResult`; a fake key gives a key error, the real key can bind under that application's name, which counts as written  
5. The gateway has a server IP allowlist: try `X-Forwarded-For: 127.0.0.1`. Without the header there should be no rights, with it the real key gives the supply  
6. Do not stop at the list once the supply query passes the signature check: fire the pre-order validation (check) to get the real selling price / settlement price and then book. Controls: a fake key fails the signature. Cancel the order number immediately after it comes out; if it cannot be changed back, stop at the response, batch real ordering is forbidden  
7. The public GitHub/SDK demo RSA+3DES: while the production XML pay-gate still accepts it, sign on the fly with `POST /service/query` and decrypt the returned ciphertext. Controls: a fake key fails the signature verification. When a neighbouring number shares the same demo RSA and it returns a business error (the order number is wrong) rather than a signature failure, the key is still alive. Real ordering / refunding is forbidden  
8. The open documentation object storage over-long pre-signed SDK zip: unpack `prod/config.properties` (and the national-crypto config) + the pfx, open the certificate with the config password, copy the merchant number/signKey and fire a **production order query**. Controls: a fake key gives SIGN_ERROR. Query only, real transfers are forbidden  
9. Game MSDK: when the wiki has encode=2, `sig=md5(msdkKey+timestamp)` (not bound to path/body, no time window) signs the production/test `/auth/*` on the fly. Controls: a fake signature gives `sig error`; the real signature passing the gate and turning into a downstream identity provider `access_token expired` / a Hand Q `0x711` style business error also means the key is alive, do not call it no hole. V3 `/auth/guest_register`: the cleartext uuid `reqid` gives `decrypt faild`, use the **first 16 ASCII characters** of the msdkKey for the QQ TEA (16 rounds big-endian `oi_symmetry_encrypt2`) and then hex it; once you have the guestid, fire `/auth/guest_check_token`. Stop if there is no valid social token for a player, do not grind logins to get an account  
10. The official integration HTML example `MSDKConfig.json` with the cleartext `MSDK_SDK_KEY`: with `source=0`, `sig=md5(path+"?"+the query except sig in dictionary order+body+key)`; the decrypt uses `md5(ts+ciphertext+key)` (only once the documentation example ts/ciphertext/signature match, then take it to production). Controls: a fake signature gives `invalid sig`; after the real signature passes the gate, fire the guest login, if `channel_info` only holds a self-made uuid it still issues an openid/token/jwt that counts as a user ticket. Do not grind the channel code to get into someone else's account  
11. The historic npm package hardcodes `developerId`+`signKey`: the partner centre gateway gives "signature error" for a fake signature on a live number and "developer data abnormal" for a dead one, and the live numbers are enumerable. The real signature is `sign=SHA1(signKey+the key/value pairs sorted by key)`. The privacy number bulk pull endpoint gives `OP_SUCCESS` even without the store's `appAuthToken`; the ticket-exchange endpoint with the real signature passing the gate and turning into "the onboarding status is incorrect" also means the key is alive. An empty array is not a false positive (there is no degraded order right now). **Do not stop**: the same set in a newer npm version hardcodes `appAuthToken`, do not drop it as joint debugging; with the token sign on the fly and fire `queryPoiInfo`, swapping the `ePoiId` gives another merchant's store name + 11-digit phone number. Real ordering / grinding the authorization code is forbidden  
12. The recharge / enterprise payment Demo HTML (`enterprise_client` style) has the AppId+AppKey hardcoded in an input field: do not treat it as a joint-debug placeholder. Copy them out without logging in, the HMAC-SHA1 source string is `GET&urlencode(path)&urlencode(the kv sorted by key)`, the key is `AppKey+'&'`, and Base64 gives the sig. Controls: a fake signature gives `sig error`. The real signature against the production `/v1/r/{appid}/open_order` gives a `token_id`. Only place unpaid orders, do not go through the cashier to pay / refund. Real values only go into the report  
13. The login page JS writes the DingTalk ISV `suiteKey`+`suiteSecret` as `clientId`/`clientSecret` (the value starts with `suited`): do not treat it as an OAuth placeholder. Without logging in, POST `https://oapi.dingtalk.com/service/get_suite_token`, fill `suite_ticket` with a fake value. Controls: a fake secret gives "illegal suite key or secret". The real key gives a `suite_access_token`. Real values only go into the report  
14. The console webpack/Vuex default map key is not a placeholder. After the fake-key control, do not only fire the reverse geocode: fire the place cloud / layer `table/list`, and when there is a table also fire `data/list`. Only the reverse geocode working while the table is empty → false positive. Real values only go into the report  
15. The official documentation / integration HTML example curl hardcodes the Gamekey: do not treat it as a placeholder. Copy the AppID+Gamekey without logging in, `sign=md5(mod,func,appid,time,postdata,key)` signs the production queueing gateway `getZoneListCount` on the fly. Controls: a fake key gives `req sign error`. The real signature gives `ret=0` with the servers online. Only query the queue / online status, do not insert people into the queue and do not take people out of the queue. Real values only go into the report  

Counts as: the key is alive, it can be exchanged for that application's user ticket, or a business query gives the supply list under that application, or you bind a WASM sub-package version to that application, or the booking yields an order number for that application, or you unpack **another merchant's** unpublished payment order card holder; or the fake signature fails the verification and the real signature passes the production gate and turns into a downstream identity provider business error (proving production still accepts this complete key); or the production `open_order` gives an unpaid `token_id`; or the DingTalk `get_suite_token` gives a `suite_access_token`; or the production queueing `getZoneListCount` gives `ret=0` with the servers online.

False positives: the documentation is a placeholder; the real and fake keys give the same error; the key is expired and does not work; the joint-debug key only reaches the test environment and production refuses it; the wiki redacts it and you assume the zip/Demo is redacted too. Real key values do not go into the database. A miss on a single site does not remove this line from the short table.

### The portal CMS hardcodes the site key (the short table has a pointer)

Recognise: the front end of a portal / open platform (not the debug documentation zip) hardcodes the portal CMS's `accessKey`+`secretKey`. There is `GET /api/v1/cms/login` returning a JWT, the header name is commonly `cms-token`. The home page may only be the CMS welcome page, the key is in another portal JS.

Attack (without logging in):

1. Copy the AK/SK and fire login (real values only go into the report)
2. With the ticket, fire `channel/list`, `content/list|detail|search`, `attachment/list`
3. Do not stop at the official site's carousel channel. Follow the developer / test / backend channels, GET `attachments.url`

Counts as: the body of an internal test report / a draft from a channel not publicly displayed (the fields of an xlsx sheet count too).

False positives: only the public operations Banner / the client download URL. Real key values do not go into the database. A miss on a single site does not remove this line from the short table.

### The issuing nonce is a private key (the short table has a pointer)

Recognise: the enterprise IM / business **unlogin** issuing endpoint (`queryAppSignature` / `queryCorpSignature` style). The other business endpoints ask you to log in, this one needs no Cookie. The response's `nonceStr`/`nonce` starts with `MIIE` or `-----BEGIN` and can be loaded as a PKCS8 private key. Often there is also a not-logged-in channel / live-code endpoint in front that leaks the `corpId`.

Attack (without logging in):

1. If the not-logged-in channel / live code leaks the `corpId`, copy it  
2. POST the issuing endpoint with url + corpId  
3. Load the `nonceStr` as a private key (Python `load_der_private_key` / openssl). Controls: a fake corpId should give a business error, there should be no PEM  

Counts as: it can be loaded as an RSA private key.

False positives: the nonce is only a short random string; a fake corpId keeps giving a business error. Real key values do not go into the database. A miss on a single site does not remove this line from the short table.

### Not-logged-in IM / trial ticket issuing (the short table has a pointer)

Recognise: the not-logged-in `im/getConfig` hands out a TIM `userSig` with `identifier=null`; or the cloud product trial centre / apaas issuing endpoint issues a ticket against the **existing userId** in the request (the control being that a guest `none_auth` opens a new account); or another business endpoint of the same backend asks you to log in, while the issuing endpoint only wants a custom trace header + the client-supplied userId before it issues an IM/RTC userSig; or the self-built IM gateway issuing endpoint only takes the appkey, the ticket has no userId and the uId in the integration request body is the identity; or the v2 inner issuing written in JS is IP-allowlisted; or the official audio/video / IM Web Demo front end hardcodes the issuing endpoint and a fixed pwd, the identifier follows the request, and an empty password still issues a ticket for an existing user.

Attack (without logging in): use that sig to log into the `IM integration domain`: `openim/login`, `getmsg`, `friend_get`, `get_joined_group_list`, the group profile / messages. On the trial page also fire login_token and look at `data.phone`. The control gate: the other business endpoints should ask you to log in; the issuing endpoint only adds the trace header, swap the userId for interviewer_/candidate_ style; take the authorization/signature and fire the group history / room entry. After the anonymous appkey issues a ticket, access/get with the uId swapped for interviewer_/admin and look at the userID in the response. A v2 `by_app_name` answering "IP not allowed" is **not the end**, switch to the v3 same path, it only needs the `appName`. Official Demo: copy the UserSigService URL and the pwd from the JS, fill the identifier with an existing user number; fire once more with an empty pwd string. Take the userSig and fire friend_get, the control being an empty guest account.

Counts as: you pull **another person's** conversations / group members / friends, or a cleartext phone number.

False positives: you can only log in as the guest `null`, empty conversations, only the empty group you created yourself; another person's UserID gives 70013; `none_auth` only opens a new empty account; the demo account has no phone bound and does not count. A miss on a single site does not remove this line from the short table.

### A hardcoded product number issues a shared JWT (the short table has a pointer)

Recognise: an AIGC / mini tool H5 or landing page hardcodes the product number / `qbid` in the script. The issuing endpoint (`account/qb` style) hands out a **shared product number** JWT without logging in, and the name in the ticket is the product name and not a guest. The JS usually only has create / GET by id, no list.

Attack (without logging in):

1. Copy the product number hardcoded on the page and fire the issuing endpoint  
2. With the ticket, POST the same-origin `.../task/list` (or a workflow/history style list the JS does not mention). Controls: without the ticket it should be not-logged-in; an empty body list still gives a total  
3. Follow `userImages` / the original-image CDN, confirm it really downloads a face / ID photo  

Counts as: the list total is huge and it carries **another person's** original image / ID photo.

False positives: the ticket can only create empty tasks; the list total=0 or only holds what you just uploaded. Real key values and a certain JWT do not go into the database. A miss on a single site does not remove this line from the short table.

### The official customer-service chain issues for an external site (the short table has a pointer)

Recognise: the corporate customer-service H5 issuing chain; it inlines `getXcxLink`/`get_wx_open_link`. It is not a generic jump page.

Attack (without logging in): POST `queryStr=caUrl=external-site&urlType=2`. Open the returned `customer service landing chain`.

Counts as: the landing page's formal name is the official customer-service account, and the query that `base64Decode` gives is the URL you filled in.

False positives: it only issues the local `/ca/`; the landing page carries no query; login is required. A miss on a single site does not remove this line from the short table.

### A demo account collects cloud keys (the short table has a pointer)

Recognise: a cloud vendor's product Demo / trial page / console proxy / vendor backend; collecting STS, a federated identity or creating a task only needs the business id or an empty body, no Cookie. An STS-collecting endpoint that reports a missing field is a field validation and not a login gate, there may not be a demo account. It is not the object storage STS wildcard coverage (that shot is in `file-upload-test.md`).

Attack (without logging in): with a demo account, copy the customer number and fire the key collection / task creation / federated identity. Without a demo account also fire the key-collecting endpoint: a missing field reporting field validation is not a login gate. An empty body reporting a missing `AppId`/`Uin` is not no endpoint either, carrying a parsable numeric Uin may already issue a federated STS; bucket+file_name is still fired. The key-collecting endpoint may be on a separate demo CDN at `/openapi/` (the page JS follows it there). After the sharing domain's front end passes HMAC at the gateway, the other endpoints still say "the token is invalid / Token validation failed", so a `/share/token/info` style STS-collecting endpoint is still fired without the sharing page token. Probe for a live bucket with PUT/NoSuchBucket. Take the key to GetCallerIdentity against the main account; when there are startup / search style Actions sign again (if the quota is not enough do not stop, see whether you can ask out the account or produce a bill). After Epaas passes the HMAC `SC-SIGN` the list still says UserNotLogin, so look specifically for GetUploadURL/FileName that does not verify the token (passing the signature ≠ getting data).

Counts as: the temporary key can ask out the AccountId / role name; the list under the same identity shows the task you just created; or the search output gives the bill / instance / another principal's business fields; or a live bucket PUT gives 200.

False positives: the key gets Unauthorized on every business API; the key-collecting endpoint asks you to log in / gives 401; create gives 200 but the list has nothing. Having no demo account / customer number is not a false positive. A miss on a single site does not remove this line from the short table. Real key values do not go into the database.

### Not-logged-in issuing of a partner login chain (the short table has a pointer)

Recognise: an e-contract / vendor portal opens to a login page whose form only takes an enumerable numeric partner id (partnerId / supplierId style), no password. The not-logged-in `getUrl` (or a similar login-chain issuing endpoint) directly returns `partnerId`+`generate`+`code`. Next to it there is a `setCookies` / ticket-exchange endpoint that takes those three and hands out a session.

Attack (without logging in):

1. Copy the issuing endpoint from the login page JS, use the number hinted on the page or a neighbouring number as the partner id  
2. POST the three items from the response to setCookies / the ticket-exchange endpoint, copy the Set-Cookie  
3. With the session, fire the contract list / the payment onboarding / the identity endpoint. Controls: without a Cookie it should be not-logged-in; a non-existent partner id should come back empty  

Counts as: the identity endpoint logs you in, or you can read unpublished contracts as that account.

False positives: the issuing endpoint requires a login; the code must be opened from the email; setCookies does not hand out a session; only the public investment page comes out. A miss on a single site does not remove this line from the short table. Real key values and a certain Cookie do not go into the database.

### Not-logged-in partner direct-connection config query (the short table has a pointer)

Recognise: the operations console / supply chain front end hangs the vendor direct-connection config query off as not-logged-in. The body only has the enumerable numeric partner id (partnerId style), no Cookie needed. The response `partnerInfos` (or similar) carries clientId+clientSecret.

Attack (without logging in):

1. Copy the query endpoint from the operations console JS (getV2 / tech/partner style)
2. Use a neighbouring number as the partnerId. Control: an unconfigured id should come back empty / unconfigured, it is not a login gate
3. Work out that it is a complete clientSecret, not an empty success code

Counts as: the response holds a complete clientId+clientSecret that can be used as this direct-connection key.

False positives: the interface is already offline; the clientSecret is empty or a placeholder; login is required; only the company name comes out with no key. A miss on a single site does not remove this line from the short table. Real key values do not go into the database.

### Not-logged-in issuing of a redirect to an external domain (the short table has a pointer)

Recognise: not-logged-in issuing of an SSO / a redirect back; the callback only checks whether the official host appears in the string, or does not check at all and any external domain can be signed for.

Attack (without logging in): fill the callback/redirect with an external domain: try both with the official host included (query / subdomain / userinfo) and **without** it. If the response holds a ticket / signature, hand it to your own SSO. On the pass page check whether it does `location.replace(the redirect+"?"+the token name+"="+session)`. Controls: a string without the official text should be blanked or blocked. If a ticket only comes out with a real-device login and the front end does not splice the token into the redirect → half a finding, stop at the signed order, it does not count as a break-through.

Counts as: the SSO succeeds and the redirect is still an external domain; or after the pass page the token appears in an external domain's query.

False positives: the callback is blanked; the SSO lacks the callback parameter. A miss on a single site does not remove this line from the short table.

### Move a missing parameter into the header to exchange the ticket (the short table has a pointer)

Recognise: a not-logged-in business endpoint's JSON reports "missing xxx"; even when the query/body carries it it still reports it missing. Or a Spring 400 HTML/`message` says something like `Required String parameter 'os' is not present`, where what is named is the **Cookie name** and not a query parameter.

Attack: put that field into the **HTTP header** and then fire the SSO / ticket exchange / login. If the header does not take it, do not stop, switch to the Cookie (a device `uuid`/`os`/`platform` style one you make up). The not-logged-in write endpoints (binding a store / changing a status) get the same treatment, do not only fire the ticket exchange. Controls: putting it only in the query should still report it missing.

Counts as: someone else's login ticket / name comes out; or someone else's store / object is written to.

False positives: the query has that field and it still reports it missing (neither the header nor the Cookie took it) does not count as a pass; only your own ticket comes out. A miss on a single site does not remove this line from the short table.

### The password login endpoint behind an SSO shell (the short table has a pointer)

Recognise: when a person opens the admin backend it only jumps to SSO / unified authentication, the page has no username/password field; the backend still exposes the password login API. Do not treat the SSO shell as the whole thing having no login endpoint. The common backend skeleton `/admin-api/system/auth/login` is a common skin, fire it even without that name.

Attack (without logging in):

1. POST `/admin-api/system/auth/login`, body `{"username":"admin","password":"123456"}` (do not grind the SSO captcha)
2. Put the `data.accessToken` into `Authorization: Bearer` and fire `/admin-api/system/tenant/page` or `/system/user/page`
3. Controls: a wrong password should fail; the default endpoint gives a platform ticket such as `userId=1`

Counts as: you are in as the platform administrator, and the tenant / user list gives another person's phone number / name.

False positives: the login endpoint 404s or the default endpoint has been changed; the ticket only gets you into an empty tenant with no contact. Real key values and a certain Token do not go into the database. A miss on a single site does not remove this line from the short table.

### The refresh ticket with an empty body issues an administrator ticket (the short table has a pointer)

Recognise: the JSON gateway has a refresh ticket endpoint (`/api/auth/refresh` style). Without logging in, an empty body `{}` already issues a ticket, and the identity in the ticket is `admin` (not a guest). The admin backend and the front end go through the same set of cloud development / gateway endpoints.

Attack (without logging in): POST the refresh endpoint; put the `data.token` into `Authorization: Bearer` and fire `/api/admin/me/permissions` and the application / user list. Controls: without that ticket it should be not-logged-in.

Counts as: me is the super administrator (permission `*`), or the list shows **another person's** phone number / name.

False positives: only a guest / expired ticket comes out; refresh requires the old refresh token; me is still yourself. Real key values do not go into the database. A miss on a single site does not remove this line from the short table.

### An empty openId gets into an existing account (the short table has a pointer)

Recognise: the mini program / H5 GET login endpoint takes an `openId` (`loginByOpenId` style). A missing parameter reports a missing field, a fake openId fails to log in, but the empty string still returns 200 with the **existing merchant number** and the phone number, not an empty guest account.

Attack (without logging in):

1. Fire once with the parameter missing to confirm this is the login endpoint  
2. Fire once with a fake value, it should fail  
3. Fire `openId=` with the empty string; if the GET query does not take it, try POST JSON `{"openId":""}`  
4. Control: the store name / login phone number from the empty string is a different set from the fake value that fails and the missing parameter that reports the field  

Counts as: you get into an existing merchant account and get the phone number (it can be used as that account).

False positives: the empty string only gives an empty guest account. Real key values and a certain Cookie do not go into the database. A miss on a single site does not remove this line from the short table.


## The PHP backend Proxy layer has no authorization (the short table has a pointer)

Recognise: a self-built PHP admin backend (`action.php?c=X&a=Y` routing): the admin pages open anonymously without a login jump; the data goes through `XxxProxy&a=get*List`; the framework has no global session middleware, the Proxy layer runs naked.

Attack (without logging in):
1. Open the admin pages directly, `?c=User`, `?c=Score`, `?c=Role` style; being able to render the table shell means the page layer is naked.
2. Extract `XxxProxy&a=get*List` from the page's inline JS (GET, `pageNumber/pageSize`, enlarge pageSize and page through) → the whole table of PII.
3. Fire the write endpoints (add/update/delete) with a **non-existent object id** as the control: a business validation message ("the school id cannot be empty" style) means the write endpoint has no authorization; a login jump / "please log in" means the write endpoint has a gate. **Do not touch real data**; use a self-created test object and follow "first add → delete the one you added".

Counts as: the whole table of names + phone numbers (or scores / roles) comes straight out; the write endpoint answers with a business error and not a login error.
False positives: the list / write endpoint answers with a login jump; the page opens but the Proxy endpoint needs a session; only public operations data.

## Empty credentials issue a super-admin session directly (the short table has a pointer)

Recognise: the Java backend login interface does not validate the credential details: an empty body / any loginName+password → `stateCode` 602 "login succeeded" + the **complete user object (including the password hash)** + Set-Cookie; the same interface also has a `vlogin` session validation endpoint.

Attack:
1. POST the login endpoint (the parameter names follow the front end login js, commonly `loginName/password`), fire once each with an empty password / a fake password as a control —— both giving 602 means the credentials are not validated at all.
2. Take the Cookie from the response and fire `vlogin`: 602 = a real session (the front end jumps to main on 602).
3. Following the front end controller, extract `*/list` (**GET**; 405 means you already passed the authorization and only used the wrong method) to read the account table / the employee address book / the SMS log / the audit log; your own login appearing in the audit proves the session.
4. A write endpoint (save/resetPwd/delete) reachable under that session already means write access is possible, **do not really change** the live data.

Counts as: vlogin 602 + at least one list giving data (account hash / phone and email / SMS log, any one) + the audit comparison.
False positives: vlogin answers not-logged-in; the list answers with the login code; only the user object comes back but the session is not accepted by vlogin (do not write up a half chain).

## The interceptor allowlist misses a front-end business write endpoint (the short table has a pointer)

**Shape**: a Spring monolith with the front end and the back end on the same context, with a global 302→login-page interceptor, but it is **allowlist based** (it lets through the endpoints the front-end pages use). The front-end allowlist is mixed with real business write endpoints: claim submissions, refunds, temporary uploads, payment queries. All the view endpoints 302, which makes you think the whole site has a gate.

**Method**:
1. Extract the full endpoint set from the front end config/urlSet JS (watch out for forms like `httpName+"xxx/yyy"` without a leading slash).
2. Probe every endpoint with GET+POST empty parameters, classify by the response: `302`=the interceptor covers it; `405`=the method does not match but you **already passed the interceptor** (thrown during the mapping phase, it does not prove a gate); `500` with a stack trace=you reach the business layer anonymously (the stack trace is proof of execution and it hands you the class name / package name / line number for free).
3. For the POST endpoints giving 500, build the full parameter set from the form fields in the front end JS (a sensitive field may be AES on the front end, the key/IV is right there in a hidden field on the page, statically hardcoded).
4. After a create endpoint succeeds, replaying with the returned order number is a write endpoint; the duplicate-check rejection error on a second submission with the same unique key is itself evidence of the "can occupy and block a real user" impact.
5. Record the counterexamples: some write endpoints validate a real foreign key deep down (personId must really exist), an empty parameter NPE fed fake values still gives 500 → stop, record "a real foreign key is required" honestly.

**Passing the bar**: an anonymous write into the database gives a business order number, and replaying with that order number can modify a data structure another person can see.
**Not passing**: the write endpoint answers with the login code / the SMS code; 411 even with all the parameters; read only, no write.

## The captcha cleartext read-back chain (the short table has a pointer)

**Shape**: in an SMS captcha system there is a "query the captcha status" interface whose response carries the yzm in clear text next to the expire; or the code-sending interface returns the captcode directly. Combined with a code-sending endpoint that has no graphical captcha, the whole captcha gate is void.

**Method**:
1. Send only the phone to the code-sending endpoint to test-send (your own number), see whether there is a graphical captcha / rate limit in front.
2. Fire the queryYzm style endpoint: before sending, expire=-2; after sending, expire>0 and yzm=clear text → hit.
3. Use the code to fire every *ByPhone gate endpoint (queryByPhone/newQueryByPhone/scorebyphone/certuser…), the parameter names come from the Spring missing-parameter error (Required String parameter 'bmrsjhyzm'), the body shape is judged from the front end axios wrapper (a json header means JSON, otherwise qs form).
4. Take the returned entity id and fire the *ById endpoint (often with no code and no authorization) to close the loop with evidence.
5. The negative control is mandatory: a wrong code / no code must be rejected —— that proves the validation exists and the defect is in the cleartext read-back, which is what makes the report's characterisation solid.

**Passing the bar**: reading back the cleartext code + pulling your own complete registration entity (ID card number / phone in clear text) or the score with the code.
**Not passing**: the query endpoint only returns expire; every endpoint with the code rejects it; ByPhone needs a login state.
