# api-recon — Reference Manual

Grep recipes, the `config.json` template and troubleshooting. All greps run against the `js/` directory. When a bundle is a single line you can first run `js-beautify` or `sed 's/}/}\n/g'`; usually a raw grep with a context window is enough.

## About the Scripts

All files in `scripts/` are **reference templates** and must be adapted to the target site before being executed. Typical change points:

| Script | Items that usually need adjusting |
|---|---|
| `harvest_static.py` | endpoint regex, webpack/Vite manifest parsing, micro-frontend publicPath, retries/concurrency |
| `runtime_harvest.js` | neutralize field names and success values, stub match rules and body structure, the source of the routes, WS recording, `waitUntil`/`routeTimeout`/`proxy` |
| `preload.js` | `loginPathRe`, L1 stubs, `neutralize.fields`, `apiPattern`, whether L3 is enabled, `recordDetail`, `observe.*`, `neutralizeVueRouter` |
| `spider_mpa.py` | `--exclude` destructive links, cookie, depth/max, same-domain filtering |
| `extract_route_map.py` | the `routeMap` / `routeLink` regexes, the KEY naming pattern |
| `build_perm_tree.py` | `userRouteAuth` parsing, the `ROOTS`/`PREFIX_PARENT` hierarchy heuristics, the outer stub field names |
| `config.json` | the single entry point for all of the site-specific parameters above |

The adapted files should be placed in the task working directory (e.g. `recon/`), and the report should state the concrete changes relative to the reference scripts.

---

## A. The Three Reverse-Engineering Gates

### A1. Render gate — "How do I tell that the user is logged in?"

```bash
grep -rhoaE '.{0,40}(isLogin|isAuthenticated|loggedIn|hasLogin|requireAuth)\b.{0,80}' js | head
grep -rhoaE 'function (getUser|getToken|getAuth)[0-9]?\([^)]*\)\{.{0,200}' js | head
grep -rhoaE '(localStorage|sessionStorage)\.getItem\("[^"]+"\)' js | sort -u
grep -rhoaE '(Cookies?|cookie)\.(get|load)\("[^"]+"\)' js | sort -u
grep -rhoaE '\batob\(|JSON\.parse\(|jwt|decode' js | head
```

Find the chain `isLogin = f(getUser())` → `getUser = decode(storage.read(KEY))` and determine the **storage key**, the **container** (cookie vs. localStorage) and the **encoding**:

| Encoding | How to forge it in the config |
|---|---|
| Plain string / `"1"` / token | `"value": "anything-truthy"` |
| `JSON.parse(x)` | `"value": "json:{\"id\":1,\"username\":\"admin\"}"` |
| `JSON.parse(atob(x))` | `"value": "b64json:{\"id\":1,\"username\":\"admin\"}"` |
| JWT | an unsigned / `alg:none` JWT, or one signed with a key found in the bundle |
| Encrypted (SM2/AES/RSA) | look for a hardcoded key; if the render gate only needs a decodable blob you can forge it, otherwise fall back to the static pass |

→ write it into `cookies` / `localStorage`.

### A2. Interceptor gate — "What triggers the redirect to /login?"

```bash
grep -rhoaE '.{0,60}(interceptors\.response|axios|request\.use).{0,120}' js | head
grep -rhoaE '.{0,40}(response_code|errcode|errno|\bcode\b|\bret\b|\bstatus\b)\s*[=!]==?\s*[\-0-9]{1,4}.{0,60}' js | head -20
grep -rhoaE '.{0,40}(not[ _-]?logged[ _-]?in|please[ _-]?(log|sign)[ _-]?in|login[ _-]?(has[ _-]?)?expired|unauthorized|login[ _-]?invalid|not[ _-]?authorized|token.{0,10}invalid).{0,40}' js | head
grep -rhoaE '.{0,30}(location\.href|router\.(push|replace)|navigate)\([^)]*login[^)]*\)' js | head
```

Determine the **field name**, the **success value** (usually `0` or `200`) and the **failure value that triggers the redirect**. Verify with a junk session:

```bash
curl -sk -X POST -H 'Cookie: <fakekey>=junk' https://target/api/<protected> -d '{}' -H 'Content-Type: application/json'
```

→ write it into `neutralize.fields` + `neutralize.success`.

### A3. Content gate — "Where do the menus/permissions come from?"

```bash
grep -rhoaE '"/api[^"]*(permission|perm|role|menu|acl|resource|nav)[^"]*"' js | sort -u
grep -rhoaE '.{0,30}(menus|permissions|menuList|routeList|authList|role_permissions)\b.{0,120}' js | head
grep -rhoaE 'userRouteAuth|getResultTree|routeMap|routeLink|hasPermission|checkAuth' js | head
grep -rhoaE '([A-Z_][A-Z0-9_]*):\{name:"[^"]*",link:"/[^"]+"\}' js | head
```

**Two layers of data** (common in enterprise admin panels):

| API | Typical payload | Consumer |
|---|---|---|
| `.../role_permissions` | `{ permissions: string[], role_type }` | Route guards, button-level ACL |
| `.../permissions/all` | `tree[{ code, position, children }]` | Sidebar menu rendering |
| `userRouteAuth` in the bundle | `{ CODE: { url, name? } }` | code → frontend path |
| `routeMap` in the bundle | `{ KEY: { name, link } }` | Alias resolution (webpack `o.DASHBOARD`) |

Read the consumer code to confirm: how `getResultTree(tree, permissions)` filters and which field the `v-if` / `hasAuth(code)` checks.

**Manual forging** (small sites): build a permissive payload → `stubs`.

**Full permission tree reconstruction** (large sites where the sidebar/sub-modules stay blank): see **section I**.

---

## B. config.json Template

```json
{
  "baseUrl": "https://target/",
  "runtimeMode": "both",
  "chromium": "/usr/bin/chromium",

  "cookies": [
    { "name": "auth", "value": "b64json:{\"id\":1,\"username\":\"admin\",\"role\":\"admin\",\"func\":{},\"permissions\":[\"*\"]}" }
  ],
  "localStorage": { "token": "faketoken", "isLogin": "1" },

  "neutralize": {
    "fields": ["response_code", "code", "errno", "ret", "status"],
    "success": 0,
    "flags": { "success": true, "message": "ok" }
  },
  "forward": true,
  "loginUrlPattern": "/login",
  "apiPattern": "/api/|/rest/|/graphql",

  "mockTier": "L1+L2",
  "recordDetail": true,
  "observe": {
    "storageReads": false,
    "cookieReads": false,
    "xhrHeaders": true
  },
  "neutralizeVueRouter": true,
  "stubs": [
    {
      "match": "permissions/all|/menu|role_permissions",
      "body": {
        "response_code": 0, "code": 0,
        "data": {
          "permissions": ["*"],
          "menus": [
            { "name": "dashboard", "path": "/dashboard", "show": true, "children": [] },
            { "name": "alert", "path": "/alert", "show": true, "children": [] }
          ]
        }
      }
    }
  ],

  "explore": {
    "clickTabs": true,
    "clickTables": true,
    "pushStateFallback": true,
    "maxMenuItems": 50
  },

  "routes": ["/dashboard", "/alert", "/asset", "/device", "/report", "/config", "/system"],
  "waitMs": 1500, "perRouteMs": 900, "headless": true,
  "waitUntil": "domcontentloaded",
  "routeTimeout": 12000,
  "proxy": "",

  "captureResponses": true, "recordWs": true, "respMax": 600
}
```

Field descriptions:
- `runtimeMode`: `depth` (Puppeteer), `coverage` (browser MCP), `both`
- `cookies[].value` prefixes: `b64json:` → base64(JSON); `json:` → raw JSON; no prefix → literal
- `forward: true` forwards the real requests and rewrites the code fields; `false` is fully offline stubbing
- `mockTier`: the preload layers enabled in coverage mode, e.g. `L1+L2`, `L1+L2+L3`
- `routes` comes from `routes.txt`; after forging the menu the harness appends `<a href>` automatically
- `captureResponses` / `recordWs` are only effective in depth mode
- `waitUntil`: use `domcontentloaded` for large SPAs to avoid `networkidle2` hanging
- `routeTimeout`: the timeout of a single `page.goto` for one route (milliseconds)
- `proxy`: the Puppeteer `--proxy-server`; `HTTP_PROXY` / `HTTPS_PROXY` can be set as well

### B1. Dual stub template (role_permissions + permissions/all)

```json
"stubs": [
  {
    "match": "role_permissions",
    "body": {
      "response_code": 0,
      "data": {
        "permissions": ["MONITOR", "MONITOR_ALERT", "THREAT", "ASSETS_RISK"],
        "role_type": "SUPER_ADMIN"
      }
    }
  },
  {
    "match": "permissions/all",
    "body": {
      "response_code": 0,
      "data": [
        {
          "code": "MONITOR",
          "position": 1,
          "children": [
            { "code": "MONITOR_ALERT", "position": 1, "children": [] }
          ]
        }
      ]
    }
  }
]
```

The outer field names (`response_code` / `code` / `data`) have to match the interceptor gate of A2; `permissions` has to cover every leaf code of the tree.

---

## C. Coverage Mode: preload Configuration

Edit the `CONFIG` object at the top of `scripts/preload.js`, or replace it before the CDP injection:

```javascript
const CONFIG = {
  loginPathRe: /\/(login|signin)(\/|$|\?)/i,
  mockTier: 'L1+L2',
  forward: true,
  recordDetail: true,
  extractUrlsFromResponse: true,
  neutralizeVueRouter: true,
  observe: { storageReads: false, cookieReads: false, xhrHeaders: true },
  neutralize: { fields: ['response_code', 'code'], success: 0 },
  stubs: [ /* same stubs as config.json */ ],
  apiPattern: /\/(api|apis|v\d+|dev|internal|graphql)\//i,
};
```

Verification: `window.__API_RECON_PRELOAD__ === true` and a stable pathname.

Export the recorded results:

```javascript
JSON.stringify({
  apis: [...window.__API_RECON_LOG__],
  detail: window.__API_RECON_DETAIL__,
  routes: [...(window.__API_RECON_ROUTES__ || [])],
  observe: window.__API_RECON_OBSERVE__,
}, null, 2)
```

---

## D. Hook Capabilities of preload / runtime

The browser hook capabilities built into preload (coverage) and runtime_harvest (depth), and their coverage:

| Hook capability | Value for API discovery | Coverage |
|---|---|---|
| Hook fetch / XHR.open | Record the request URL/method | ✅ `recordDetail` + `__API_RECON_LOG__` |
| Hook XHR.setRequestHeader | Discover headers such as Authorization | ✅ `observe.xhrHeaders` |
| Hook localStorage/cookie reads | Confirm the session key names | ⚠️ optional `observe.storageReads/cookieReads` |
| Vue: obtain the routes | Complete frontendRoutes | ✅ `__API_RECON_ROUTES__` (the loaded routes) |
| Vue: neutralize the route guard / block the login redirect | Open up the modules to trigger the APIs | ✅ `neutralizeVueRouter` + native redirect neutralization |
| React: obtain the routes | Complete the routes | ⚠️ static + clicking; no dedicated hook |
| Block page navigation (the login path) | Keep the page for analysis | ⚠️ only the login path is blocked, so business navigation is not hindered |
| Hook the crypto library (CryptoJS/SM etc.) | Encrypted parameters → plaintext API body | ❌ the arguments of the encryption function have to be hooked by hand; the conclusion goes into the config |
| Anti-debugging bypass | Otherwise the runtime records no APIs | ❌ has to be handled by hand; the static pass is still usable |

---

## E. Endpoint Extraction Regex (when the static result is too small)

Relax `extract_endpoints` in `harvest_static.py`, or do it manually:

```bash
grep -rhoaE '"/[a-z][A-Za-z0-9_/\-]{3,}"' js | sort -u
grep -rhoaE '/api/[a-zA-Z0-9_./-]+' js | sort -u
```

---

## F. Troubleshooting

| Symptom | Cause → handling |
|---|---|
| Very few static APIs | The endpoint dialect does not match → relax the regex (section E) |
| Far fewer chunks than the manifest | CSS-only or undeployed chunks; 404s were already retried |
| The runtime still shows the login page | The render gate is wrong → re-check A1: key name, container, encoding, domain |
| The shell is entered but the modules are blank | The content gate → forge the menu (A3); the `routes` paths may be wrong |
| Only bootstrap/locale per route | The permission codes are incomplete → permission tree reconstruction (section I); check the dual stub `role_permissions` + `permissions/all` |
| The sidebar has entries but the sub-pages are blank | The tree is missing intermediate nodes, or the codes do not match `userRouteAuth` |
| Every API redirects to the login | The interceptor gate → check `neutralize`; nested fields need an extended walk logic |
| 0 WS frames | The subscription only happens after a user interaction; increase `perRouteMs` |
| Empty response bodies | Real responses only exist with `forward: true` |
| Chromium is missing | Install chromium or set `config.chromium` / `CHROMIUM` |
| Many mocks but still back to the login | The hook runs too late or the `location.href` setter is missing → document-start + preload |
| The lists are all empty | An empty L3 array is normal; keep clicking the tabs/settings/details |
| A Redux action is mistaken for a route | Filter out internal paths containing get/set/change/clear/toggle/upload |
| Vue still redirects to the login | The preload is not at document-start → change the injection timing; or clear the guards manually when `neutralizeVueRouter: false` |
| The response contains URLs but they are not in the log | Enable `extractUrlsFromResponse`, or extract them manually from `__API_RECON_DETAIL__` |
| The Authorization header name is unknown | Enable `observe.xhrHeaders` or inspect the request headers in DevTools |
| The runtime is extremely slow / times out | Use `waitUntil: domcontentloaded`; lower `routeTimeout`; never use `networkidle2` |
| The proxy connection fails | Check `proxy` / the environment variables; Puppeteer and curl must use the same proxy port |

---

## G. Hardened Targets

When the server validates the session step by step (a signed cookie that cannot be forged, a server-side rendered menu that cannot be stubbed), the runtime gets stuck at the shell. The expected behavior:

- **The static pass is enough for endpoint enumeration** — the module paths are in the code
- If the authorization allows it, run the **same harness with a real session**: `forward: true`, no neutralization, capturing the real methods/params/responses

---

## H. Single-Task Checklist

1. Confirm the authorization scope
2. **Read** `scripts/harvest_static.py` → adapt it to the target → run it → review `api_static.txt`, `routes.txt`
3. **Phase 1b**: anchor window expansion + binding layer → `param_candidates.json` (section J)
4. Reverse-engineer A1/A2/A3 → write the site-specific `config.json`
5. **Read and adapt** `runtime_harvest.js` / `preload.js` before executing them
6. `runtimeMode=depth`: `npm install` → run the adapted harvest script
7. `runtimeMode=coverage/both`: inject the adapted preload at document-start → browser MCP dynamic enumeration + the **parameter trigger matrix**
8. Modules do not render → **permission tree reconstruction (section I)** → patch the stubs → re-run
9. Parameter multi-sample diff + error reverse-engineering → `params_merged.json`
10. Merge → `site_map.json` + `api_merged.txt`, honestly stating the coverage, the gaps and the script changes

---

## I. Permission Tree Reconstruction (deepening Phase 4)

Use this when forging a simple `menus: [{ path, show: true }]` does not work and the sub-modules still do not mount.

### I1. Locate the auth module

```bash
grep -l 'userRouteAuth' js/*.js
grep -l 'routeMap\|routeLink' js/*.js
grep -rhoaE 'getResultTree|role_permissions|permissions/all' js | head
```

Record: the **permission API path**, the **response field name** and the **consuming chunk file name**.

### I2. Extract routeMap

```bash
python3 scripts/extract_route_map.py recon/js recon/
# produces recon/route_map.json
```

If `[!] no routeMap pattern found` appears: relax the regex in `extract_route_map.py`, or grep manually:

```bash
grep -rhoaE '([A-Z_][A-Z0-9_]*):\{name:"[^"]*",link:"/[^"]+"\}' js | head -20
```

### I3. Build the permission tree + stub

```bash
python3 scripts/build_perm_tree.py recon/js recon/ --config recon/config.json
```

Script logic:
1. Parse `userRouteAuth={MONITOR:{url:...},...}` (including the webpack alias `He=o.DASHBOARD`)
2. Resolve alias → real path using `route_map.json`
3. Infer the parent from the code prefix (`MONITOR_ALERT` → `MONITOR`)
4. Output `permissions_tree.json`, `permissions_all_stub.json`, `role_permissions_stub.json`
5. With `--config` it also writes the `stubs` and the extended `routes` into `config.json`

**Adapt to the target** (at the top of the script):
- `DEFAULT_ROOTS`: the list of top-level module codes
- `DEFAULT_PREFIX_PARENT`: the `PREFIX_` → parent mapping
- `DEFAULT_EXTRA_PARENT`: orphan nodes without a prefix relationship

### I4. Verify the stub consistency

```bash
# The number of permissions should be ≈ the number of userRouteAuth entries
wc -l recon/perm_codes_all.txt
# The routes should cover every link of route_map
python3 -c "import json; m=json.load(open('recon/route_map.json')); r=set(json.load(open('recon/config.json'))['routes']); print('missing', [v['link'] for v in m.values() if v['link'] not in r])"
```

### I5. Re-run the runtime and compare

```bash
node recon/runtime_harvest.js recon/config.json
# Compare the number of entries in runtime_api.json before and after forging; check whether
# module APIs such as /attack and /asset appear
```

| Before forging | After forging (success) |
|---|---|
| The same 3–5 bootstrap calls per route | Different routes trigger different module APIs |
| Only `/api/locale/language` | `/api/web/...` module endpoints appear |
| A single-digit number of routes in `routes.txt` | 80–110+ routes coming from route_map |

### I6. When it still fails

- **Coverage mode**: click the sidebar + the tabs; the permission gating may only request after the interaction
- **Stub fields**: compare the nesting of the real API (curl + a real session) with the stub
- **Extra guards**: grep for button-level checks such as `hasPermission|checkRole|func.` and extend `role_permissions.permissions`
- **Static fallback**: the module API paths are still in `api_static.txt`, the runtime only adds the METHOD/body; the parameters stay in `param_candidates.json` + the recorded samples

---

## J. Parameter Reverse-Engineering (Phase 1b / 5b / 5c)

**A methodology, not a universal script.** Use regex for the paths; for the parameters use anchor window expansion + UI binding chains + multi-sample diff + error reverse-engineering.

### J1. Anchor window expansion — finding the payload object from the path

```bash
# Use a path known from Phase 1 as the anchor
grep -n '"/api/user/list"' js/*.js
grep -rhoaE '.{0,120}("/api[^"]+").{0,200}' js | head
grep -rhoaE '(params|data|body|payload)\s*:\s*\{' js | head
grep -rhoaE '(get|post|put|delete|patch)\([^,]+,\s*\{' js | head
```

### J2. Wrapper layers and transport shapes

```bash
# axios / unified request
grep -rhoaE '(axios|request)\.(get|post|put|delete|patch)\(' js | head
grep -rhoaE 'interceptors\.(request|response)' js | head

# GraphQL
grep -rhoaE '(query|mutation)\s+\w+|gql`|graphql\(' js | head
grep -rhoaE '\$[a-zA-Z_]+\s*:\s*(Int|String|Boolean|\[)' js | head

# FormData / multipart
grep -rhoaE 'FormData|\.append\(' js | head

# Path parameters
grep -rhoaE 'path:\s*"/[^"]*:[^"]+"' js | head
grep -rhoaE 'useParams|route\.params|\$route\.params' js | head
```

### J3. Validation gates — required / format / enum

```bash
grep -rhoaE '(required|message|pattern|enum|validator)\s*:' js | head
grep -rhoaE 'yup\.|zod\.|async-validator|Form\.Item|a-form-item|el-form-item' js | head
grep -rhoaE 'rules\s*:\s*\[|name:\s*["\'][a-zA-Z_]+["\']' js | head
grep -rhoaE 'label.*value|options\s*:\s*\[' js | head
```

### J4. Binding layer — form → API

```bash
grep -rhoaE 'onFinish|handleSubmit|getFieldsValue|validateFields' js | head
grep -rhoaE '(pick|omit|transform|dayjs|moment)\(' js | head
```

Runtime fill-in: DevTools → Network → the request → the **initiator** (call stack), following `fetch`/`send` upwards to the payload-building function.

### J5. Encrypted parameters

```bash
grep -rhoaE 'encrypt|decrypt|sign|CryptoJS|sm2|sm3|sm4|RSA|AES' js | head
```

**Never guess fields on the ciphertext** — hook the **arguments** of the encryption function and record the plaintext payload before the encryption; the conclusion goes into `config.json` / `param_candidates.json`.

### J6. Parameter trigger matrix (mandatory in Phase 3)

Record once per operation per module and diff the request body/query:

| Operation | What to watch |
|---|---|
| List first screen | the pagination defaults |
| Search | keyword, filters |
| Advanced filter | optional fields |
| Create/edit | the complete entity |
| Bulk/export | `ids[]`, `exportType` |
| Sort/paging | `sortField`, `order` |

Output `param_samples.json`: `[{ "path", "method", "action": "search", "body", "query", "headers" }]`

### J7. Confidence rules

| Confidence | Condition |
|---|---|
| **High** | A static callsite + ≥2 consistent runtime samples |
| **Medium** | Static only, or only one runtime sample |
| **Low** | Reverse-engineered from the response/error and not verified a second time |
| **Not yet triggered** | A field known from the static pass, but the UI/permissions never reached it |

### J8. Quick configuration per scenario

| Scenario | Order |
|---|---|
| REST list page | J1 payload object → J6 four diffs → J3 rules |
| Create/edit form | J3 Form name → J4 submit chain → runtime submit + deliberately leave it empty and read the 400 |
| GraphQL | J2 variables declaration → record the variables of each operation at runtime |
| Encrypted body | J5 hook the arguments → the fields before the encryption are the real params |

### J9. Mapping to the api-recon phases

| api-recon | Parameter recon |
|---|---|
| Phase 1 static | J1 anchor window expansion |
| Phase 2 A2 interceptor | the globally injected fields (tenantId, sign) |
| Phase 3 runtime | J6 trigger matrix + `param_samples.json` |
| Phase 4 permission tree | the forms differ per module → only sufficient permissions trigger all fields |
| Phase 5 merge | `params_merged.json` + confidence; never decide "required" from a single sample |

### J10. Troubleshooting

| Symptom | Handling |
|---|---|
| The field name exists statically but never appears at runtime | Mark it "not yet triggered"; complete the permission tree / click the advanced filters / toggle every option of the linked select |
| The same path has different body shapes | That is normal — record one entry per `action` and do not force a merged schema |
| The stub response is fake but the params are wanted | **Look at the outbound request** body/headers, do not reverse-engineer from the stub response |
| The 400 mentions a nested field | Watch the outer wrapper `data`/`bizData`/`variables` |
| GraphQL only shows the operation name | Expand the `variables` JSON; look for `$var: Type` in the static code |

---
