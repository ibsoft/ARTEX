# JS Reverse Engineering Guide for API Hunting

> Mandatory step on entering a site, see `dig-scope` §4.1: **do not extract only `/api/` paths**. Salt, ciphertext id public keys, hidden/admin routes, hardcoded demo accounts — if they exist put them on the list, if not write "none". Demo accounts are keys, not a login-form wordlist.

## Use cases

- The page's API has encrypted parameters, so it cannot be replayed directly with curl
- Hidden API endpoints must be discovered from the front-end JS
- The signature/token generation logic must be understood in order to construct arbitrary requests
- hidden/admin entries in the route table, webpack async chunks, hardcoded demo accounts / test tenants

---

## Workflow 1: Endpoint discovery

### 1. Inspect network requests

Use the js-reverse MCP tools (when the browser already has the target page open):

```
Action: list_network_requests()
Filter: resourceTypes=["xhr", "fetch"]
Watch: endpoints carrying user data (/user/, /api/, /order/, /account/)
```

### 2. Batch-extract endpoints from the JS source

```javascript
// Run inside evaluate_script to extract every XHR path of the page
() => {
  const scripts = Array.from(document.querySelectorAll('script[src]'))
    .map(s => s.src);
  return scripts;
}
```

```bash
# Download all JS files, grep the endpoint paths
for url in $(cat js_files.txt); do
  curl -s "$url" | grep -oP '"(/api/[^"]+)"' | tr -d '"'
done | sort -u > discovered_apis.txt

# Keyword search
grep -E "(userId|uid|token|sign|order|payment)" discovered_apis.txt
```

### 3. Search with search_in_sources

```
search_in_sources("userId")          // find user-ID related endpoints
search_in_sources("/api/")           // find all API paths
search_in_sources("Authorization")   // find where the token is set
search_in_sources("signature")       // find the signature parameter
```

---

## Workflow 2: Encrypted parameter analysis

For requests that carry encrypted parameters such as `sign`/`_token`/`x-sign`.

### Step 1: Locate with an XHR breakpoint

```
1. break_on_xhr("/api/target-endpoint")
2. Trigger the matching action on the page
3. After execution pauses: get_paused_info()
4. Inspect the call stack and find the function that sets the encrypted parameter
```

### Step 2: Analyse the call stack

```
get_paused_info() returns something like:
  Frame 0: setRequestHeader (XMLHttpRequest)
  Frame 1: signRequest (utils.js:342)     ← focus here
  Frame 2: sendApiRequest (api.js:89)
  Frame 3: onClick (page.js:234)
```

Once you land on Frame 1, read the source:

```
get_script_source(url="utils.js", startLine=335, endLine=355)
```

### Step 3: Extract the signature logic

Common signature algorithm patterns:

```javascript
// Pattern 1: sorted parameters + MD5
function signRequest(params) {
  const sorted = Object.keys(params).sort().map(k => `${k}=${params[k]}`).join('&');
  return md5(sorted + SECRET_KEY);
}

// Pattern 2: timestamp + nonce + HMAC
function sign(data) {
  const ts = Date.now();
  const nonce = Math.random().toString(36).substr(2);
  return hmacSha256(ts + nonce + JSON.stringify(data), APP_SECRET);
}

// Pattern 3: fixed salt concatenation
const sign = md5(userId + ':' + timestamp + ':' + SALT);
```

### Step 4: Run the signature function in the browser

```javascript
// evaluate_script calls the signature function of the page directly
() => {
  // if the function is in the global scope
  return window.signRequest({userId: "victim_id", action: "getInfo"});
}
```

### Step 5: Reproduce the signature in Python

```python
import hashlib
import hmac
import time
import random
import string

# MD5 signature reproduction
def sign_request(params: dict, secret_key: str) -> str:
    sorted_str = '&'.join(f"{k}={params[k]}" for k in sorted(params.keys()))
    return hashlib.md5((sorted_str + secret_key).encode()).hexdigest()

# HMAC-SHA256 signature reproduction
def sign_hmac(data: str, app_secret: str) -> str:
    ts = str(int(time.time() * 1000))
    nonce = ''.join(random.choices(string.ascii_lowercase, k=8))
    msg = ts + nonce + data
    return hmac.new(app_secret.encode(), msg.encode(), hashlib.sha256).hexdigest()

# Verify: the Python result must match the browser JS execution result
```

---

## Workflow 3: Hidden endpoint discovery

### Extract from Webpack chunks

```bash
# Find the chunk files
curl -s "https://target.com" | grep -oP 'chunk\.[a-z0-9]+\.js'

# Download all chunks
for chunk in $(curl -s "https://target.com" | grep -oP '"/static/js/[^"]+\.js"' | tr -d '"'); do
  curl -s "https://target.com$chunk" >> all_js.txt
done

# Extract the paths
grep -oP '"(/[a-z]+){1,5}"' all_js.txt | sort -u | grep -v node_modules
```

### Extract from the route configuration

```bash
# Vue/React route configuration
grep -oP 'path:\s*["\x27][^"'\'']+' all_js.txt
grep -oP '"route":\s*["\x27][^"'\'']+' all_js.txt

# Axios base URL
grep -oP 'baseURL:\s*["\x27][^"'\'']+' all_js.txt
grep -oP 'BASE_API\s*=\s*["\x27][^"'\'']+' all_js.txt
```

---

## Workflow 4: API parameter enumeration

Once the endpoints are found, enumerate their parameters to look for unauthorized access / injection points:

```python
import requests

# Test the discovered endpoints one by one
discovered_apis = [
    "/api/v1/user/info",
    "/api/v1/order/list",
    "/api/v2/account/profile",
]

session = requests.Session()
session.headers.update({"Authorization": "Bearer YOUR_TOKEN"})

for api in discovered_apis:
    r = session.get(f"https://target.com{api}")
    print(f"[{r.status_code}] {api} - {len(r.text)} bytes")
    if r.status_code == 200:
        # Record the ID fields in the response, used for the later unauthorized access tests
        data = r.json()
        print(f"  response fields: {list(data.keys()) if isinstance(data, dict) else 'array'}")
```
