# 10 · Automated auditing

## Pipeline

```
Collection (main package + all subpackages) → safe extraction / decompilation → quality gate
→ static extraction (routes / interfaces / secrets / cloud environment / signing / web-view / plugins)
→ AST / taint → LLM semantic review (sharding, evidence first)
→ dynamic auth matrix → manual review → evidence / report
```

## Static extraction rules

```python
PATTERNS = {
  "url":        r"https?://[^\s\"'<>]+",
  "api_path":   r"[\"'](/[a-zA-Z0-9_\-/{}.:]+)[\"']",
  "wx_request": r"wx\.(?:request|uploadFile|downloadFile|connectSocket)\s*\(\s*\{[^}]*url\s*:\s*[\"']([^\"']+)",
  "cloud_fn":   r"wx\.cloud\.callFunction\s*\(\s*\{[^}]*name\s*:\s*[\"']([^\"']+)",
  "cloud_env":  r"env\s*:\s*[\"']([a-zA-Z0-9\-]+)[\"']",
  "secret":     r"(?i)(appsecret|accesskey|secretkey|api[_-]?key|mch[_-]?key|aes[_-]?key|private[_-]?key)\s*[:=]\s*[\"'][^\"']{8,}",
  "jwt":        r"eyJ[A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+",
  "sign":       r"(?i)(sign|signature|hmac|md5|sha1|sha256)\s*[:=]",
}
```

- Add an entropy check for the secrets (Shannon ≥4.0 and length ≥20) and judge by the context.
- The interface extraction has to handle string concatenation, template strings and constant folding; a pure regex has false negatives.
- The wrapper layer: `request.get('/api')` and `request({url})` in `request.js/http.js/api.js`.
- The `baseURL/apiHost/globalData.baseUrl/config.js` constants are extracted separately and then concatenated with the paths.

## AST / taint

- Parse `app-service.js` with `@babel/parser` + `@babel/traverse` (or acorn / esprima).
- Sources: `options.query`, `event.detail`, `wx.getStorageSync`, `wx.getUserProfile`, `this.data`.
- Sinks: `wx.request`, `wx.uploadFile`, `wx.cloud.callFunction`, `web-view src`, `wx.navigateTo`, `wx.setStorage`, `eval`.
- Watch for: url concatenation, data coming straight from a source, whether the sign covers all the parameters, a hardcoded token.
- Page routes: whether the options of `Page({onLoad(options)})` flow into a sink (a CPRF lead).

## LLM layering

- The scripts scan everything to guarantee rule coverage; the LLM only does the semantic review / false-positive filtering / context correlation.
- Shard by file / function; each shard outputs JSON: `{file,line,type,confidence,evidence,missing_evidence}`.
- Evidence first: without a request / response / code line number it does not count as confirmed; distinguish `hypothesis/confirmed/rejected/blocked`.
- Never send code containing PII / secrets to an external LLM; prefer a local model or masking.

## Dynamic auth matrix

- Extract the routes from `app.json`, visit every page with CDP / automation and record all the requests.
- 4 states per request: no credentials, a real ID + an empty token, a real ID + a fake token, a random ID.
- Response classification: missing authentication, horizontal unauthorized access, vertical unauthorized access, cross-tenant, 404, public resource.
- Tools: Burp AuthMatrix/Authz, a mitmproxy script, Playwright/CDP.

## Signature restoration flow

1. Search the decompiled JS for `sign/signature/hmac/md5/sha`, `CryptoJS`, `encrypt`.
2. Find the definition of the signing function: the parameter list, the sorting, the concatenation, the timestamp, the random number, the key.
3. Verify by subtraction: remove one parameter and see whether the signature is still accepted; change the body without recomputing and see whether it passes.
4. Reproduce the signature locally with Python / Node; compare it with a real request.
5. Modify the packet and replay: change the business parameters → recompute the signature → send.
6. Record: the algorithm, the parameter order, the source of the key (hardcoded / delivered by an interface), the timestamp window.

## Deobfuscation

| Tool | Applicable to | License | Caution |
|---|---|---|---|
| webcrack | obfuscator.io, webpack/browserify | MIT | Isolated environment |
| synchrony | javascript-obfuscator | GPL | Old versions may fail |
| restringer | obfuscator.io | MIT | Some modules use eval |
| decode-js | jsjiami v6/v7, sojson | GPL | It evaluates code, the input must be purely obfuscated code |
| In-house Babel AST | String arrays / constant folding | — | The most controllable |

Principle: deobfuscation executes untrusted code, it must run in a container without network and without credentials; keep the original files; mark the artifacts as "machine-restored".

## Obfuscation detection

```python
obf = bool(re.search(r'_0x[0-9a-f]{4,6}', js)) and (
    'while (!![])' in js or 'debugger' in js or
    'constructor("return this")' in js
)
```

## Hardening / new templates

- `__wxCodeSpace__`/`batchAddCompiledTemplate`: the traditional WXML tools fail / produce placeholders; mark it `partial`, prefer the dynamic approach.
- JSVMP/WASM/SM4: the static restoration is limited; dynamic hooks / LLM help; the report marks the hardening level.
- `.wasm.br`: brotli decompression; analysis with wabt/Ghidra/wasmtime.
