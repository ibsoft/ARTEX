# 04 · Cloud development (CloudBase) security

## Attack surface

1. **envId leak**: `wx.cloud.init({env:"xxx"})`; the envId is not a secret but it locates the environment.
2. **Cloud function name enumeration**: extract all of `wx.cloud.callFunction({name})`; the function names expose the business logic (`adminDeleteUser`, `getAllOrders`).
3. **Missing authorization in cloud functions**: the default rule `{"*":{"invoke":"auth != null"}}` only requires a login; a function that does not check the role / ownership internally is unauthorized access / horizontal unauthorized access. The security rules only support the logged-in / anonymous decision, fine-grained permissions must be implemented inside the function.
4. **Cloud function IDOR**: the parameters directly concatenate `openid/userId/orderId`; the trustworthy identity is `getWXContext().OPENID`.
5. **Cloud function injection / SSRF / RCE**: a user-controlled URL → SSRF (`http://metadata.tencentyun.com/latest/meta-data/`, internal networks); `child_process.exec`/`eval`/`new Function`/`fs.readFile` concatenation → command execution / arbitrary file read and write; NoSQL injection (`$ne/$gt/$where`).
6. **Database rules**:
   - `read:true` → every logged-in user can read the whole table; `write:true` → can write the whole table.
   - `auth.openid != null` → only the login is checked, the ownership is not.
   - The rule requires the query condition to be a subset of the rule; a `doc.get()` carrying only `_id` usually does not satisfy it; it must be `where({_id,_openid:'{openid}'})`.
   - `get()` can traverse cross-document references.
   - `aggregate/watch/count` must be tested against the rule constraints too.
7. **Cloud storage rules**: `read:true` allows downloading any fileID; `write:true` allows uploading / overwriting anything; the server / console always has full permissions; fileIDs are predictable and enumerable.
8. **HTTP API**: `tcb/invokecloudfunction` needs an access_token; a leaked AppSecret is enough to call it; the HTTP trigger of a cloud function may be exposed to the public internet.
9. **Shared environment / multiple mini programs**: a user of A may access the data of app B; test the boundary across appids.
10. **Not-logged-in mode / single-page mode**: `auth == null`; with the rule `read:true` an anonymous user can read.

## Test steps

1. Decompile → extract the `wx.cloud.init`/`env`/`callFunction name`/`collection(...)`/`uploadFile` paths.
2. Walk the normal business flow with your own account and record every function call with its parameters.
3. For every function: minimize / empty / type-confuse / swap the ID / add an openid to the parameters; observe whether the errors leak the function name / collection name / stack trace.
4. Database: query directly with the client SDK, `db.collection('x').get()`; full dump → `read:true`; then test `where({_openid})`/`doc(id).get()`/`update/remove`/`count/aggregate/watch`.
5. Storage: `downloadFile({fileID})`; someone else's fileID, predictable paths, arbitrary upload, overwrite, delete.
6. Inside the cloud functions: SSRF (a collaborator domain), command injection (a harmless echo), path traversal, NoSQL injection (`$ne`).
7. Once you have the AppSecret/AK/SK: first do a minimal read-only verification.
8. Evidence: the envId, the function names, the collection names, the request / response, the A/B data comparison, screenshots of the rule configuration.

## Cloud database rules quick reference

| Rule | Risk |
|---|---|
| `"read": true` | Every logged-in user can read the whole table |
| `"write": true` | Every logged-in user can write the whole table |
| `"read": "auth != null"` | Only the login is checked, the ownership is not |
| `"read": "doc._openid == auth.openid"` | The query must carry the `_openid` condition, otherwise it may be bypassed / raise an error |
| `"read": "auth.openid in get('database.collection.roles').where({...}).get().data.map(...)"` | Complex rules need `get()` traversal and performance testing |

## Cloud function security checklist

- [ ] Whether `getWXContext().OPENID` is used for the identity instead of the input parameter `openid`.
- [ ] Whether the role / ownership is verified inside the function.
- [ ] Whether the admin functions only allow admins to call them.
- [ ] Whether the input parameters reach a SQL/NoSQL / command / URL / file path.
- [ ] Whether the errors echo the stack trace / collection name / internal addresses.
- [ ] Whether the environment variables / logs leak secrets.
- [ ] Whether the HTTP trigger is callable directly from the public internet.
- [ ] Whether there are unused test functions / debug functions.

## Cloud storage checklist

- [ ] The `read/write` rules.
- [ ] Whether the fileIDs are enumerable (timestamp / auto-increment / user ID).
- [ ] The validity period of the temporary URL.
- [ ] The upload type / size / extension restrictions.
- [ ] The overwrite / delete permissions.
- [ ] Whether HTML/SVG/JS can be uploaded and returned by the CDN as an executable type.

## Evidence criteria

- Unauthorized cloud function: envId + function name + request parameters + returned data (someone else's fields).
- Open database: collection name + query + A/B data comparison.
- Open storage: fileID + downloaded content + upload result.
- Rule mistake: a screenshot of the rule configuration (when authorized) + the reproduction request.
