---
name: threat-modeling
description: Threat modeling methodology for the early phase of a task. Invoke it when test priorities have to be derived from assets/trust boundaries/attack surface/abuse cases, or when the planner has to decide where to start and which risks are worth the investment.
tags:
  cwe: [CWE-1053, CWE-693]
  attack: [TA0043, TA0001]
  class: [threat-modeling, planning, architecture, abuse-case, prioritization]
---

# Threat modeling (early task · lightweight version)

> The goal is not to produce a pretty document, but to let the planner answer three questions before starting:
> **what the system is, where it can be abused, which one to verify first**.

## 1. When to use it

- a new task/new asset domain has just started and there is only a domain name, a business description or one architecture diagram;
- a batch of APIs/assets has been obtained and it is unknown what to test first;
- the business side gave a feature list (registration, payment, upload, invitation, backend, API);
- a "vulnerability list" has to be upgraded into "attack paths/abuse cases";
- before a retest, judge whether the coverage of the previous round was reasonable.

**Not applicable**: there is already a clear single vulnerability target (go straight to `vuln-hunting`/`web-attack-methods`);
pure asset discovery (`attack-surface-recon`); pure interface unauthorized access (`api-security-testing`).

## 2. The four-step method

### Step 1: System and assets

Fill this in with `graph_overview` + the task description + `list_assets`:

- Business goal: who uses it, what problem it solves, where the money/data/permissions are;
- Assets: domains, IPs, services, APIs, backends, third-party dependencies, cloud resources, mobile apps/mini programs;
- Roles: anonymous, ordinary user, paying user, merchant, agent, administrator, internal employee, third party;
- Data: PII, payment, orders, credentials, logs, configuration, models/prompts;
- Trust boundaries: browser↔API, API↔DB, service↔third party, tenant↔tenant, user↔administrator,
  development/test↔production, Agent↔tool/external content.

### Step 2: Abuse cases

Do not just list "vulnerability types", write them as "who, for what benefit/damage, uses which path". Four categories:

| Category | Question | Example |
|---|---|---|
| Traditional security (STRIDE) | spoofing/tampering/repudiation/information disclosure/denial of service/privilege escalation | unauthorized read of orders, JWT forgery, SSRF against the metadata |
| Business abuse | rules/processes/incentives are exploited in bulk | coupon arbitrage, refund fraud, review farming, account farms |
| Supply chain/dependencies | third party, CI/CD, artifacts, MCP/plugins | dependency poisoning, build credentials, malicious MCP tools |
| AI/Agent | prompt injection, tool privilege abuse, data exfiltration, automation abuse | indirect prompt injection, an Agent calling a high-privilege tool, RAG unauthorized access |

Write each abuse case as: **role → prerequisites → path/steps (abstract) → impact → observable signal**.

### Step 3: Prioritization

Score on three dimensions (1–5):

- **Impact**: money/data/permissions/availability/compliance;
- **Likelihood**: how easily the prerequisites are met (anonymous > requires login > requires internal privileges);
- **Evidence cost**: how much time/resources the verification needs (low = first).

Priority ≈ impact × likelihood ÷ evidence cost. Do the "high impact, low barrier, easy to verify" scenarios first;
for the "high impact but hard to verify" ones, write a fact marking the assumption first, and dispatch the intent once the assets/credentials are in place.

### Step 4: Turn into intents

Turn each prioritised scenario into one executable intent (`add_intent`), with the summary written as:

```
Verify whether <role> can, under <prerequisites>, cause <impact> through <path>;
Success criteria: <observable result>; Evidence: <request/response/screenshot>; Prerequisites: <account/environment/dependency>
```

Do not write "test XX" as an intent; it must have success criteria and evidence requirements.

## 3. Output template (write into `record_fact` or the task summary)

```markdown
## System
- Business/users/assets:
- Trust boundaries:
- Key data/funds/permissions:

## Abuse cases (by priority)
| # | Role | Scenario | Impact | Likelihood | Evidence cost | Priority | Verification tool |
|---|---|---|---|---|---|---|---|
| 1 | Anonymous | ... | High | High | Low | P0 | http_request |

## Excluded/to be confirmed
- Not enough data:
- Needs confirmation:
- Depends on third party/environment limits:
```

## 4. Platform tools

| Purpose | Tool |
|---|---|
| See the global assets/graph/coverage | `graph_overview`, `list_assets`, `list_untested_assets` |
| Complete the scope | `add_task_scope` (add to the task scope) |
| Record assumptions/conclusions | `record_fact` (write negative results too) |
| Derive verification intents | `add_intent` (with success criteria/evidence requirements) |
| Look up historical approaches | `kb_search` (business fraud/payment/API/cloud etc.) |
| Asset attribution | the registration/certificate/whois methods of `attack-surface-recon` |

## 5. Common mistakes

- treating a "vulnerability type list" as a threat model: no role, no path, no impact;
- listing only external attacks and ignoring internal/third party/supply chain/Agent;
- not drawing the trust boundaries: taking "after login" as one boundary, when in reality there are also tenant/role/service boundaries;
- looking only at impact in the priority and not at evidence cost, which leaves the task stuck on an expensive direction;
- writing assumptions as conclusions: an unverified scenario can only be written as a fact (inferred), it cannot be report_finding.

## 7. References

- `references/worksheet.md`: a fillable asset/boundary/abuse case/priority table.
- Related skills: `attack-surface-recon` (assets), `vuln-hunting` (vulnerabilities),
  `api-security-testing` (interfaces), `payment-security` (payment), `business-fraud-testing` (business abuse).
