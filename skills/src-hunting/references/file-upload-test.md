> Whether to write it up depends only on `~/.grok/rules/vuln-report-format.md`. This article is about the test method: do not stop at "it uploads and it downloads"; follow executable / path / SSRF / cross-user business objects.
> The short table pointers are searched by title. The PHP shell / GIFAR / ImageTragick / English attachments have been cut; without object storage do not hunt cross-bucket for nothing.

# File Upload Vulnerability Testing Handbook

## Test Flow (Opening)

Find the upload points (avatar / attachment / import / rich text) → first upload a normal file and observe the path, whether it is renamed, whether it lands on a CDN/OSS or on the local machine, and whether it can be opened directly. Do not stop at "it uploads and it downloads": follow overwriting someone else's object, reading with a signed URL, executable / path / SSRF. The extension / Content-Type / parser bypasses are yours to mutate on site according to the stack.

### STS / Object Key Wildcard Overwrite (the short table points here)

Recognize: for object storage (BOS/OSS/S3/TOS and the like) the upload first requests an STS / presigned credential; the object key is often the md5 of the file; the bucket name increments by date or batch. Or an assumerole-style credential endpoint, where the `filename` / `Action` in the request is used to build the Policy. The xluser / AES / `1.jpg` below are common skins, **without them the wildcard still works**.

Attack:

1. When the credential request's `identifier` / `key` / `object` / `prefix` / `filename` have **no length validation**, try `*`, `**`, then try **emptying it** and `/` (in some implementations an empty prefix = the whole bucket)  
2. A single `*` may land in an empty bucket; **two or more** may hit the current business bucket, and the credential `key` becomes a wildcard over the current bucket  
3. For path / `actionName` / the path parameter that is concatenated into the Policy, try `../../../` and `../../../&/../../` and see whether the signed scope expands to the root  
4. The object key of someone else's file is often an md5: open the documentation page and search for `md5sum` / `md5` in the JS / API, no need to download and no need to pay  
5. Use the STS credential you just obtained, set the upload path to that other party's md5 and overwrite the object  
6. Fire a separate shot at assumerole: `filename=*-*` (or `*`), `Action=*`. In some implementations the **later Policy segment overrides the earlier one**, and the key becomes the whole bucket. Once it works, run `list_objects` first, then delete / overwrite the listed keys. **Do not stop at List/Delete 403**: GET/PUT any key. Also hit the credential XHR without the login header. **A sibling drive anonymous ticket saying `illegal user id` does not mean this gateway also rejects it**: keep hitting the STS endpoint that the anonymous xluser ticket passes. When the query `upload_dir`/`dir` goes verbatim into the OSS Policy, fill in `*`. When the page goes through a CDN, force-refresh or wait for the cache to expire before verifying  
7. On PUT, try the headers `x-cos-acl: public-read` and `x-cos-grant-full-control: id="your UIN"` (OSS/S3 have equivalent headers). It counts only when **the object really becomes publicly readable, or the control goes to your UIN**; a mere 200 is not a takeover
8. When there is no "file already exists" oracle, still guess short original file names (`1.jpg`/`2.png`/`5.jpg`) and GET the CDN anonymously. If the token endpoint hardcodes the AES / salt in the front end, compute the sign yourself without logging in; `filename=*` often hands out appId+bucket directly, and once the CDN prefix is assembled you can download **someone else's ID photos**  
9. **When the landing page hardcodes a supabase / nocode `role=anon` JWT, CRUD on the rest tables is not the end.** Send `POST /storage/v1/object/{bucket}/{official prefix/probe key}` with `apikey` + `Authorization: Bearer`. The official cover / case images are often under prefixes like `use-cases/` and `covers/`. The first time, POST your own probe file; then POST the same object name again with the header `x-upsert: true` and the body changed to a second marker string. Compare the two bodies with the public `GET /storage/v1/object/public/{bucket}/{key}`. **Do not really overwrite the official operations images**: if the same prefix can overwrite the file you just uploaded, then the official objects under the same prefix can be overwritten too. DELETE the probe file when you are done. Do not stop at a 403 on rest `/rest/v1/`; the storage REST is often opened separately.
10. **When the credential endpoint is callable anonymously, do not bother with wildcards first (added 2026-09-22)**: when the `temp.secret`, `sts`, `getToken` style XHRs that the upload / registration page fires on load (plainly visible in the browser network panel) return credentials without a login, **just request the default credentials as they are**: false-value control (forged SecretId → `InvalidAccessKeyId`) → with the real credential do a `PutObject` on the bucket from the response (any key + a self-chosen Content-Type, also try nested paths) → GET the bucket domain anonymously and read back the written content, that is a hit. The parameterized `filename`/`Action` wildcard is a supplementary shot, not a prerequisite. The bucket name in the response may differ every time (multiple buckets rotating), hit the current `bucketName`.

Count it as a hit when: opening / downloading **that other party's article / image** now shows the content you uploaded; or you list someone else's keys and can delete / overwrite them; or on the official prefix `x-upsert` overwrites the probe file with the second marker string (the official objects under the same prefix use the same key); or after PutObject with the anonymously obtained default credential writes any key, **the bucket domain reads it back anonymously** (a successful write is enough, List / Delete do not have to be open). Only proving that you can upload to your own key → false positive.

False positives: the `*` only issues a junk bucket; the wildcard worked but the overwrite is 403; what you changed is your own object; the policy is hardcoded server-side and cannot be overridden; only your own prefix is reachable; the CDN never refreshes and it looks like the overwrite did not land; **the PutObject with the anonymously obtained credential is also rejected (you only have the signature string, no usable permission)**. If it does not work on a single site, do not delete this line of the short table.

It is not the same as the S3 presigned "change your own Content-Type", nor as "change the tenant in a signed URL to read someone else's file", nor as the "bucket policy fully open to anonymous", "the signature does not bind Host" and "the signature overrides Content-Type" below: this entry is **the credential scope wildcarded into the whole bucket, overwriting or clearing other people's objects**.

### The Signature Does Not Bind Host (the short table points here)

Recognize: a COS / OSS / S3 signed URL whose query has `q-header-list`, `SignedHeaders`, `X-Amz-SignedHeaders` **without host**. Only hunt it when there is object storage with signed URLs; without them do not swap domains for nothing.

Attack:

1. See which headers are signed in the signature parameters. If there is no `host`, go on.  
2. Replace the host of the URL with the domain of **another bucket in the same account** (take it from the certificate SAN, the error message, the console, or the JS), leave the path and the signed query untouched for now.  
3. Then add `?uploads` (or `&uploads` after the existing query) to hit ListMultipartUploads; hit GET on the object as well if possible.

Count it as a hit when: you list or read objects in **another bucket**. If the swap only lands you in your own bucket → it did not work.

False positives: the signature covers the Host; the domain swap is 403; only your own bucket is reachable. If it does not work on a single site, do not delete this line of the short table.

It is **not the same** as the STS `*` (the key scope is wildcarded) or as the signed URL where only the tenant field is changed: this entry is **the Host is not in the signature, so the same signature can hit another bucket**.

### The Signature Overrides Content-Type (the short table points here)

Recognize: you control the object content (what you uploaded yourself or what STS can overwrite); the Content-Type on the object is pinned (image/jpeg and the like); you hold a temporary key or can obtain another presigned URL.

Attack:

1. Still fire the shot that changes the CT at upload time (`text/HtMl`, `text/html,image/png`). That is "the CT was not signed in at signing time".  
2. **Sign afterwards**: with the temporary key, issue a GET for **an existing object** carrying `response-content-type=text/html` (COS/OSS support the signature overriding the response header).  
3. Open this new signed URL in the browser, do not just look at the Content-Type that curl reports.

Count it as a hit when: the browser executes it as HTML (stored XSS). If the download is still an attachment / the original CT → it did not work.

False positives: the signing endpoint rejects this parameter; you can only change an object that is not reachable; `X-Content-Type-Options: nosniff` and the CT is still an image. If it does not work on a single site, do not delete this line of the short table. Without object storage or a temporary key, do not sign for nothing.

It is not the same as "change the Content-Type when uploading with PUT": that one changes the type **at write time**; this entry is **overriding the response header as HTML with the signature at read time**.

### Plaintext Object Storage Permanent Key in webpack (the short table points here)

Recognize: the webpack bundle of the admin console / operations backend embeds the production `accessKeyId`+`secretAccessKey` (permanent keys of the MSS / S3 kind) into the JS. Or the Weblogic `/console/login/LoginForm.jsp` inlines a key like `SRV_` from `_reportCfg`. The upload signature `getUploadSign` is the front end computing the policy with HMAC-SHA1, it is not going through the STS endpoint after login. In the policy, `starts-with $key` is often an empty string.

Attack (without logging in):

1. Copy the AK/SK from online/prod (the real values only go into the report)  
2. Compute the POST policy yourself, stretch the expiration, and keep `starts-with $key` exactly as in the JS (empty stays empty)  
3. POST to the bucket: use the fake signature `SignatureDoesNotMatch` and the unsigned `conditions has no signature` as controls  
4. PUT any key and then GET it from the CDN; DELETE the one you just uploaded to prove the key can write. Try overwriting an object that an official page already references  
5. Do not stop at a List/PUT 403: start with `GetBucketLocation`. Use the fake AK `InvalidAccessKeyId` as the control. If the bucket name on the page is misspelled (staic/static), try the neighbouring spelling  

Count it as a hit when: the complete permanent cloud key can sign (a real signed PUT returns 200, or GetBucketLocation returns the region). Being able to overwrite an existing official object is even stronger.

False positives: InvalidAccessKeyId; you can only upload to a fixed prefix; getUploadSign is actually an SSO endpoint with no local key; the key has expired. The real key values do not go into the database. If it does not work on a single site, do not delete this line of the short table.

It is not the same as the STS wildcard (request a temporary ticket first), the bucket policy fully open to anonymous (no key needed), or the viewer XOR that hides a COS permanent key (you have to decode it and then ask for AccountId): this entry is **the plaintext permanent key in webpack + the front end computing the signature itself**.

### The Bucket Policy Is Fully Open to Anonymous (the short table points here)

Recognize: the images, usage guides and agreements of the official site / console are hosted directly on a bucket domain of the OSS / cloudrun kind; the bucket root or an equivalent policy endpoint such as `?policy` / GetBucketPolicy can be opened and the statement is a blanket Allow.

Attack:

1. If the policy is readable, read it; then LIST the bucket (no AK)  
2. Try PUT / overwrite on **the objects already referenced on the official site** (do not go and change the bucket policy itself)  
3. Guides, agreements and site images come first; after overwriting, open the original official URL to verify  

Count it as a hit when: the content of that official guide / agreement / image becomes what you uploaded. Only proving that anonymous LIST works, or that you can only upload to a new key nobody references → false positive.

False positives: the policy is read-only and cannot write; the PUT only lands in your own prefix; what you downloaded was a public static page anyway. If it does not work on a single site, do not delete this line of the short table.

It is not the same as the STS `*` (you have to request a credential first and the key is wildcarded), the filename `../` that traverses into the tenant directory, or the Azure container-level SAS: this entry is **the bucket policy opened to anonymous, no credential needed**.

### The Storage Proxy sign key=/ (the short table points here)

Recognize: the business gateway proxies the object storage as `/api/storage/sign` (or a similar sign), and the query only accepts `key`. `key=/` or `key=.` returns the S3 `ListBucketResult` XML; it is not an STS request.

Attack (without logging in):

1. GET `?key=/` (then try `.`). The control is that a garbage key should give `NoSuchKey` / 400  
2. Copy the business prefixes from the listing (`images/`, `editor-` and the like) and GET the same endpoint again  
3. See whether the objects are unpublished material, do not stop at the official site Banner  

Count it as a hit when: you list and read the full content of someone else's unpublished object.

False positives: only the public app-static assets; `filename=` 400 is treated as "no endpoint". If it does not work on a single site, do not delete this line of the short table. It is not the same as the STS wildcard (request the key first) or the bucket policy fully open to anonymous (hit the bucket domain directly): this entry is **the business gateway acting as the List/Get proxy itself**.


### The Artifact Download Detail Uses the Presence of uin as the Login Gate (the short table points here)

Recognize: a software / proprietary cloud / material download center; the detail JSON has `DownloadURL`; the front end copies `uin`/`skey` from the Cookie and assembles the query. With an empty identity the URL is an empty string and the page jumps to the login.

Attack: GET the detail without logging in and fill the identity field with a non-empty fake value (`uin=1`), no skey. Use the empty uin as the control. Range GET the first few dozen bytes of the signed URL you got back and look for ELF/PK.

Count it as a hit when: the real file of a proprietary cloud installer / internal deployment document comes back. If the URL also appears with an empty uin → it is completely unauthenticated (a separate entry). A 403 on the signed URL / only the public manual → it did not work.

### The Onboarding JS Hardcodes the fileKey (the short table points here)

Recognize: the mock or demo formData in the bundled JS of the onboarding / qualification SPA hardcodes a long ciphertext `fileKey`. The site root 301s to a new domain, **the download endpoint on the old host may still be alive**. Do not drop the mock as a placeholder, and do not treat the 301 as the whole site being dead.

Attack (without logging in):

1. Follow the chunk on the new domain and copy the `fileKey`  
2. Hit the old host `/json/view/file/downloadFile?fileKey=` (or the like)  
3. Control: a garbage fileKey should be empty / an error, the real key produces the image  

Count it as a hit when: the original license / ID document image in a private bucket really downloads.

False positives: treating the 301 new domain as the whole site being dead; treating the mock fileKey as a placeholder where a garbage value produces the same image. If it does not work on a single site, do not delete this line of the short table. The real key values and the full JS do not go into this article.

### Sharing Authorization false Still Downloads the Media (the short table points here)

Recognize: a cloud recording share; the authorization endpoint has `download_enable`/`view_minutes_enable`. Or the meeting JSON gateway simply has no `permission/auth` at all (do not stop at the 404).

Attack (without logging in):

1. Hit **both** `download-multi-record-file` **and** `sign-multi-record-file` (they need `auth_share_id`+`resource_type`). The international JSON gateway answers only `2710500 invalid parameter` when `sharing_id` is missing; the MP4 is issued only when `auth_share_id` and `sharing_id` are sent together; if it is missing you will think there is no vulnerability. **If the POST JSON says "the recording id cannot be empty", do not stop — switch to a GET query and put record_id / auth_share_id into the URL.**  
2. Do not read the absence of an authorization endpoint as the absence of an entry point: hit `public/record-detail/download-multi-record-file` directly.  
3. For the summary / timeline, `get-full-summary` / `query-timeline`, try it with only `record_id` filled in, do not assume a share parameter is mandatory.  
4. The 403 from COS without a Referer **is not the end point**: GET again with the Referer of the share page.  
5. Check with `permission/get-cfg` whether it spits out other records of the same meeting.  
6. Only getting the url without GETting the MP4 counts as half a result, keep following.  

Count it as a hit when: the authorization is written as false and you still pull a real MP4 (ftypisom plus a size); or with only record_id you get the full text of the summary (not just the title).

False positives: the authorization really blocks and the file cannot be downloaded; only the public manual; the summary only gives the title and no body. If it does not work on a single site, do not delete this line of the short table.

### The Password Share Response Carries the Plaintext Extraction Code (the short table points here)

Recognize: in the share detail JSON, on the one hand `need_pwd` / `auth_level` (or the like) says an extraction code is required, on the other hand the auth object puts the plaintext extraction code into `pass_word` (or the like). Or the landing HTML / `syncData` inlines the same plaintext code.

Attack (without logging in):

1. First hit the view endpoint with the extraction code left empty. Control: the file list should be empty and the gate field should say a code is required.  
2. Copy the plaintext code from the same response and put it back into the view endpoint. Control: the list is empty with an empty code, and `file_id` only appears once you fill it in.  
3. **If the landing HTML / `syncData` already contains the plaintext `pass_word`, just copy it**, there is no need to hit the View CGI first.  
4. Use the `file_id` and that code to hit the download endpoint and follow it to the real file header (a body like PDF / ZIP), do not stop at the JSON having the code.

Count it as a hit when: you get the extraction code and download the password-protected share body, not an empty code that directly returns the file list.

False positives: `pass_word` is a hash and the copied value does not get you in; the View with an empty code already returns the file (that is a share without an extraction code, not this shot). If it does not work on a single site, do not delete this line of the short table.
The real key values and the full JS do not go into this article.

## temp Upload Without a Whitelist + html Hosting on the Same Domain (the short table points here)

**Shape**: the business upload endpoint (photo / material) is in the anonymous whitelist of the interceptor; the layui front-end `exts: 'jpg|jpeg'` is front-end behaviour only and the server does not validate the extension; the landing directory is under the application's own static prefix (such as `/cdn/data/temp/<uuid>.<ext>`) and the same domain can GET it directly.

**Method**:
1. Without logging in, multipart upload a `.txt` directly to probe the server-side filter (accepted = no whitelist).
2. Then upload a `.html`, GET the landing path and look at the `Content-Type`: `text/html` rendered inline = **phishing page hosting on the official domain** (a more valuable classification than arbitrary file read).
3. Upload a `.jsp/.jspx` to verify whether it is parsed (upload succeeds but GET gives 404 / the same bytes = not parsed, no RCE, write it down truthfully).
4. Note whether there is rate limiting / capacity / expiry; the file is renamed to a UUID = other people's files cannot be overwritten.

**Passes the bar**: under the official domain a 200 text/html renders the self-uploaded page (the phishing hosting holds).
**Does not pass**: the upload endpoint requires a login; the server rejects non-image extensions; the landing file is forced to download as octet-stream.
