# Threat modeling worksheet

> Copy it into the task notes/`record_fact` and fill it in as needed. Do not leave vague descriptions; every abuse case must be convertible
> into one verification intent with success criteria.

## A. System

| Item | Content |
|---|---|
| Business goal |  |
| Users/roles | Anonymous / ordinary user / paying / merchant / agent / administrator / internal / third party |
| Core assets | Domain / IP / service / API / backend / cloud resource / mobile client / models and prompts |
| Key data | PII / payment / orders / credentials / logs / configuration |
| Funds/permissions | where the money is, who can move it, the withdrawal/settlement rules |
| Third parties | payment, SMS, KYC, cloud, CDN, MCP/plugins, open-source dependencies |

## B. Trust boundaries

| Boundary | What crosses it | Existing controls | Possible gaps |
|---|---|---|---|
| Browser → API | identity/parameters/files | authorization, WAF, CSRF | unauthorized access, parameter tampering, upload |
| API → DB | queries/tenants | ORM, tenant filtering | injection, cross-tenant |
| Service → third party | callbacks/credentials | signing, whitelist | callback forgery, key leak |
| User → administrator | roles/backend | RBAC, separate backend | vertical unauthorized access, backend exposure |
| Tenant → tenant | tenant_id | row-level isolation | IDOR, mass assignment |
| Development/test → production | configuration/data | network isolation, credentials | test environment leak, weak passwords |
| Agent → tool/external content | instructions/data | tool whitelist, prompts | prompt injection, tool privilege abuse, data exfiltration |

## C. Abuse cases

| # | Role | Scenario (who for what) | Path (abstract) | Impact | Likelihood 1-5 | Evidence cost 1-5 | Priority | Verification tool | Status |
|---|---|---|---|---|---|---|---|---|---|
| 1 |  |  |  |  |  |  | P0/P1/P2 |  | to verify/verified/excluded |
| 2 |  |  |  |  |  |  |  |  |  |
| 3 |  |  |  |  |  |  |  |  |  |

Priority ≈ impact × likelihood ÷ evidence cost; high impact, low barrier, easy to verify comes first.

## D. Turn into intents

For each P0/P1 write:

```
Verify whether <role> can, under <prerequisites>, cause <impact> through <path>;
Success criteria: <observable result>;
Evidence: <request/response/screenshot/traffic>;
Prerequisites: <account/environment/dependency>;
Failure criteria: <what counts as the control being effective>.
```

## E. Excluded/to be confirmed

| Item | Reason | Next step |
|---|---|---|
| Not enough data |  |  |
| The customer has to provide a test environment |  |  |
| Depends on third party/production limits |  |  |
| Not enough information |  | complete the recon first |
