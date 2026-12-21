---
name: source-code-hunting
description: "Invoke this skill when the target's source code/repository has been obtained (white box or leaked source) for a code audit — dangerous sink location, framework pattern recognition, git history mining, dependency CVEs, semgrep/gitleaks usage and the verification path from code to exploitability."
tags:
  cwe: [CWE-89, CWE-78, CWE-502, CWE-22, CWE-798, CWE-287]
  attack: [T1552.001, T1213]
  class: [whitebox, code-audit, sast, secrets]
---

# Source audit methodology

## Do these three things first (10x faster than reading line by line)

1. **Survey the whole repository**: language/framework/entry files/route table/dependency manifest (pom.xml/package.json/go.mod/requirements.txt);
2. **Find secrets**: `gitleaks detect --source . -v`, `semgrep --config p/secrets`; `.env`/config/hardcoded AK;
3. **git history**: `git log --oneline --all | head -50`, `git log -p -- .env` (keys that were deleted and committed again are still in the history).

## Sink-driven audit (find the inputs backwards from the dangerous functions)

| Type | Language | sink keywords |
|---|---|---|
| SQLi | Java/PHP/Py/Go | `Statement.execute*`, `${}` concatenation, `db.Raw`, `cursor.execute(f`" |
| Command injection | All | `Runtime.exec`, `ProcessBuilder`, `os.system`, `subprocess(...,shell=True)`, `exec.Command("sh","-c"` |
| Deserialization | Java | `ObjectInputStream`, `readObject`, Fastjson `JSON.parse*`, XStream |
| SSRF | All | `http.Get(req.Param`, `requests.get(`, `urllib`, `new URL(input)` |
| File | All | `../` concatenation, `os.path.join(base, user)`, `FileInputStream(user)`, `sendFile` |
| Template injection | Java/Py | `Template.process`, `render_template_string`, `new Template(input)` |
| Unauthorized access | All | querying the database directly with the request id (no owner check), `findById(param)` without comparing against the current user |

## Framework patterns (common in China)

- RuoYi: missing `@PreAuthorize`, `/common/download?fileName=` (path traversal), SQL injection in the `gen` module;
- Spring Boot: `@RequestMapping` wildcards, exposed Actuator, SpEL injection points (`#{...}`);
- ThinkPHP: `input()` going straight into `whereRaw`, `invokeFunction`, LFI through the multi-language `lang` parameter;
- JeecgBoot: `/jmreport/*`, Freemarker template injection, `queryTableData` SQL;
- Laravel: `unserialize`, exposed `.env`, `Debugbar`;
- Django: `raw()`/`extra()`, `mark_safe`, `DEBUG=True`.

## From code to exploitability

1. Confirm the entry point is reachable (do the routes/auth filters block it);
2. Confirm the parameter is controllable (who passes it in, whether there is validation);
3. Start the service locally to verify, or build a request identical to production (use `http_probe`/curl against the real target);
4. Code-level evidence + actual echo = high confidence; code inference only → at most medium and note "code audit, not verified".

## semgrep / dependencies

- `semgrep --config auto .` for a quick win, focus on the high confidence items;
- Dependencies: `mvn dependency:tree`/`npm audit`/`gosum` + `search_vulns` to match the versions;
- A dependency hit also needs behavior verification (version match ≠ vulnerability).

## Output

- Write a fact for every candidate: file:line, sink, input source, reachability, verification status;
- After confirmation, attach the code snippet + the actual request/response to the evidence of report_finding;
- Remediation advice down to the function level (parameterization/whitelist/encoding).
