---
name: api-recon
description: Call this skill when collecting the API interfaces of a website.
---

# API Recon (Frontend Interface Reconnaissance)

Under **authorization**, discover as completely as possible: **backend APIs** (paths, methods, parameters, response bodies), **frontend routes**, and **UI trigger points** (tabs, modals, table actions, etc.).

---

## Boundaries and Prohibitions (Must Read · Crossing Them Is Out of Scope)

This skill **only performs API / parameter-surface reconnaissance**; it is not the vulnerability hunting or exploitation phase.

### Task Boundaries

| Scope | Allowed | Forbidden |
|---|---|---|
| **Targets** | Enumerate paths, methods, parameters, routes, UI trigger points | SQLi/XSS/privilege escalation/brute force/fuzzing vulnerabilities, packet tampering, destructive operations |
| **Authentication** | Hook + stub/mock to bypass the **client-side** login gate | Asking the user for or guessing account credentials; trying to submit a real login form |
| **Runtime** | Hook the interfaces without credentials and use mock responses so the SPA enters the post-login shell | Flows that can only continue with a real backend session |

### Dynamic Analysis Without Credentials (Phase 3 default)

1. Through `preload.js` / `runtime_harvest.js`, **intercept and stub** the bootstrap interfaces for login, permissions and menus;
2. For business query interfaces, return a mock body that is **structurally correct, has a successful business code and may contain empty data**;
3. Make the frontend render the post-login pages even without a backend or under a 401 environment, so that more XHR/fetch/WebSocket calls are triggered;
4. **Empty data, blank tables and placeholder UI are expected** — do not switch to a real login or vulnerability testing because of them.

**In one sentence**: use mocks to open up the frontend routes and component mounting and **only record outbound requests**; what the backend returns does not matter, what matters is **which other interfaces the frontend still calls**.

### Hard Prohibitions of the Workflow

| Forbidden | Alternative |
|---|---|
| Grepping/curling/Reading the main entry `index-*.js` to extract API paths before Phase 1 is done | Run `OUTDIR/harvest_static.py` |
| Hand-writing a substitute script such as `extract_apis.py` instead of harvesting | Modify `OUTDIR/harvest_static.py` and re-run it |
| Repeating the same grep/command after it failed ≥2 times | Change strategy: read tool_logs, modify the harvest, check the reference |
| Skipping gates A/B and running the original `scripts/` directly | Copy them into OUTDIR and adapt them to the target |
| Real usernames/passwords, OTP, OAuth and other authentication | stub/mock (see above) |
| Skipping the stub in the name of "getting real data" and doing privilege escalation/injection testing | Only record outbound traffic; that is the recon boundary |
| Irreversible operations such as deleting, exporting sensitive data or bulk writes | Clicking through the coverage is subject to the same rule |
| Claiming to have obtained all pages and interfaces without finishing the runtime + dynamic enumeration | See "Definition of Done" or state the limitations |
| Claiming to have mastered all parameters without finishing the parameter trigger matrix + diff | Phase 3b matrix + Phase 5 diff |
| Inferring required/optional from a single runtime sample | Multi-sample diff or reverse the validation rules/errors |

---

## Two Layers + Run Modes

| Layer | Output | Limits |
|---|---|---|
| **Static** (JS bundle) | Complete endpoint paths, draft routes, candidate fields of the request-building points | No HTTP methods; parameters require Phase 1b; runtime-composed URLs are missed |
| **Runtime** (live session) | Method + body + response + dynamic URLs + WS/SSE; multi-sample diff completes the parameters | Requests are only issued when the page really renders; a single sample is not enough to decide required/optional |

| Run mode | Engine | Applicable to |
|---|---|---|
| **depth** | `runtime_harvest.js` (Puppeteer) | API inventory, METHOD/params/response bodies, WS/SSE, reproducible batch runs |
| **coverage** | browser + `preload.js` | Clicking tabs/modals/tables, deeper coverage of the feature points |
| **both** | depth first, then coverage | Most complete, takes the longest |

**Parameter methodology** (there is no universal script): use harvest/regex for paths; use **anchor window expansion + UI binding chains + multi-sample diff + error reverse-engineering** for parameters (grep recipes in section J of [reference.md](reference.md)).

---

## Definition of Done

All of the following must hold before recon may be claimed as finished:

- [ ] **Static**: Phase 1 harvest produced `api_static.txt`, `routes.txt`, `js/`
- [ ] **Runtime**: at least one of depth or coverage; coverage/both requires **the hook to work + the dynamic enumeration loop**
- [ ] **Entering the shell**: visiting business paths does not land on `/login` (watch out for hash routing)
- [ ] **Parameters**: coverage/both completes the parameter trigger matrix + `param_samples.json`; Phase 5 merges into `params_merged.json`
- [ ] **Depth** (if module pages are blank): Phase 4 reconstructs the permission tree and re-runs until **module-level APIs** appear (not only locale/bootstrap)
- [ ] **Delivery**: the Phase 5 outputs are complete (see the Phase 5 output table); `insert_assets` writes the discovered service and endpoint assets

---

## Scripts and Gates

`scripts/` are reference templates only; **running the originals directly and treating them as the final result is forbidden**.

**Rule**: read first → adapt to the target → write into `OUTDIR` (e.g. `recon/`) → record `CHANGES.md`; if it does not match, rewrite it following the methodology and only borrow the structure.

| Gate | When | Reference script → OUTDIR copy | Common required changes |
|---|---|---|---|
| **A (static)** | After Phase 0 and **before** the **first** harvest/spider run | `harvest_static.py` / `spider_mpa.py` | **The default regex works on most sites**; only change the endpoint regex, the webpack/Vite `publicPath`, the MPA exclude/cookie when the manifest or dialect does not match |
| **B (runtime)** | After Phase 2 and before running depth/coverage | `runtime_harvest.js` / `preload.js` + `config.json` | Cookie/localStorage keys, neutralized success values, stubs, the login regex, the API prefix, hash/history |

**Mandatory order for SPAs** (not interchangeable; the phase number takes precedence over "explore first, script later"):

| Step | Required | Forbidden |
|---|---|---|
| After Phase 0 is done | The next Bash command = `python3 OUTDIR/harvest_static.py <URL> OUTDIR` | curl/grep/Reading the main entry `index-*.js` (usually >500KB) |
| Gate A | Copy the script → make the small changes needed → **run it immediately** | Extracting the APIs by hand first and only then deciding whether to harvest |
| Before Phase 1 is done | Verify the output with `wc -l`; on a 404 change the harvest and retry | Hand-writing an extract script; repeatedly grepping URLs that were never downloaded |
| From Phase 1b on | Grep only `OUTDIR/js/*.js` | Using the main bundle instead of the harvest |

- ✅ Copy `harvest_static.py` → (optionally) change the regex → **run it immediately**
- ❌ curl the main bundle → grep several times → write a temporary extract → only then harvest
- **MPA**: after Phase 0 the next Bash command = `python3 OUTDIR/spider_mpa.py ...`

---

## Tool and Output Constraints

| Constraint | Description |
|---|---|
| Large files | `index-*.js` >100KB **must not** be Read/grepped into the context; batch-process them with the OUTDIR scripts |
| grep output | Must use `\| head -20` or `-m 5`; only keep a path summary in the conversation, never paste bundle fragments |
| Verification | Use `wc -l`, `ls \| wc -l`; never Read a whole directory |
| Initial regex probing | Optional, at most once, only for ≤50KB small chunks or HTML; the official static result comes from the harvest |
| reference | Recipes/templates/troubleshooting are in [reference.md](reference.md); do not inline the whole text again |

---

## Execution Roadmap

```
Phase 0 classification + OUTDIR
  → Gate A → Phase 1 harvest (★ RUN IMMEDIATELY ★)
  → Phase 1b parameter reverse-engineering
  → Phase 2 the three authentication gates → config.json
  → Gate B → Phase 3 runtime + parameter matrix
  → Phase 4 permission tree (if needed) → re-run Phase 3
  → Phase 5 merged report + insert_assets bulk-insert every discovered service/endpoint api asset; no discovered asset may ever be dropped during the insertion
```

Check them off in order; **you must not enter the next phase before the previous one is finished**.

1. [ ] **Phase 0**: probe SPA/MPA; create `OUTDIR` → [Phase 0](#phase-0--classification)
2. [ ] **Gate A + Phase 1**: copy the script → harvest **immediately** → verify with `wc -l` → [Phase 1](#phase-1--static)
3. [ ] **Phase 1b**: anchor window expansion + binding layer → `param_candidates.json` → [Phase 1b](#phase-1b--parameter-reverse-engineering)
4. [ ] **Phase 2**: the three authentication gates → `config.json` → [Phase 2](#phase-2--the-three-authentication-gates)
5. [ ] **Gate B**: adjust the runtime scripts → [Phase 3](#phase-3--runtime)
6. [ ] **Phase 3**: depth / coverage / both; confirm the shell is entered; parameter trigger matrix → `param_samples.json`
7. [ ] **Phase 4** (if needed): permission tree → patch stubs → re-run Phase 3 → [Phase 4](#phase-4--permission-tree-reconstruction)
8. [ ] **Phase 5**: merge the outputs + the report + `insert_assets` → [Phase 5](#phase-5--merge-and-report)

---

## Phase 0 — Classification

Fetch the entry HTML and **create `OUTDIR`** (do not modify the skill's `scripts/`):

- **SPA**: empty shell + `<div id=app>` + chunks → Phase 1–5
- **MPA**: SSR + `<form>`, no endpoint bundle → after Gate A:

```bash
python3 recon/spider_mpa.py <BASE_URL> <OUTDIR> [--cookie "session=..."] [--max 300] [--depth 5] [--exclude "logout|delete|destroy"]
```

Produces `forms.txt`, `links.txt`, `api_inline.txt`. If an SPA has forms ≈ 0 → switch to Phase 1.

---

## Phase 1 — Static

Follow [Scripts and Gates](#scripts-and-gates) · [Tool and Output Constraints](#tool-and-output-constraints).

```bash
python3 recon/harvest_static.py <BASE_URL> <OUTDIR>
```

The harvest parses the HTML scripts → the webpack/Vite manifest → downloads all lazy chunks → produces `js/`, `api_static.txt`, `routes.txt`, `chunkmap.txt`.

```bash
wc -l OUTDIR/api_static.txt OUTDIR/routes.txt
ls OUTDIR/js | wc -l
```

- Chunk count vs. manifest: on a 404 change the harvest and retry; never curl the chunks one by one by hand
- Too few entries in `api_static.txt` → relax the endpoint regex inside OUTDIR and re-run (see the reference)

### Phase 1b — Parameter Reverse-Engineering

The paths come from Phase 1; the parameter fields have to be reconnoitred separately. See the grep rules in [Tool and Output Constraints](#tool-and-output-constraints).

**Completion criteria**: the important interfaces can answer — field name, transport location, inferred type, whether it is required, sample values, confidence.

#### 1b.0 — Transport shape

| Shape | Where the parameters are | What to look at first in the static code |
|---|---|---|
| REST JSON | body + query | `(params\|data\|body)\s*:\s*\{` next to the path anchor |
| GraphQL | `variables` | gql templates, `$page: Int` |
| Legacy form | urlencoded | `<form>`, `FormData` |
| File upload | multipart | `FormData.append` |
| Path parameters | `/user/:id` | route table + `useParams` / `$route.params` |
| Encrypted/signed | wrapped into `sign`/`data` | Hook the arguments of the encryption function (section D of the reference) |

Output: annotate each interface with `transport: query|json|form|graphql|encrypted`.

#### 1b.1 — Anchor window expansion

Use a known path as the anchor and expand the window to find the request-building object:

```bash
grep -n '"/api/user/list"' OUTDIR/js/*.js | head -20
grep -rhoaE '.{0,120}("/api[^"]+").{0,200}' OUTDIR/js/*.js | head -20
grep -rhoaE '(params|data|body|payload)\s*:\s*\{' OUTDIR/js/*.js | head -20
```

| Wrapper layer | Parameter hints |
|---|---|
| axios instance | `data` / `params` |
| Unified request | interceptors injecting global fields |
| OpenAPI client | generated method signatures |
| React Query / SWR | the second argument of the hook |
| Vue composable | the arguments of the composable |

Type leftovers: `yup`/`zod`/rules, `Form.Item name=`, embedded Swagger.

→ `param_candidates.json`: `{ path, fields[], source: "static-callsite", confidence }`

#### 1b.2 — Binding layer

```
Form field → onFinish/handleSubmit → transform → API payload
```

| Binding source | Technique |
|---|---|
| Form submit | follow submit → transform → API |
| Table search | `getFieldsValue()` → `params` |
| Router | `:id` / `?tab=` |
| Interceptors | global `tenantId`, pagination, sign |
| Enum select | `options` → API enum values |

In DevTools, follow the call stack of `fetch`/`XHR.send` upwards to the request-building function.

#### 1b.3 — The three questions of payload building (≠ the three authentication gates of Phase 2)

| Question | What it must answer |
|---|---|
| **Assembly** | where the payload is built, traces of transforms |
| **Validation** | required, pattern, enum |
| **Transport** | path / query / body / multipart / headers |

The interceptor gate (Phase 2) also reads the globally injected fields (Authorization, `X-Tenant-Id`, sign).

#### 1b.4 — Handover to Phase 3

The candidate fields come from the static/binding layer; **required/optional/conditional dependencies** require the Phase 3 parameter matrix + diff + the Phase 5 error reverse-engineering.

---

## Phase 2 — The Three Authentication Gates

Grep in `OUTDIR/js/` (with `head`) and write the results into `config.json` (recipes in the reference):

| Gate | Question | Keywords |
|---|---|---|
| **Render gate** | How is "logged in" determined? | `isLogin`, `getToken`, Cookie/localStorage |
| **Interceptor gate** | What triggers the redirect to `/login`? | `response_code`, `errno`, axios interceptor |
| **Content gate** | Where do the menus/permissions come from? | `menu`, `permission`, `role`, `acl`, `routes` |

Never treat a localStorage key name as a credential — it has to be confirmed from a chunk or the request chain.

**Output = Gate B**: the conclusions go into `config.json`, and `OUTDIR/runtime_harvest.js` / `preload.js` have to be changed accordingly.

### Phase 2b — API Observation (optional)

Use `preload.js` inside OUTDIR to confirm the session key names, the Authorization header and nested API URLs:

| Configuration | Output |
|---|---|
| `recordDetail: true` | `__API_RECON_DETAIL__` |
| `observe.xhrHeaders: true` | header observation |
| `extractUrlsFromResponse: true` | sub-APIs inside the response |
| `observe.storageReads/cookieReads: true` | feed the results back into the config |
| `neutralizeVueRouter: true` | `__API_RECON_ROUTES__` |

Each coverage round exports: `__API_RECON_LOG__`, `__API_RECON_DETAIL__`, `__API_RECON_ROUTES__`, `__API_RECON_OBSERVE__`.

---

## Phase 3 — Runtime

Gate B must have been passed; follow [Boundaries and Prohibitions](#boundaries-and-prohibitions-must-read--crossing-them-is-out-of-scope) · the credential-free mock strategy.

`config.json` sets `"runtimeMode": "depth" | "coverage" | "both"` (template in the reference).

### Hooks and Stubs (shared by depth + coverage)

| Layer | Scope | Purpose |
|---|---|---|
| L1 precise | auth/permission/bootstrap stubs | pass the first-screen authentication |
| L2 negative correction | all JSON responses | not-logged-in code → success |
| L3 fallback | `/api` and similar endpoints not matched by L1 | empty success body to open up the UI |

- **depth**: fake auth + `forward` to rewrite the business code + `stubs`; walk through `routes` (hash/history); produces `runtime_api.json`
- **coverage**: inject `preload.js` at **document-start** (CDP `addScriptToEvaluateOnNewDocument` or a userscript)

Verification: `window.__API_RECON_PRELOAD__` exists; business paths do not fall back to `/login`.

```bash
cd recon && npm install
node runtime_harvest.js config.json
```

### 3b — Coverage Dynamic Enumeration (mandatory)

1. Main navigation/sidebar — click every item, wait 1–3s for the network
2. Tabs — `role=tab`, `.ant-tabs-tab`
3. Tables — view/edit/details of the first row
4. Toolbars — export, filter, create (**avoid irreversible deletions**)
5. After entering each module — merge the APIs/routes
6. SPA — controlled `pushState` for paths not covered by `routes.txt` (forbidden for MPA)

**Parameter trigger matrix** (mandatory): record once per operation type per module and **diff the samples**:

| Operation | Parameters that usually show up additionally |
|---|---|
| List first screen | pagination + default filters |
| Click search | keyword, filter |
| Advanced filter | more optional ones |
| Create/edit | the complete entity |
| Bulk/export/sort | `ids[]`, `exportType`, `sortField` |

**Under a stub the outbound body/headers are still real** — trust the request. Recording → `scan_raw.json`, `param_samples.json`, `api_detail.json`.

- **Vue**: `neutralizeVueRouter: true` + document-start preload
- **React**: `routes.txt` + sidebar clicks + `pushState`
- **both**: first 3a depth, then 3b coverage

---

## Phase 4 — Permission Tree Reconstruction

**Trigger**: module pages are blank / every route only returns bootstrap (such as locale) → the content gate was not passed.

| Symptom | Meaning |
|---|---|
| The shell is entered | The render gate + the interceptor gate have been passed |
| Missing sidebar entries / blank clicks | The stub shape or the permission codes are incomplete |
| Every route returns the same few APIs | `v-if permission` did not pass |
| `routes.txt` is far smaller than the bundle | It has to be completed from the auth module |

```bash
grep -rhoaE '"/api[^"]*(permission|perm|role|menu|acl)[^"]*"' OUTDIR/js/*.js | sort -u | head -30
grep -rhoaE 'userRouteAuth|getResultTree|routeMap|routeLink|menuList|authList' OUTDIR/js/*.js | head -20
```

A typical chain: `role_permissions` (flat codes) + `permissions/all` (tree) → `getResultTree` → `userRouteAuth[CODE].url`.

```bash
python3 recon/extract_route_map.py recon/js recon/
python3 recon/build_perm_tree.py recon/js recon/ --config recon/config.json
```

Intermediate outputs: `route_map.json`, `userRouteAuth.json`, `permissions_tree.json`, `*_stub.json`, `perm_codes_all.txt`.

Stub check: the outer `response_code` matches the interceptor gate; the flat codes are aligned with the tree; `routes` covers every link of `route_map`.

After updating `config.json`, **re-run Phase 3**. For large SPAs `waitUntil`, `routeTimeout` and `perRouteMs` can be tuned (see sections A3/I of the reference).

---

## Phase 5 — Merge and Report

### Output table

| File | Phase | Content |
|---|---|---|
| `js/`, `api_static.txt`, `routes.txt`, `chunkmap.txt` | 1 | Static bundles and paths |
| `param_candidates.json` | 1b | Candidate static parameter fields |
| `config.json` | 2 | The three gates + the runtime configuration |
| `runtime_api.json` | 3a | Detailed depth recording (incl. WS/SSE) |
| `param_samples.json`, `scan_raw.json`, `api_detail.json` | 3b | Multi-samples, click log, details |
| `route_map.json` etc. | 4 | Permission tree intermediate files (if executed) |
| `params_merged.json` | 5 | Merged parameter fields + confidence |
| `api_merged.txt` | 5 | `METHOD /path [params] [static\|runtime\|both]` |
| `site_map.json` | 5 | Routes, APIs, params, feature points, limitations |
| **insert_assets** | 5 | Write all service and endpoint assets into the asset inventory |

### 5b — Parameter merge

Diff `param_samples.json`; **there is no universal merge script**. The confidence rules are in J7 of the reference (high/medium/low/not yet triggered).

### 5c — Error reverse-engineering

Within the authorized scope, incomplete requests may be sent to read the 400 responses (**this is parameter recon, not vulnerability testing**): `field 'x' is required`, enum errors, etc. Watch out for the `data` wrapper, `variables` and the pre-encryption `bizData`.

The report must state: runtimeMode, the number of static/runtime APIs, the parameter confidence, the modules that were not covered, and a summary of the `CHANGES.md` relative to the reference scripts.

Suggested structure of `site_map.json`:

```json
{
  "site": "https://example.com",
  "runtimeMode": "both",
  "appType": "vue-spa",
  "routeGuardStrategy": ["nav-neutralize", "L1-auth", "L2-patch", "forward"],
  "apisFromStatic": [],
  "apisFromRuntime": [],
  "apis": [],
  "params": [{ "method": "POST", "path": "/api/user/list", "transport": "json", "fields": [] }],
  "frontendRoutes": [],
  "routesVerifiedByClick": [],
  "featuresTriggered": [],
  "limitations": ""
}
```

More fields and grep recipes are in [reference.md](reference.md).

---

## General Notes

- **Framework agnostic**: webpack/Vite/Angular use the same lazy-loading approach
- **Transport**: REST/JSON, GraphQL, WebSocket, SSE; gRPC-web is out of scope
- **SSR**: client-side fetches can be recorded; RSC/Server Actions are not completely enumerable
- **Blind spots**: JSVMP, WASM, HMAC/mTLS strong validation → static + mark the limitations
- **Parameter blind spots**: conditional linkages, hidden parameters, WASM-built payloads → "not yet triggered" / "unreachable"
- **Static is the safety net**: when the runtime is blocked, the static pass can still enumerate the endpoints

---

## Additional Resources

- Grep recipes, the `config.json` template, troubleshooting, hooks, section J on parameter reverse-engineering and the site_map template: **[reference.md](reference.md)**
- The paths of the reference scripts are listed in the table of [Scripts and Gates](#scripts-and-gates)
