> Whether to write it up is decided only by `~/.grok/rules/vuln-report-format.md`. The minimum probes when entering a site with a session are in `dig-scope` §4.2.3 (the object graph, swapping the id, sentinel values); with a single account use the other people's ids from the list / the response, do not grind registrations to get a second account. By default prove the cross-user / cross-tenant with a read / list difference first. Write unauthorized access still has to be tested, but **not** by modifying / deleting other people's existing data. The order is in "How to test write unauthorized access" below. Batch modify/delete is forbidden, real asset loss is forbidden.
> Search the short table pointers by title. The English BOLA encyclopedia has been cut; how to test write unauthorized access is still in the upper half.

## I. Original Knowledge Base

# Unauthorized Access Vulnerability (IDOR / Privilege Bypass) Test Manual

> **Minimal harm:** by default a read / list difference. Write unauthorized access has to be tested, following "first add your own → then delete the one you added". Do not read "read only" as "write IDOR is not tested and not reported".

### How to test write unauthorized access (add first, then clean up)

If the read difference is enough to close the loop, do not write. When the read is not enough and you have to prove "you can modify other people's stuff":

1. **Test the create first.** Use your own account (or no login) to call the create endpoint and see whether it can be attached to another person's name / another shop / another tenant. Success = write unauthorized access is proven.  
2. **Then delete the row you just added.** Clean it up with the same interface or the matching delete endpoint, do not leave dirty data behind.  
3. **Do not** modify other people's existing orders, change other people's password/role, or delete other people's original addresses / coupons / products. Those cannot be cleaned up and they are not the minimal disproof either.  
4. When there is no create endpoint on the site and only modify/delete of existing objects: change a test field **you can change back**, fire once and stop. Password change / role change / rebinding follow `dig-scope` §4.2.2 and `authbypass-test.md` and are **allowed to be probed** (remove the old value and see whether it passes); if it passes, change it back immediately; if it cannot be changed back, stop at the response, do not leave someone else's password, role or email behind.  
5. To prove asset loss: only touch a test amount / status **you can change back**, change it back immediately after firing once. Do not really transfer production funds away, do not clear other people's stock, do not change other people's existing orders into an unrecoverable state. **This does not mean** payment / write IDOR is not tested. Batch is forbidden, trying to delete production master data is forbidden. This section is the minimal harm rule, it is **not** "write IDOR / takeover / adding a field is not tested".

## Distinguishing the concepts

- **Horizontal unauthorized access**: the same privilege level, accessing another person's resource (A accessing B's order)
- **Vertical unauthorized access**: a low-privilege account calling a high-privilege interface (an ordinary user calling the admin API)
- **Unauthenticated access**: accessing an interface that requires authentication without logging in

---

## Test flow

### Step 1: Find the user identifier parameters

Look for the user/resource identifiers in the following places:

```
URL path:     /api/user/12345/info
URL param:    ?userId=12345&orderId=ABC
Request body: {"uid": 12345, "target_id": "user_abc"}
In response:  {"id": 12345, "created_by": 67890}  ← collect these IDs
```

**High-value interface characteristics**:
- Paths containing `user`, `account`, `profile`, `order`, `bill`, `message`
- The response contains another person's phone number, email, real name, ID card number
- Modify-class interfaces: `update`, `edit`, `delete`, `change`

### Step 2: Object ids (two accounts are better, without one you do not grind registrations)

```
With a control account: account A logs in to get a token, use account B's resource IDs as the control.
Single account / no account: use the list, the response, the neighbouring id, `0`/`-1`/empty as another person's id (`dig-scope` §4.2.3). It is forbidden to grind registrations just to get a second account.
```

### Step 3: Substitute the identifier test

```python
# Horizontal unauthorized access test example
# Use A's token to access B's resource

import requests

token_a = "Bearer eyJ..."
victim_user_id = "B's user ID"

# Original request (accessing yourself)
r1 = requests.get(
    "https://target.com/api/user/info",
    params={"userId": "A's ID"},
    headers={"Authorization": token_a}
)

# Unauthorized request (accessing B)
r2 = requests.get(
    "https://target.com/api/user/info",
    params={"userId": victim_user_id},
    headers={"Authorization": token_a}
)

# Compare the responses
print("self:", r1.json())
print("other:", r2.json())
# If r2 successfully returns B's data → horizontal unauthorized access
```

### Step 4: Vertical unauthorized access test

```bash
# Call the admin interface with an ordinary user's token
# First capture the traffic under the admin account to find the admin interface
ADMIN_ENDPOINT="https://target.com/api/admin/users/list"
USER_TOKEN="an ordinary user's token"

curl -X GET "$ADMIN_ENDPOINT" \
  -H "Authorization: Bearer $USER_TOKEN" \
  -H "Content-Type: application/json"

# 200 success → vertical unauthorized access
# 403 Forbidden → there is authorization control
```

### Step 5: Unauthenticated access test

```bash
# Drop the Authorization header and request directly
curl -X GET "https://target.com/api/user/info?userId=12345"

# Or replace it with an invalid token
curl -X GET "https://target.com/api/user/info?userId=12345" \
  -H "Authorization: Bearer invalid_token_123"
```

---

## Common bypass techniques

### ID guessing
```
Numeric ID: try ±1, ±10, 0, -1, 999999
Tenant/application field on the list: if swapping in another person's real ID is blocked, also try 0 / -1 / empty / not passing it (see "Sentinel tenant" below)
UUID: you may get other users' UUIDs from the response or from the JS
Phone number: some interfaces use the phone number directly as the identifier
```

### Parameter pollution
```
# Submit the same-named parameter multiple times
POST /api/user/info?userId=A_ID&userId=B_ID
POST body: userId=A_ID   + URL: ?userId=B_ID
```

### Path traversal
```
/api/user/A_ID/orders  →  /api/user/B_ID/orders
/api/order/123         →  /api/order/124, 125...
```

### Encoding bypass
```
userId=12345         → userId=0x3039 (hexadecimal)
userId=12345         → userId=%31%32%33%34%35 (URL-encoded)
```

---

## PoC evidence collection

```
You must save:
1. The full request content (including the token and the headers)
2. The full response content (including the victim's data)
3. A comparison screenshot (A's normal response vs the unauthorized access response)
4. Proof of the mapping between the victim account ID and the data
```

---

### Encrypted ID (the short table has a pointer)

Recognise: the request id for modifying/querying an address, an order or the profile data is a long encrypted string; the plain small number is visible in the response or the list; the JS has `RSAUtils` / `JSEncrypt` / `security.js`, or hardcodes `modulus` + `exponent`.

Attack: the ciphertext is not a wall. The public key can be used by anyone.

1. First fire your own one, and use the plain id in the response as the control  
2. Use the same front-end encryption to encrypt the neighbouring numbers yourself (plain ±1, then further out in both directions)  
3. Swap only that encrypted id, the session stays the same  

Counts as: after the swap it returns **another person's** name / phone / address. Only proving that your own ciphertext decrypts back to your own plain number → does not count.

False positives: the server filters by session, so even with the correct encryption it only returns your own; that key is for signature verification, random encryption is rejected outright. A miss on a single site does not remove this line from the short table. The real key value and a certain site's `security.js` link do not go into the database, copy them from the current site's JS on the spot.

### Sentinel tenant (the short table has a pointer)

Recognise: the ticket / qualification / session list carries `appId`, `tenantId`, `orgId`; the response has an attachment URL (`sign` + `file_name` + one more tenant field).

Attack (swapping in another person's real ID is an existing horizontal unauthorized access, this is one extra shot):

1. Try `0`, `-1`, the empty string and not passing it on the tenant field —— the back end often treats the sentinel values as "do not filter"  
2. Only a blow-up of `total` / the row count relative to this tenant's baseline counts as breaking through; enlarging `pageSize` and paging through `page` just pulls the whole volume out, **that is not a hole**  
3. The type field (`serviceType` style) also gets `0` / `-1` tried, it may switch you to another set of business orders  
4. The signed download in the list: opening it as-is often gives 403; **leave `sign` / `file_name` alone and only change the tenant in the URL to your own** (the signature does not cover that field). The body is in the pre-signed section of `file-upload-test.md`  

Counts as: another tenant's ticket body / customer-service conversation appears in the list, or the attachment really downloads the other party's licence. The core is a cross-tenant business read.

False positives: `0` still only returns your own; the download with another tenant gives 403; there is only a file channel and no business list. The sentinel values did not work → do not remove this line, keep trying the list filtering on the next site.

### Artifact repository catalog does not filter the tenant (the short table has a pointer)

Recognise: there are containers / cloud functions / mini program cloud; you can `docker login` or you see a Registry / Harbor / `/v2/`.

Attack: this is a list unauthorized access, not an unauthorized file download.

1. Log into the artifact repository **with your own account**  
2. `GET /v2/_catalog` (Harbor also has a project-list style interface, same shot)  
3. If the repository name in the response matches **another tenant** → then `/v2/<repo>/tags/list` and `docker pull` one of them  

Counts as: the catalog holds another tenant's private repository and the image can actually be pulled (the layers hold the other party's application/config). Only proving that you can log in yourself and can only pull the official public image → does not count.

False positives: the catalog only returns your own; the names are listed but the pull gives 403; it was a public repository to begin with. A miss on a single site does not remove this line from the short table.

This is not the same as an anonymous fileId download, nor as an OSS bucket with the policy wide open: this entry is **the catalog handing out the whole site's private repositories after login**.

### Login-prefix twins (the short table has a pointer)

Recognise: the business H5 puts the login RPC under `/fapi/d/` (or a similar prefix that requires login); the same gateway also has `/fapi/n/` (or n / unlogin / guest) as the not-logged-in prefix. Firing only the d endpoint found in the JS makes the whole thing look like it asks you to log in.

Attack (without logging in):

1. The control is that the d endpoint should ask you to log in / demand a ticket  
2. Change the `d` in the path to `n`, fire the same RPC with the same object id again  
3. Swap in a neighbouring id; open the ID photo URL from the response as well  

Counts as: without logging in it returns another person's ID card / ID photo / phone number.

False positives: n still asks you to log in; n only has public configuration; only the supplement you just submitted yourself. A miss on a single site does not remove this line from the short table.

### Numeric RPC neighbouring cmd (the short table has a pointer)

Recognise: the business page JS calls a numeric RPC gateway (`/data/{number}/forward` style). The page often hardcodes only one cmd (invoice / advertisement style). The neighbouring number may be another set of internal list/write endpoints, do not stop at the hardcoded one. A `numeric RPC gateway` is a common skin, fire it even without that name.

Attack (without logging in):

1. Copy the forward address from the JS and replace the number in the path with the neighbouring number  
2. First fire an empty `{"req":{}}` and look at the list; the control is that the hardcoded cmd should be a different set of business  
3. When the list gives internal records, take an id and fire the neighbouring write endpoint (first with a fake id / an already empty id). If it passes and you can change it back, change it back  

Counts as: the body of an internal release/operator, or a field was modified.

False positives: the neighbouring number is still the same set of public interfaces; only a public software catalogue comes out. Real key values do not go into the database. A miss on a single site does not remove this line from the short table.

### Identity domain account CRUD (the short table has a pointer)

Recognise: the account CRUD endpoints of the same product's business front end return a login gate (`AuthFailure.NoLogin`); there is also a separate `*-ids` identity subdomain, the same `/api/ms-account/` family without a Cookie. A GET list may give 404, only a POST gives data.

Attack (without logging in):

1. The control is that the same list on the business front end should give a login gate  
2. Switch to the ids subdomain `POST /api/ms-account/user/list`, try both an empty body and `Offset+Limit`  
3. Once it works, `generate` → `reset-pwd` with only the Id (without the Id it should give a parameter error) → `delete` to clean up the probe account  

Counts as: the list holds phone numbers / corporate emails; you can create an account, change a password without verifying the old one, and delete by Ids.

False positives: you only fired the business front end and called it no hole; the list gives data but Mail/Phone are all empty and the write endpoints are gated too. A miss on a single site does not remove this line from the short table.

### The list filters but the detail is not gated (the short table has a pointer)

Recognise: the public list only returns the listed/public items; the detail, hidden, tab, preview/export use the same business id. Or the list has a visibility query parameter that filters the hidden ones out by default. Or the list requires login/an empty body while the detail only needs a numeric id + a business key (workid style). Or the public detail blanks out the contact/phone while the review/approval detail uses the same business id. Or the document CMS front end hardcodes the public `area` / `client` / `channel` and the API does not authorize. Or the public search endpoint has a material type parameter (`materialType` / `tab`) defaulting to a public value. Or the onboarding/review query only carries the business id and returns an empty shell by default. Or the full list endpoint of the same product carries no visibility parameter and the rows already contain the unpublished/offline detail body, while the public search and the showcase detail are still gated. Or the browse page/catalogue says visitors must log in, while the same site's search API still returns internal/proprietary document bodies when not logged in.

Attack (without logging in):

1. Note down the ids from the public list; feed the ids that are not on the list to the detail / hidden / tab; if the detail gives 403, follow up with preview / export  
2. Add `status=hidden` / `all` / `private` (or a similar visibility parameter) yourself on the list endpoint. The control: without the parameter the list is empty or public only; if the same id on the detail still says "no permission" do not stop —— the gate may only be applied to the detail  
3. **A 401 / a login request / an empty body on this list endpoint is not the end.** Switch to another guest query of the same product and look at `hidden` / `is_public` / `isHidden` in the response. If the public contents give 404, fire hidden/contents with the same id. The detail only needs a numeric id + a business key, keep firing it. `is_secret=1` still returning the full body is not the end, do not stop at the title.  
4. **A 200 detail whose JSON already holds not-yet-published / login-required / `canAnswer=false` content is not the end.** Look at `savedConfigDraft` / a similar draft field in the same payload for unpublished body text. The blocking copy and the draft can be in the same JSON.  
5. **A public detail that blanks out contact / mobile / email is not the end.** Fire the review / approval / audit detail with the same id; the gate may only be applied to the public display endpoint.  
6. **A work/project with `period=edit|publish` (or a similar status parameter) is not the end at publish.** Without logging in, fire the content endpoint with `period=edit`. The control: publish for the same id says it does not exist / has been deleted, info blocks with "no permission to read other people's". Only edit still returning the body counts.  
7. **A JSON list filter that is null / a missing field reporting Unknown / a parameter error is not the end.** Change that field to an empty array `[]` and fire again. The back end often treats an empty array as "do not filter" and returns the delisted / the whole table anonymously; a missing parameter or null is blocked instead. The control: `null` or removing the key should error out or come back empty, only `[]` brings out the delisted body.
8. **The document CMS front end hardcodes the public `area` / `client` / `channel`, do not stop at the default value.** Without logging in, change the parameter to the internal zone (commonly 1 vs 2, oa vs public). The control: the onboarding/hardening/internal-network algorithm body that the default public list does not have only counts once it appears in the list or the detail after the parameter change.  
9. **The public search endpoint has `materialType` (or a similar material type), do not stop at the front end's default public value.** Use the public spec/showcase type as the control and change it to an internal marketing material or marketing spec type. If the path is missing `/v2/` and reports `auth failed`, do not stop, add it according to the front end's substitution rules and fire again. Counts as: behind the SSO wall, the internal material list / direct file links with `isLimitAuth=1`.  
10. **A self-service onboarding/review query that only carries the store number/business id and returns an empty shell is not the end.** Add the review status = approved (`baseInfoStatus` style) and fire again. Follow the `uid` in the response with the email/contact endpoint right away. The control: without the status it should be an empty shell or no phone number.  

11. **A licence image JSON without idNo is not the end.** When the detail gives a trademark registration certificate / a licence scan, open it and look: the registrant row often appends the ID card number after the name. If it matches a person on the image it counts, do not only scan the JSON fields.  
12. **An empty export task list at `pageNum=0` is not no data.** Change it to `pageNum=1` and fire again, it often brings out other people's site-wide exports. Copy the `fileName` / key and fire the download.
13. **A masked telephone / phone field in the detail is not the end.** The unpublished detail's `requirement` / remarks / free text often contain the full 11-digit phone number, the interface only strips the structured fields.
14. **Fire the full list endpoint that carries no visibility parameter too.** Look straight at the unpublished / offline / rejected detail body in the rows. The control: the public search for that id gives total=0 and the showcase detail opened by a human says it does not exist. Do not fire only the public search and the detail page and call it no hole.
15. **A browse page/catalogue that says visitors must log in is not the end.** The same site's search API (Keyword+Page+PageSize) may still return internal/proprietary document bodies and detail URLs when not logged in. The detail page JSON `isLogined=false` still returning the full body is not the end. The control: the catalogue page opened by a human says visitors must log in to see it.
16. **A detail endpoint that says already supplemented / the project does not exist is not the end.** The same site's visit-log / tracking / doc-add-visit-log only needs a numeric document number and may still return the OA/internal full text. The control: the original detail endpoint should already be gated for the same business id.
17. **A catalogue that says visitors must log in to view / download is not the end.** The same site's file list endpoint (`getHomeCosFileList` style, `solution_id`+`version_id`+`folder_id=0`) may still return the training videos / whitepapers / manual list when not logged in. Feed the list's `file_id` to the permission endpoint (`getFilePrivilege`) and look at `PreviewUrl` / the signed download. The control: the catalogue page opened by a human says visitors must log in to view and to download.
18. **The content SPA picks the Color/gateway domain by a `location.host` regex, do not hit the wrong TLD.** In the JS you commonly see `.*\.jd\.hk` → `the content gateway domain`; firing `the wrong content gateway domain` counts as no endpoint. The method is still the not-logged-in floor queryContents + previewContentDetail. The control: the public detail should not exist / 1414.
19. **The document site's public itemList / catalogue only returns the outward-facing products is not the end.** Without logging in, change `item` (or a similar item number) to a purely numeric auto-increment and fire the detail/page. The body may be compressed markdown, unpack it with the same method the front end uses. The control: only the "internal / not outward-facing / not for outsiders" libraries that the public itemList does not have count.
20. **A collection form / questionnaire fill-in detail whose JSON's relative / linked table hangs the answer sheet is not the end.** What a human opens is the fill-in page, the answer sheet table may have a different id. Without logging in, fire the answer sheet table detail / opendoc. The control: the fill-in page only holds the questions, the answer sheet table is where the ID card / phone number cells come out.
21. **A content preview endpoint that only needs a numeric contentId, and a response with `isDelete=1` / already deleted / not published is not the end.** The control: the public showcase should not have this article. Only a full-page H5 or an editor JSON counts, do not look at the title alone.

Counts as: unpublished business body text comes out of the list (not the public showcase title); or another principal's phone number / ID document; or the registrant row of the licence image shows the ID card number; or the source body of an unpublished/delisted work.

False positives: even with the visibility parameter it only returns the public copy; only a title and no body; the list gives 401 and it is called no hole; edit and publish return the same published body; the empty array and the missing parameter return the same published copy; `materialType` still only returns the public showcase; only the business id gives an empty shell and it is called no hole without adding the review status; you only fired the public search / showcase detail and called it no hole; the browse page says please log in and it is called no hole; the numeric item is still those few public documents. Hitting the wrong Color domain is not a false positive. A miss on a single site does not remove this line from the short table.

### Passing the gateway needs no authorization header (the short table has a pointer)

Recognise: the front end JS of a logistics / open gateway (`lop-proxy` style) hardcodes `Auth-Control: no-auth` + `LOP-DN` (the business domain). The other business endpoints ask you to log in, but with this set of headers the list / waybill endpoints still return data.

Attack (without logging in):

1. Copy `LOP-DN` and `Auth-Control: no-auth` from the JS (or a similar gateway-bypass authorization header)  
2. Fire the site/list endpoint with an empty paging parameter; then swap in an enumerable `siteId` and fire the waybill / detail  
3. Control: without the headers it should ask you to log in or the Host is not registered  

Counts as: another person's phone number / address / site contact comes out, not the public tracking.

False positives: the headers pass but the business still asks you to log in; only the public tracking comes out with no PII. A miss on a single site does not remove this line from the short table.

### Anonymous session reads the signup table (the short table has a pointer)

Recognise: a BaaS anonymous session; the list endpoint does not check for an administrator. The page hardcodes a few administrator IDs, the backend bounces to login. Appwrite / Weavefox / TablesDB are common skins, fire it even without that name. Common in the front end: `Client().setEndpoint`, `X-Appwrite-Project`, `POST /v1/account/sessions/anonymous`; the signup / event table goes through `tablesDB.listRows`.

Attack (without logging in, without an administrator account):

1. Without a Cookie, first fire `GET /v1/tablesdb/{db}/tables/{table}/rows` —— the baseline should be `total=0` / empty rows (the system does in fact block guests)  
2. `POST /v1/account/sessions/anonymous` with body `{}` and the same `X-Appwrite-Project` header, take the `Set-Cookie: a_session_…`  
3. With that anonymous session, fire the same listRows again  

Counts as: after the anonymous session the `total` blows up relative to the empty session, and the rows hold **another person's** phone number / email / signup body. The administrator allowlist only lives in the browser and was never applied to the list endpoint.

False positives: the whole table is already there without a session (that is no authorization at all, record it separately); the anonymous session is still empty or only has the row you just filled in yourself; DELETE on someone else's row gives 401, which only shows that write is not open, the read still counts; a public operations display list. A miss on a single site does not remove this line from the short table.

This is not the same shot as "no Project key, CRUD works without even using an anonymous session": the key of this entry is **an anonymous session being treated as logged in, with no administrator check**.

### Cloud development anonymous user table (the short table has a pointer)

Recognise: cloud development has anonymous login enabled; there are low-code data source functions. The environment id can be copied from the console or the front end. It is not the proxy `targetUrl` already in the short table, nor BaaS `sessions/anonymous`.

Attack (without logging in):

1. `POST https://{envId}.api.cloud-development-gateway/auth/v1/signin/anonymously`, header `x-device-id`, body `{}`, take the JWT  
2. `POST /v1/functions/lowcode-datasource`, the `Authorization: Bearer` ticket from step 1, body `dataSourceName=sys_user`, `methodName=wedaGetRecords` (`getRecords` is the same source)  
3. Control: `GET /auth/v1/user/query` on the same gateway should block anonymous; the data source name `users` often fails the row permission, **do not stop**, `sys_user` is the system user table  
4. The HTTP gateway (commonly `/web?env=`) answering `LOGIN_TYPE_DISABLED` is **not the end**: switch to `POST /web?env=`, `auth.signInAnonymously` → `auth.getUserInfo` to get `jwt;expire` (**do not strip the semicolon suffix**) → `functions.invokeFunction`, and fire the same `sys_user` / `wedaGetRecords`  
5. An old HS256 ticket getting `KID_INVALID` when sent to `/v1/functions` → this shot did not work, switch to the gateway ticket from step 4, do not treat it as "the data source does not exist"  
6. A row permission failure on `sys_user` is **not the end**: with the same `/web` anonymous ticket, switch to `database.countDocument` / `database.queryDocument`, `collectionName=users` (the user table the federated login writes to, not the data source name `users`)  

Counts as: the records hold **another person's** phone number / email / uin / super-admin flag, not the empty account you just created anonymously.

False positives: the row permission rejects anonymous and the `/web` users collection is also empty; the data source does not exist; only the demo todo/sales comes out; the old HS256 ticket gives `KID_INVALID` and it is called no hole. The HTTP gateway `LOGIN_TYPE_DISABLED` is not a false positive. A failure on the data source name `users` is not a false positive. A miss on a single site does not remove this line from the short table. Real key values and a JWT do not go into the database.

### Copy openid from the detail, then hit the mailbox (the short table has a pointer)

Recognise: the recruit / specified-user detail carries `specifyUsers` or an openid; the H5 hardcodes a SHA256 request signature; or the invite page URL already has `?openid=`.

Attack (without logging in):

1. Call the detail and copy the openid  
2. Use the key to compute the Signature and fire `/msg/message/list/`  
3. If the URL already has an openid, also fire the unsigned `get_invite_code` / `count` / `detail`, and the list `uid` can be filled back in  

Counts as: after swapping the openid the mailbox or the invite code / list changes and the other party's points expiry notice or a masked phone nickname appears.

False positives: the list is the same for everyone, it is only a site-wide broadcast; the interface needs a real login / signature; a fake openid has no invite code; a public operations list. A miss on a single site does not remove this line from the short table.

### Repository nodeId unauthorized full-text read (the short table has a pointer)

Recognise: the publish page's conversation-data artifactMap carries a repository `nodeId`; the main site `/space/d/` requires login.

Attack (without logging in): fire the publish domain `POST /space/api/page/share/query/pagechunk` (body=`pageId=nodeId`). Control: the share page's own pageId should be "not shareable".

Counts as: you pull another person's full document (title / role card / outline, `role=editor`).

False positives: you only read the published HTML snapshot; pagechunk also gives 12607 for the repository; the body is already in the conversation snapshot. A miss on a single site does not remove this line from the short table.

### Anonymous CSRF header reads the detail (the short table has a pointer)

Recognise: an anonymous CSRF / temporary token endpoint hands out the token directly; the business detail only validates this header and not the login; the numeric id in the query and the `data.id` in the response may not be the same number. It is not the optional login header of the assistant's `GetHistoryList` (that shot is in "Assistant history, unauthorized read of another user's task").

Attack (without logging in):

1. Fire the csrf/token endpoint to get the header  
2. Swap the detail to another numeric id (1, 2, 13), **a query id that does not match the response id is not the end**  
3. Control: without the header it should fail; a non-existent id should say "does not exist"

Counts as: the body of an unpublished / test training script or an internal conversation (cardMap / the full dialogue, not the title).

False positives: only the public plaza; the token passes and it is still empty. A miss on a single site does not remove this line from the short table.

### Custom identity header used as the session (the short table has a pointer)

Recognise: the admin backend SPA's request interceptor treats a custom header (`User-Id` / `employeeId` / `X-User-Id` style) as the login identity, no Cookie needed. The not-logged-in list endpoint often only returns numeric employee / BD numbers, no phone numbers.

Attack (without logging in):

1. Copy the header name from the JS interceptor  
2. Fire the list without logging in (empty parameters / HQ filter). Only numeric numbers is **not the end**  
3. Put that number in the header and fire the current person's info endpoint. Control: without the header or with `1` it should come back empty  

Counts as: another person's name + 11-digit phone number comes out.

False positives: the header passes and it is still empty; the list already gives phone numbers (that is another entry). A miss on a single site does not remove this line from the short table.

This is not the same as "anonymous CSRF header reads the detail": that one is a temporary token header, this one is **a numeric identity in the header**. It is also not the same as "Onboarding H5 empty parameter leaks the BD contact list": in that one the category is empty and the whole table gives phone numbers, in this one the list has no phone numbers and you still have to fire once more with the header as the identity.

### The customer detail endpoint also accepts phone (the short table has a pointer)

Recognise: the front end of the CRM / enterprise IM customer detail endpoint only writes the external contact id (`externalUserId` / `contactId`). With only that id it returns an empty shell. The back end also accepts `phone`, and often needs `tagShow` / `udfShow` before the internal fields come out.

Attack (without logging in):

1. The control is that only the external contact id should give an empty shell  
2. Add an 11-digit `phone` to the body and turn on `tagShow` / `udfShow` (or a similar expansion field)  
3. An empty number / random filler should give an empty shell; swapping the number must swap the person  

Counts as: another person's name / company / internal UDF comes out, and the lookup was on exactly that complete number.

False positives: phone is always empty or only gives the same test number. An empty ID card slot is not a false positive. A miss on a single site does not remove this line from the short table.

### Assistant history, unauthorized read of another user's task (the short table has a pointer)

Recognise: the assistant / Agent front end has `GetHistoryList`; the login state is only in an optional header. It is not the conversation-endpoint tool execution (that shot is in `agent-tool-exec-test.md`).

Attack (without logging in): call the list, swap the guid and check whether it is the same batch; then feed the `session_id` to `GetHistory`. Page through with `last_ts`+`direct=back`.

Counts as: **another person's** task text (download, subscription, conversation cards) appears in the list / detail, not the public plaza.

False positives: only the plaza `GetSquareTasks`/`share_id` comes out; swapping the guid makes the list empty or leaves only your own. A miss on a single site does not remove this line from the short table.

### Hardcoded appKey hits the business table (the short table has a pointer)

Recognise: the front end `AV.init` / LeanCloud hardcodes `appId`+`appKey` (or `X-LC-Id`/`X-LC-Key`); or a nocode/supabase landing page hardcodes a `role=anon` JWT.

Attack (without logging in): fire `/1.1/classes/*` with those two headers: first `_User` as the control, which should give 403, then sweep the business tables with count/limit, and if you can write, modify a probe field and delete it back. With supabase, fire the tables listed by the swagger at `/rest/v1/` with `apikey`+`Authorization: Bearer`. **A 403 on the rest tables / only public operations configuration is not the end**: switch to `POST /storage/v1/object/{bucket}/{official prefix}` with the header `x-upsert:true` (see step 9 of STS in `file-upload-test.md`).

Counts as: the business table `count` is huge or **another person's** draft / email / phone number appears; the PUT successfully modifies someone else's `objectId`.

False positives: both `_User` and the business tables give 403; you can only read what you just created yourself; you can only LIST the public operations configuration. A miss on a single site does not remove this line from the short table. Real key values do not go into the database.

### The form-fill model carries the standard answers (the short table has a pointer)

Recognise: a questionnaire / quiz fill-in model endpoint; the front end hardcodes the business id or an allowlist (`FORM_WHITE_LISTS` / a demo encryptFormId style); the response schema carries the `answer` standard answers or internal review question text / sample images. It is not the public signup form title, nor a list of already submitted answers.

Attack (without logging in):

1. From the JS allowlist / demo id, fire getModel / schema / getFormModel, do not stop at the form title  
2. Open the sample image preview/imgUrl in the schema as well  
3. Fire the admin list/export/fillList separately; without any fill-in records do not fabricate an answer sheet  

Counts as: the internal quiz body + the standard answers, or the ID document / licence sample image really downloads.

False positives: only the public signup form title; the schema has no answer; only the answer sheet you just filled in yourself. A miss on a single site does not remove this line from the short table.

### Unauthorized internal script body (the short table has a pointer)

Recognise: the customer-service / developer support desk umi has `getKnowledgeList.json` + `getKnowledgeInfo.json`; or the lobby / help HTML detail endpoint takes a numeric document number; or the public bulletin JSON (bulletin / getbulletin style) uses `callname` + `callcontent` as the RPC and the page only calls the public menu (`getKnowledgeByMenuId`); or a not-logged-in CMS `siteList` / `contentList` / `content` can list non-official sites and the channel name carries "internal knowledge base"; or the customer-service / IT chatbot's not-logged-in search endpoint (menu id + fuzzy searchText) holds the body in `buttonList`/`searchList`'s `behavior.value`, not in the title `content`. Do not recognize only the umi json set.

Attack (without logging in): `queryUserInfo`/`queryFeedbackList` should deny as the control. Try the list's `categoryId` from 1, then feed the `id` to Info. **Fire the HTML detail even when there is no json list** (`showKnowledgeInfo.htm?knowledgeId=` / `help_detail.htm?help_id=`), with a modern UA (IE may trigger netd). Bulletin endpoint: when the page's public menu gives very few rows as the control, replace `callname` with `getKnowledgeList` (`callcontent` carries the paging), then fire `getKnowledge` with the detail id. CMS: first `siteList` and copy a non-official siteId, then `contentList` to look at the channel name, swap the siteId and fire the `content` detail; the default official Banner is not this shot. If the gateway reports `loginMode is null`, do not stop, add `loginMode: 0` to the header; if siteList still fails for a missing siteId, fire contentList directly with an internal siteId. content also needs the siteId, without it there is no body. chatbot: a `chat_dir_id` style directory endpoint giving 401 is not the end, switch to the search endpoint (`search_recommend` style), put a common word in `searchText` and the menu number in `id`; the body is in `behavior.value`.

Counts as: the list `pager.items` has thousands of rows or the count is huge, and Info / HTML / the detail / `behavior.value` returns **internal** script / assistance-request / SMS / operations knowledge base body, not the public FAQ / the external agreement.

False positives: only the public help copy / error codes / external agreement / official Banner; Info only gives the title; the ticket endpoint is also open (that is another entry); you only fired the default official site; the dir node gives 401 and you stop; the search endpoint only gives the title content. A miss on a single site does not remove this line from the short table.

### Open payment fake signature enumerates appId (the short table has a pointer)

Recognise: the open payment / onboarding gateway body has `appId`+`sign` (and may add `random`/`merchantId`). With a fake signature a live application answers `MERCHANT_NOT_EXIST` or `SUCCESS`, a dead one answers `SIGN_ERROR` / `APP_NOT_FOUND`. It is not the "the JS hardcodes the salt and you compute it yourself" entry, nor a real AppSecret copied out of the documentation.

Attack (without logging in):

1. Put a string of fake values into `sign` (32 `a` characters style), sweep `appId` and compare the returned codes  
2. For the live ones, fire the merchant query (`query` / `query/v2`) and swap the `merchantId` (the documentation example number, the neighbouring numbers)  
3. With the same fake signature, also fire the signing / agreement endpoints and only look at whether the response accepts it; do not batch sign, do not modify the settlement card  

4. **When the fake signature on the ST / demo cashier pre-order, or the node-signed pre-order, also reaches the production gateway**: without logging in, POST `/api/precreate` or `/demoapi/precreate`, with a fake sign value + a live appId + someone else's merchantId. A 404 on the order query of this site is not the end, fire the production `/api/pay/query`.

Counts as: another merchant's ID card / bank card / phone number comes out; or the production order query gives `ORDER_NEW` with another merchant's transaction number.

False positives: the fake signature always gives `SIGN_ERROR`; `SUCCESS` but the ID card and card number are all empty; the documentation example appId is already dead; only `channelPayerNo` comes back and the production order query does not exist; you can only attach it to the demo store. A miss on a single site does not remove this line from the short table. Real key values do not go into the database.

### Short link 302 query carries a phone number (the short table has a pointer)

Recognise: an SMS / operations short link resolver; a correctly guessed short code 302s to the landing page, and the query carries `phone` / `name` / the amount in clear text. The home page may be an OpenResty welcome page, a 302 to the brand's official site, or an `index.html` that only says Hello, **do not treat only `/` as a disproof of the whole site**.

Attack (without logging in):

1. `/open` `/app` `/s/` `/www` plus a short wordlist (`aaaaa`, `1`, `1234`)  
2. Only look at the query of the 302 target, do not follow it to the landing business domain  
3. Control: a code that does not match should give the expired page, with no phone number  

Counts as: the redirect target holds **another person's** phone number / name.

False positives: the expired page; public marketing with no PII; the short code only resolves with a real SMS. A miss on a single site does not remove this line from the short table. The home page Welcome / the 302 to the official site / the Hello shell are not false positives.

### Privacy number failure returns the real number (the short table has a pointer)

Recognise: the order / store / logistics H5 calls the privacy number or virtual number (AXB) endpoint; without logging in it only needs the business appid + an enumerable object number. On failure the response passes the real 11-digit phone number down as the delivery number, and the copy even says that getting the privacy number failed and the real number will be called. Do not drop it as just a virtual number endpoint.

Attack (without logging in):

1. Copy the functionId / the privacy number path from the front end, fire the object numbers starting from 0, 2, the neighbouring numbers  
2. Control: a non-numeric object number should give a parameter error, no phone number  
3. Only a change of the number when you swap the object number counts as batch  
4. A `cross-origin 403` from an empty Origin or the site's own Origin is **not the end**, change the Origin to the business domain (order / cart / H5 domain, do not pin one specific host) and fire again  

Counts as: the response is **another person's** real phone number.

False positives: only the virtual / intermediate number comes out; login is required; swapping the number does not change it; an empty Origin giving 403 is called no endpoint. A miss on a single site does not remove this line from the short table.

### Onboarding H5 empty parameter leaks the BD contact list (the short table has a pointer)

Recognise: the onboarding H5 has a BD phone page; the other settle endpoints of the same family 302 when not logged in. The JS has an RPC that queries the BD by category (queryBd / bdInfo style), and when industry/category is empty the body is empty. The page may only show a 400 hotline.

Attack (without logging in):

1. Copy the gateway `/api` and the functionId from the BD phone page's JS  
2. Fire with the category field empty (`body={}`). Control: a hardcoded numeric category number often returns an empty array  
3. A 302 on the other settle endpoints of the same family is not proof that the whole site has no endpoint  

Counts as: the whole table of internal BD names + 11-digit phone numbers + corporate emails.

False positives: a hardcoded numeric category gives an empty array and it is called no endpoint; treating the page's public 400 hotline as this shot. A miss on a single site does not remove this line from the short table.

### Onboarding H5 hardcoded token swaps the pin (the short table has a pointer)

Recognise: the onboarding H5 / mini program bundled JS hardcodes the token for the OCR / company info endpoints. The JSON endpoint only needs the pin (or a similar account) + a non-empty token, no Cookie. Control: with the token left empty or omitted it only returns empty data.

Attack (without logging in):

1. Copy the hardcoded token and the company info path from the onboarding chunk  
2. The control with an empty token should be empty data  
3. With the hardcoded token, use `admin` / `test` / `0` / a short account as the pin and fire again  
4. Once the hardcoded string passes, fill in any arbitrary non-empty string as the control (if it passes, the token content is not validated)  

Counts as: swapping the pin gives the corresponding real phone number.

False positives: an empty token also gives data (no authorization at all, another entry); the token passes and it still only gives the onboarding you just did yourself. A miss on a single site does not remove this line from the short table. Real key values do not go into the database.

### Company name / title auto-complete (the short table has a pointer)

Recognise: registration / onboarding / invoice title auto-complete; the dropdown on the page only gives the company name; the interface goes through a business registry / Dun & Bradstreet Match or a title suggest. The front end may mark this endpoint `auth:true` while the server still does not check the login.

Attack (without logging in):

1. POST the name + country code, or the title endpoint. The suggest field may be `prefix` (filling in `title` reports "the keyword cannot be empty", as if there were no entry)  
2. Do not stop when suggest reports an empty keyword: the same product also has a special invoice / registry completion endpoint whose field is exactly `title`, and the front end marking it `auth:true` does not stop you  
3. Control against the page dropdown: the page only has the company name, it only counts when the response additionally has a phone number / card / address  

Counts as: the response contains the person in charge or the invoicing phone number / address / bank account, and it matches a person.

False positives: both the dropdown and the interface only give the company name; login is required; the public company directory has no phone number; the front end marking it auth and calling it no hole. A miss on a single site does not remove this line from the short table.


### Mass Assignment / hidden writable fields (the short table has a pointer)

Recognise: the JSON of registration / profile edit / user creation has more fields than the page controls; Swagger, the admin "create user" or the front end comments carry extra `role` / `isAdmin` / `verified` / `tenantId` / `balance` / `permissions`.

Attack:

1. Compare the admin create-user against your own registration / profile edit and only stuff the fields that differ. Without a control, copy them from Swagger / the JS.
2. Only stuff your own account once; change it back immediately if it passes. Do not modify the role of an existing account of someone else.
3. Also try `__proto__` / the nested `user.role`; this is not the same as the PP template RCE (see `prototype-pollution-test.md` for PP).

Counts as: your own account gains high privileges, or the balance / verification status really changes. The field was accepted but the privileges did not change → does not count.

False positives: only the display name can be changed; a public operations switch; the server-side allowlist swallows the extra keys. A miss on a single site does not remove this line from the short table. Without a registration / profile-edit endpoint, do not invent fields.

## 12. QUICK IDOR CHECKLIST

```
□ Having a control account is better; with a single account use the list / the response / the neighbouring id, do not grind registrations for a second account
□ Map all API calls that contain object IDs (Burp History export filter)
□ Test all HTTP verbs on each endpoint (how to write it: first POST to add, then delete the one you added yourself; do not delete other people's existing objects)
□ Test ID in all locations: path, body, header, query, cookie
□ Try sequential IDs (−1, +1 from your own）
□ Encrypted id: if the JS has a public key, encrypt the neighbouring numbers yourself (see "Encrypted ID")
□ Try 0 / -1 / empty on the list's tenant field (also try it when swapping in another person's real ID fails; see "Sentinel tenant")
□ With a Registry/`/v2/`: fire `_catalog` with your own account, can you list and pull another tenant's image (see "Artifact repository catalog")
□ After the BaaS anonymous session, fire listRows, compare against the empty table without a Cookie (see "Anonymous session reads the signup table")
□ After the cloud development anonymous login, fire `lowcode-datasource`'s `sys_user`/`wedaGetRecords`; the HTTP gateway's `LOGIN_TYPE_DISABLED` is not the end (see "Cloud development anonymous user table")
□ The detail carries specifyUsers/openid: copy the openid and hit the mailbox (see "Copy openid from the detail, then hit the mailbox")
□ Fire pagechunk with the publish page's artifactMap nodeId (see "Repository nodeId unauthorized full-text read")
□ The assistant's optional GetHistoryList header: call the list / detail without logging in (see "Assistant history, unauthorized read of another user's task")
□ The front end hardcodes LeanCloud/supabase anon: hit the business tables (see "Hardcoded appKey hits the business table")
□ The knowledge list + detail gives the internal script without logging in (see "Unauthorized internal script body")
□ The open payment onboarding gateway fake signature enumerates appId, for the live applications swap the merchantId (see "Open payment fake signature enumerates appId")
□ The SMS short link home page Welcome / the 302 to the official site / the Hello shell is not the end, guess /open /app /s/ /www and look at the phone number in the 302 query (see "Short link 302 query carries a phone number")
□ When the not-logged-in privacy number / virtual number endpoint fails, check whether a real phone number is really delivered; the object number is enumerable (see "Privacy number failure returns the real number")
□ Registration / onboarding / invoice title auto-complete: without logging in fire suggest (prefix) and the special invoice / registry completion endpoint (title); the front end marking it auth does not stop you (see "Company name / title auto-complete")
□ The onboarding H5 BD phone page: fire the JS category query for the BD with the category empty, do not fill in a hardcoded number (see "Onboarding H5 empty parameter leaks the BD contact list")
□ The backend SPA treats the User-Id header as the identity: only a numeric number on the list is not the end, put that number in the header and fire the current person's info endpoint (see "Custom identity header used as the session")
□ A browse page/catalogue that says visitors must log in is not the end, fire the same site's search (Keyword+Page) without logging in and follow the detail URL (see step 15 of "The list filters but the detail is not gated")
□ A catalogue that says visitors must log in to download is not the end, fire the same site's file list endpoint + permission endpoint PreviewUrl without logging in (see step 17 of "The list filters but the detail is not gated")
□ Change `materialType`/`tab` on the public search endpoint to an internal type; a path missing v2 that reports auth failed is not the end (see step 9 of "The list filters but the detail is not gated")
□ When the onboarding/review query with only the business id gives an empty shell, add the review status = approved and follow the uid in the response with the email endpoint (see step 10 of "The list filters but the detail is not gated")
□ The document site's public itemList only has the outward-facing products is not the end, with a purely numeric item fire the detail/page (see step 19 of "The list filters but the detail is not gated")
□ The collection form / questionnaire fill-in detail's relative hangs the answer sheet is not the end, without logging in fire the answer sheet table (see step 20 of "The list filters but the detail is not gated")
□ supabase anon JWT: besides the rest tables fire Storage REST + x-upsert to overwrite the official prefix (see step 9 of file-upload STS)
□ Try UUIDs/GUIDs collected from your own account data
□ Test sub-resources (attachments, comments, transactions)
□ Test admin endpoints directly (BFLA)
□ Test POST/PUT body for extra fields (mass assignment)
□ Compare JSON response field count vs documented fields (hidden fields)
□ Test state/status: only change your own order / a test field you can change back
□ Merchant bound promotion / coupon: change the productId to attach it to someone else's goods, it only counts if the C-side price drops (see logic-test.md §1.4)
```

---


Binding a merchant promotion / coupon to a SKU: only the coupon ownership is validated, not the product ownership → your own coupon + someone else's productId, it only counts if the C-side price drops. The body is in logic-test.md §1.4.

## The public disclosure directory endpoint returns whole rows including attachments (the short table has a pointer)

Recognise: a public directory / catalogue / member list endpoint (no authorization, the pageSize can be enlarged) whose response gives the whole database row, with file path fields besides the disclosed columns (commonly bmbfj/attachment/fileUrl/icon) and columns for phone number, legal representative and so on.

Attack:
1. Without logging in, page through with pageSize=500 and reconcile the count (to avoid missing pages);
2. Scan all the fields: count the rows where the file-type fields are non-empty, count the phone number rows with the regex `1[3-9]\d{9}`;
3. Join the relative file path with the imagePre / image host base (the imagePre in app.js, or the absolute URL in the response), URL-encode it and GET it directly, verify the magic number (jpeg/pdf/zip) to confirm it is the real file and not a placeholder;
4. Getting a sample is enough to count, the rest is quantified with the field statistics (N attachments, M phone numbers).

Counts as: downloading the real material such as the stamped documents / signup forms, or a bulk export of phone numbers + names.
False positives: the attachment 404s / needs a signature for authorization; all the fields are placeholder values (e.g. 0000@qq.com); the interface only returns the disclosed columns and has no file fields to begin with.
