# SRC value-oriented hunting rules (enforced experience)

> Source: the practical retrospective of the list injection.  
> Duty: make sure the common vulnerability types are all tested and no interface parameter is missed, and only push the points that really have an impact. Whether to write it and how to write it is only governed by `vuln-report-format.md`.  
> The in-site rhythm (making this target clear, the JS key extraction, the differential surfaces, the object graph with a session, the medium severity escalation chain) follows `dig-scope-workflow` §4; this file governs "what to hunt, the minimum probe of each class, how to distribute the effort (§1.1)".

---

## 1. What to hunt: real value first

Valuable = able to reach the high / critical tier: reading or writing across tenants / across users, obtaining sensitive business data without logging in, going from a low privilege to a platform administrator, an injection that produces another subject's data, a complete chain (writing across users, getting into an account, a command actually running). How to distribute the effort and which to hit first when entering a site is only governed by §1.1 below. When the matrix has an entry point, still check it off or mark it N/A, do not delete a type.

**The meaning of "administrator" (easily misread, be sure to get it right):**
- The user says to watch the "administrator" = watch whether the **official / platform-level administrator privileges** are reachable, and the privilege escalation chain
- It is **not** "the current account is a tenant ADMIN so everything it can read does not count as a vulnerability"
- A tenant ADMIN is a **springboard perspective**: use the baseline of your own tenant (such as the session total=2) to compare whether after the injection / unauthorized access it becomes massive / another tenant

### 1.1 How to distribute the effort (hit first what is more easily high / critical)

Do not delete a type, do not add a fifth core technique, **XSS is pushed just as hard as injection / SSRF / RCE**. The order of entering the site follows `dig-scope` §4; this table only governs where the effort goes first.

| Hit first | Description |
|------|------|
| Getting another person / another subject's data without logging in | A list / details / attachments that come out without logging in. **Once the unauthorized access works, swap the id (no restriction on the field name)** (`dig-scope` §4.2.3). When the file channel is open, switch to the business; do not stop at being able to upload and download |
| Authentication takeover | Sending a session / reset / rebinding / ticket swap; only getting into an account or changing a password counts (`dig-scope` §4.2.2) |
| Swapping the id (no restriction on the field name) | Without an account: once the unauthorized access works, then swap. With an account: swap while carrying the session (`dig-scope` §4.2.3). Another subject appearing counts as breaking through |
| Writing / logic with an account | Adding `role`, changing the amount / status, skipping the review, coupon / stock concurrency; watch whether the tenant identity can reach the **platform / official** administrator |
| All four core techniques hard | Inject where there is a count / echo, SSRF where a URL is fetched, XSS where there is an echo / a writable spot, RCE where there is a command / template; the injection must produce another subject's data or a stable difference |
| The JS keys | The salt, the hardcoded key, the demo account |

**Without an account:** once the unauthorized access works, swap the id (no restriction on the field name) → the authentication endpoints → the JS keys → the four core techniques on the differential surfaces (including XSS).  
**With an account:** swap the id while carrying the session (no restriction on the field name) → add a field / skip a step / the money → fire the four core techniques at those business parameters that already produced data (including XSS).  

**Still test them when there is an entry point, but do not make them the main business:** the CSRF that only harms yourself (follow it up when the write across users succeeds), being able to upload and download without a chain, the weak password on the login form.  
**The GraphQL / upload / XML / WebSocket / XXE / deserialization entries that are already in the checklist:** test them on this site or write N/A, they are just not inserted before the id swap and the takeover. You do not look for these endpoints on every site; once they are dug out you may not pretend you did not see them.

---

## 2. Do not stop halfway when you dig these out (test methods)

Whether to write it and which severity to label it with is only governed by `vuln-report-format.md`. Here it only says how to keep digging:

- The file channel is open → immediately switch to the business API, the executable / path / SSRF chain  
- The code sending interface works → follow the authentication chain: does the response carry a code, is the code bound to an account, does the reset swap the user (`dig-scope` §4.2.2)  
- The slider is passed / the password attempts work → stop at the form shell, attack the empty password, the skipped step, the reset, the rebinding  
- A DSN / configuration with only a host and no account / password → keep looking for the complete credentials; with an account / password or an AKSK, use it as a key: a dummy-value comparison proves that production accepts it, the key-identification shot must bring out an identity or a list, and then run a read-only example that does not affect production (if the first shot already brought something out, use another kind of read-only). After a person's account yields a session, run a read-only example the same way, the rating follows the format. Disproving it means treating it as no key. Stopping as soon as you copied it and handing in the report = forbidden. A phone number plus a decryption key is not treated as a key (whether to write it follows the format)  
- CORS is **not hunted** (see `cors-vuln-report-priority.md`)  
- Readable within your own job, public static content, an interface 200 with JSON → switch to across users / injection / privilege escalation  
- An id / download URL / token / internal host shows up in the response → put it into this site's queue and attack it (`dig-scope` §4.1.3)  
- **A medium severity finding is filed: escalate the chain first, then switch sites**: as long as the same object has not reached the write / across users / the takeover / the executable, follow it first (`dig-scope` §4.3)  

## 2.2 Hunting preference prohibitions (permanent)

- **Forbidden** to hunt CORS  
- **Forbidden** to pin the session effort on the unauthorized read / the isomorphic list and not touch **injection / SSRF / XSS / RCE** for days in a row (the details are in `dig-scope-workflow` §4.2.1).
- **Must** advance according to the type matrix of §3: unauthorized access, unauthorized access / IDOR (with a session it is as hard as the four core techniques, see `dig-scope` §4.2.3), injection, SSRF, the RCE chain, credential leaks, weak passwords (the bare default passwords of middleware; **a weak password on the login form is not a must-do**, see `dig-scope` §4.1.1; **the demo account in the JS / on the page counts as a key**), sensitive paths, XSS, upload, traversal, CSRF, privilege escalation, logic, **authentication / arbitrary login / takeover** (see `dig-scope` §4.2.2) — **every kind must be hunted** (the union with `dig-scope-workflow` §4.2; **CORS is not included**).
- After a batch of unauthorized reads comes out → **immediately** run the §3 injection parameter table + the SSRF URL parameters + the XSS echo / storage + the RCE sink on the same batch of interfaces (see dig-scope §4.2.1, fired on the differential surfaces); finishing the unauthorized write and then switching sites with zero payloads for the four core techniques is forbidden.
- After there is a session, only spraying `'` is forbidden: the object graph / swapping the id / adding a field / skipping a step, per `dig-scope` §4.2.3.

---

## 3. Test it all: the type matrix (go through it at least once per round)

For the interface checklist of the current target, check off by type, **you cannot only test the information leaks**.  
The order of entering the site follows `dig-scope-workflow` §4 (first make this target clear, then extract the keys, build the checklist, and only then test; when the round is done, switch sites).  

| Type | Probe requirement (when there is an entry point, finish it; when there is none, N/A + the reason) |
|------|----------|
| Unauthorized access | The key read / write with `credentials:omit`. Once it works, swap the id (see the row below) |
| Unauthorized access / IDOR | **When there is an entry point, finish it.** Without an account: once the unauthorized access works, swap the id. With an account: baseline → neighbouring id / an id copied from the response / `0` / `-1` / empty → the attachment export, see `dig-scope` §4.2.3. Do not stop working for a second id. |
| Injection | An endpoint where you can see the count change, the content change, or that fetches a URL: test **every** query / filter / sort / keyword parameter above (baseline → probe → difference, the details are in §4). Only "please log in" with no business field → the whole section is N/A, do not throw `'` at them one by one. An empty list / an error / a timeout is not a "please log in", the comparison is in `dig-scope` §4.1.2; if there is no difference, stop. **Choose the probe by the stack**: JSON/Mongo → the operators; the search box → ES or a list OR+total; Java → HQL/SpEL; a template → SSTI; the SQL surface still goes through `'` / boolean / time delay / the WAF encoding. When it is blocked, change the position (query/json/header/path). The username / password box is not a business parameter; a `tenant` / `corpId` / `moduleId` on the login interface is tested when it exists (`dig-scope` §4.1.1). |
| SSRF | All the URL / callback / webhook / file / fetch / import / preview / proxy parameters: the intranet / the metadata / the exfiltration |
| RCE / code execution chain | Follow the sinks such as command / expression / template / deserialization / dangerous upload until the execution or the disproof |
| Credential / key leak | After copying a token / AKSK / private key / connection string: a dummy-value comparison, the key-identification shot must bring out an identity or a list, and then run a read-only example that does not affect production. When a person's login into the backend yields a session, the rating follows the format. Placeholder / expired / true and false in the same sentence, an unreachable key verification endpoint, a phone number plus a decryption key → N/A (do not write it, the format decides) |
| Weak password / default password | The bare default passwords of middleware / components are recognizable at a glance; attack until you really get into a session. A weak password on the login form is not a must-do (`dig-scope` §4.1.1). **Use the demo account or the test tenant hardcoded in the JS / on the page as a key.** |
| Sensitive paths | Swagger / Actuator / debug / heapdump / env and the like; whether there are keys, keep digging |
| XSS | Reflected (echo the parameter back with a tag / an event) + stored (a writable spot and then read it back); combine it with whether it is readable without logging in |
| Upload | Type bypass, the path, the executable / SSRF chain; do not stop at being able to upload and download |
| Traversal | fileKey/path/filename |
| CSRF / authorization parameters | No ctoken / a bad ctoken + the Cookie attributes; whether the write operation succeeds |
| Privilege escalation / logic | **When there is an entry point, finish it, the density matches the injection.** On the write interface add `role` / `isAdmin` / `amount` / `status` / `vip` (only change what can be changed back); skip a step in a multi-step flow; make the money / coupon / stock smaller, negative, a decimal; if you see a claim / review, fire one concurrent shot. Without such an endpoint → N/A. With a session see `dig-scope` §4.2.3. |
| Authentication / arbitrary login / takeover | When the checklist has session sending / reset / rebinding / ticket swap / 2FA → finish them per `dig-scope` §4.2.2. The username / password box is not one of the four core techniques |
| CORS | **N/A · not hunted** |
| The other on-site surfaces | The on-site surfaces that the matrix does not name are still tested; the authentication endpoints follow the row above |

---

## 4. Interfaces and parameters: no field may be missed

1. Open the real page → capture the **complete** request (query + body)
2. List all the filter / id fields, **the short enum fields must be tested too** (such as `vote`, `answerType`, `status`)
3. On the endpoints with a differential surface, the minimum matrix for every filter parameter (the endpoints that only return "please log in" are not in this list; the username / password box is not a business parameter, see §3 and `dig-scope` §4.1.1):
   - A normal value / empty / an illegal value
   - Choose the probe by the stack: the SQL surface `'` / boolean; the JSON surface the operators; the search box ES/OR+total; Java HQL/SpEL; a template SSTI
   - Time delay (by the database type)
   - The WAF encoding: `%0a` `%0d` double writing comments case mixing; **and change the position** (query / json / header / path)
4. **The difference is hard evidence**: the baseline total / count of your own tenant vs the total / the other subject's fields after the payload

**Lesson example (a list filter field):**
- `vote`: the user reports that there is an injection; it currently returns 405 more often, it may already be fixed, but it must still be regression tested
- `keyword=1%0aor%0a1`: the WAF can be bypassed, the total goes from 2 → to the tens of millions, the cross-tenant metadata → **a real SRC finding**
- The reason it was missed: only checking "whether there is data", without doing the "all-parameter injection matrix"

---

## 5. Execution rhythm

1. **The assets are complete**: the domains, the login state, the menu routes, the APIs extracted from the JS (including the salt / the encrypted id / the hidden routes / the demo account), the real request parameter table; the id / url in the response are added to the checklist  
2. **Value ordering**: per §1.1 put the effort first on the other subject without logging in / the authentication takeover / the id swap / the four core techniques (including XSS); the information leak comes last and is stated in a downgraded way  
3. **Sweep all the types + all the parameters** (the differential surfaces first); a new interface is tested as soon as it enters the queue; with a session do the object graph first and only then spray the parameters; the CSRF / being able to upload and download / the weak password on the login form are not the main business  
4. **Keep only the reviewable evidence** (the requests, the difference tables, the key fields); do not pile up meaningless "gains"  
5. When you break through, file it to disk per `vuln-report-format`; for a medium severity on the same object, escalate the chain first; dig does not replace the body

---

## 6. Self-check (before delivering the conclusion)

- [ ] On the endpoints with a differential surface, was the injection / unauthorized access difference done for every filter parameter? Were the endpoints that only return "please log in" sprayed by mistake?  
- [ ] Was the unauthorized access tested with omit (the business interfaces)?  
- [ ] Was the cross-tenant / other user tested (not only what the tenant ADMIN of your own tenant can read)? Was a single id tried with the id from the response / the list instead of giving up?  
- [ ] With a session, were the object graph / the id swap / adding a field / skipping a step attacked (`dig-scope` §4.2.3)?  
- [ ] Was the upload followed to the executable / SSRF / business unauthorized access, not stopping at being able to upload and download?  
- [ ] After the code sending / the slider, was the authentication chain attacked per `dig-scope` §4.2.2?  
- [ ] Was the "administrator" misjudged as "within the permissions it does not count as a vulnerability"?  
- [ ] After the WAF 405, did you change the encoding / the parameter position and try again? Was the probe chosen by the stack for the injection?  
- [ ] **Was CORS hunted by mistake?** (it is not hunted)
- [ ] **Did this round favour one class and only hunt the unauthorized read?** Was every path sprayed with `'` to tick off the four core techniques?  
- [ ] **Injection**: were the query / filter parameters with a differential surface done with baseline + probe + difference?  
- [ ] **SSRF / XSS / RCE**: were the URL-type parameters, the echo / storage spots and the exec-type sinks really attacked, or N/A + the reason? Were there days in a row with nothing?  
- [ ] When a medium severity was filed on the same object, was the chain escalated first? Did the leads from the response enter the checklist?  
- [ ] Were the copied credentials verified with a dummy value, did the key-identification shot bring out an identity or a list, and is there a read-only example that does not affect production? Was a phone number plus a decryption key written up as a vulnerability? After getting into an account with a person's account, is there a read-only example?  

---

## 7. In one sentence

**Test all the types and all the parameters; distribute the effort per §1.1 and hit first what is more easily high / critical (the other subject without logging in / the takeover / the id swap / the four core techniques including XSS); fire the four core techniques on the differential surfaces and choose the probe by the stack; with a session the unauthorized access / logic is just as hard as the four core techniques; tick off the authentication endpoints per `dig-scope` §4.2.2; CORS is not hunted; use the baseline difference to prove the cross-tenant access / the injection. A medium severity escalates the chain first. Whether to write it is only governed by `vuln-report-format`.**
