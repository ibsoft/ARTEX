---
name: api-security-testing
description: Call this skill when doing API security testing on APIs already known from an interface inventory / traffic / frontend JS — contract extraction (api_contract), dual-identity comparison (auth_request), response diffing (diff_responses), and verification paths for unauthorized access / missing authorization / parameter pollution. Use when the intent involves API testing / unauthorized access / unauthenticated access / API work.
tags:
  cwe: [CWE-639, CWE-862, CWE-306, CWE-284, CWE-915]
  attack: [T1190, T1078]
  class: [api-security, idor, broken-authz, contract, differential]
---

# API Security Testing (built on the platform's three interface tools)

## How the platform tools work together

| Tool | Purpose |
|---|---|
| `api_contract` | Extract the interface contract from frontend JS / traffic (path / method / parameters / whether authorization is carried) |
| `auth_request` | Assemble an authenticated request command with **the credentials already registered on the asset** (it only assembles the command, Bash executes it) |
| `diff_responses` | Compare the structure / field differences of two responses (the criterion for unauthorized access and information leakage) |

## Workflow

1. **Build the contract inventory**: extract the interfaces with `api_contract`; when there is no frontend, fill them in manually from traffic/JS;
2. **Classify and tag**: public / requires login / requires privilege / internal (look at the response characteristics and the JS call context);
3. **Dual-identity comparison**:
   - Identity A (low privilege / no credentials) → Identity B (another account or registered credentials);
   - Request the same resource with each, use `diff_responses` to see whether the data is identical / whether fields leak;
4. **Verify four classes of flaws**:
   - Unauthorized access: no token, directly 200 + business data;
   - Horizontal unauthorized access (IDOR): A's token reads B's object;
   - Vertical unauthorized access: a low-privilege account hits a high-privilege interface (returns 200, or is only hidden by the frontend);
   - Parameter pollution / mass assignment: pass extra `role/isAdmin/tenantId/userId` and see whether they are accepted.

## Verdict criteria (for writing the report)

- **L3 evidence**: a response body difference between identities (including other people's data fields), or business data obtained without authorization;
- Only 200 with no business data → does not count as unauthorized access, at most record it as "the interface exists";
- Frontend hiding ≠ backend validation: you must confirm by calling the interface directly;
- In the `diff_responses` result, point out the specific differing fields (timestamp/ID/name etc.), do not just say "there is a difference".

## Common bypasses

- Path: `/api/v1/user/1` vs `/api/v1/user/1/` (trailing slash), case, `//`, `%2e`;
- Method: GET↔POST swap, `X-HTTP-Method-Override`, OPTIONS to probe Allow;
- Parameter location: try all three of query↔body↔header (many backends only validate one);
- Bulk/pagination: `size=1000`, `page=0`, `fields=*`, `expand=all` to get the full set;
- Signature/timestamp: parameter ordering, empty values, time-window replay (see whether the server only checks the non-empty ones).

## Traffic and evidence

- Confirm that every verification request is recorded by the MITM proxy (every HTTP request leaves a traffic ID);
- `report_finding` binds two kinds of traffic: baseline (normal request) / proof (unauthorized request);
- Take only the smallest sample of sensitive data (one record), do not pull it in bulk.

## Division of labour with recon

- Interface **discovery** belongs to `api-recon` (frontend routes/JS/parameters); this skill is responsible for the **verification** once the inventory is in hand;
- When you find a new interface / new parameter, record it with `record_fact` along the way, for later intents to reuse.
