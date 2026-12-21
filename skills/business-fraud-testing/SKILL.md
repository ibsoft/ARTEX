---
name: business-fraud-testing
description: Business fraud and platform abuse testing methodology for the black/gray industry. Call this skill when you need to verify whether registration / marketing / transaction / refund / review / KYC flows can be abused through bulk accounts, device or IP rotation, AI-fabricated documents, or rule arbitrage.
tags:
  cwe: [CWE-840, CWE-841, CWE-362, CWE-472, CWE-639, CWE-799]
  attack: [T1078, T1190, T1595]
  class: [business-fraud, abuse, logic, anti-fraud, evidence]
---

# Black/gray industry business fraud and platform abuse testing

> This skill turns the black/gray industry's experience of "how to turn legitimate business
> into an arbitrage / fraud channel" into executable verification checklists and criteria.

## 1. When to use / when not to apply

**Applicable** (business security assessment, business logic and abuse scenarios in crowdsourced testing / SRC):

- E-commerce / local life / travel / ticketing: newcomer gifts, coupons, spend-threshold discounts, points, purchase limits, flash sales, refunds, chargebacks.
- Finance / payments / subscriptions: trials, memberships, stored value, gift cards, cashback commissions, withdrawals, KYC.
- Social / content / live streaming: registration, invitations, reviews, ratings, voting, leaderboards, reports, content rebates.
- When the task objective shows clues such as "coupon farming / order brushing / arbitrage / bulk registration / account farms / SMS receiving platforms / proxy IPs / device group control / AI-fabricated documents /
  refund fraud / chargebacks / traffic fraud".

**Not applicable (route to another skill)**:

| Scenario | Use |
|---|---|
| Ordinary unauthorized access / IDOR / missing authorization / parameter pollution | `api-security-testing` |
| Purely technical verification of payment amounts / callbacks / state machines / races | `payment-security` |
| Unknown vulnerability hunting, races, general state-machine methodology | `vuln-hunting` |
| The target itself is black/gray infrastructure such as gambling / fraud / SMS receiving / money running | `blackgray-hunting` (different takedown / forensics posture) |
| Full flow and report acceptance for ordinary SRC | `src-hunting` / `src-acceptance` |

This skill only adds the layer of "**how the black/gray industry turns business rules into profit**"; specific interface unauthorized access, payment callbacks and
cloud / middleware issues are not repeated here.

## 2. Black/gray industry view: how one abuse is organized

Break one business fraud into seven stages (following the staged approach of the MITRE CTID Fraud Matrix / FraudFlow,
used only as an analysis framework):

```
Intelligence / recon → Resource preparation → Identity / account → Entry point → Evasion → Abuse → Monetization
```

| Stage | Problem the black/gray industry has to solve | Control the test must verify |
|---|---|---|
| Intelligence / recon | Campaign rules, interfaces, risk-control trigger points, settlement cycles | Whether the rules can be enumerated or inferred; whether error messages leak the risk-control logic |
| Resource preparation | Phone numbers, devices, proxy IPs, accounts, payment instruments, identity documents | Whether resource reuse is linked (device / phone number / payment / address) |
| Identity / account | Bulk registration, account farming, real-name verification, account trading | Whether the registration / login / real-name / recovery chain can be run in bulk or taken over |
| Entry points | Registration, coupon claim, order placement, review, withdrawal, customer service | Whether entry points have eligibility checks, rate limiting, idempotency and state machines |
| Evasion | Device fingerprint, captcha, IP reputation, behavior detection | Whether risk-control coverage can be bypassed through environment changes or synthetic materials |
| Abuse | Arbitrage, order brushing, fake transactions, malicious refunds, forged materials | Whether business rules are validated only on the frontend / at a single point |
| Monetization | Reselling benefits, proxy ordering, money running, chargebacks, withdrawals | Whether the flow of funds / entitlements has limits, attribution and audit |

Two kinds of actors:

- **Machine cheating**: protocol-level direct requests, scripts / RPA, emulators / cloud phones, device group control. Characteristics: high speed,
  high resource reuse, regular behavior sequences; during testing focus on rate limiting, device / protocol fingerprinting and idempotency.
- **Real-person crowdsourcing**: real accounts / devices complete registration, reviews, order brushing and proxy ordering. Characteristics: a single account looks normal,
  but the **relationships** (device, address, payment, social) cluster; during testing focus on graph / linkage controls,
  not on single-request characteristics.

**Cost/benefit view**: whether it is worth doing for the black/gray industry depends on profit − (account / number / proxy / device / labor cost +
ban risk). The test report must state "how low the missing control pushes the cost", not just "coupons can be claimed repeatedly".

## 3. Scenario matrix (details in `references/scenarios.md`)

| Group | Typical abuse | Verify first |
|---|---|---|
| Registration / login / invitation | Bulk registration, SMS receiving, account farms, self-invitation, account takeover | Phone number / device / payment / address linkage; captcha reuse; recovery / rebinding state machine |
| Marketing / entitlements | Newcomer gifts, coupon stacking, spend-threshold order splitting, points / check-in, purchase limits / flash sales, trials | Uniqueness of eligibility; mutual exclusion / stacking rules; entitlement recovery after cancel / refund; concurrency |
| Transaction / refund | Price / quantity / currency tampering, discount allocation, callback replay, stored value / gift card double spend, chargeback | Server-side amount validation; idempotency; balance / stock atomicity; consistency between refund and entitlement |
| Content / review | Review cashback, AI-fabricated order posts, score / leaderboard brushing, malicious reports / complaints | Binding reviews to real orders; behavior rate limiting; graph clustering; ticket abuse caps |
| KYC / risk control | ID document / material reuse, synthetic identities, liveness / face, device farms, proxy IPs | Uniqueness of documents; liveness / material replay protection; device / environment linkage; risk grading |
| Gang / monetization | Money running / water rooms, cashback self-invitation, traffic / click farms | Fund aggregation graph; cashback attribution; click / conversion anomalies; read-only forensics |

## 4. Test method (do it in order, don't start with concurrency)

1. **Establish the baseline**: walk the normal flow once with test accounts A/B and record the request / response, state fields, amount,
   entitlement balance and order number. Without a baseline there is no "difference" evidence.
2. **Eligibility and uniqueness**: with the same phone number / device / payment instrument / shipping address / ID document, try to
   claim / order / review / withdraw on A/B separately; see whether the server only decides by user_id.
3. **State machine**: skip steps, repeat steps, reorder, roll back, resubmit after cancel; see whether illegal transitions appear,
   such as "unpaid → shipped", "refunded → refundable again", "not real-named → withdrawable".
4. **Parameters and rules**: change price / quantity / discount / currency / precision / discount allocation / shipping fee / address; see whether the server
   recomputes. Submit test orders only, do not move real money.
5. **Concurrency / idempotency**: run bounded concurrency against one-shot resources (coupon claim, points, stock, balance, callback)
   (default ≤20), compare the success count with the final balance; look at idempotency keys, locks and unique constraints.
6. **Resource reuse matrix**: account × device × phone number × payment instrument × IP × address, replace one dimension at a time and
   find the gap that "validates only one dimension"; do not actually buy resources, use the platform's existing test accounts / test devices.
7. **Risk-control coverage**: observe when captcha, SMS, rate limits, device checks and manual review trigger;
   verify whether you can continue / bypass after they trigger, instead of researching how to evade in the long run.
8. **Synthetic materials**: in KYC / after-sales scenarios use only the synthetic samples provided by the client or the vendor sandbox, and verify whether the review can
   detect reuse, replay and image tampering; do not produce real ID documents / faces.
9. **Write back**: `record_fact` for every step (including negative results), `report_finding` for confirmed defects,
   `save_evidence` for the original requests / responses / screenshots.

## 5. Platform tool mapping

| Purpose | Tool |
|---|---|
| Dual identity / multi-account session state | `session_login` (test accounts); `auth_request` to assemble requests with credentials |
| Single-request verification / parameter change | `http_request` (records traffic, supports session) |
| Response diff / unauthorized-access comparison | `diff_responses` |
| Batch liveness probe / interface surface | `http_probe`, `api_contract` |
| Bounded concurrency | `job_start` (limit concurrency / duration inside the script, clean up after the test) |
| Traffic retrospection | `traffic_search` (find the baseline / proof requests) |
| Facts / conclusions | `record_fact` (write negative results too) |
| Vulnerability reporting | `report_finding` (attach baseline / proof, impact, preconditions) |
| Evidence attachments | `save_evidence` (screenshots / exported samples / logs / raw responses) |
| Knowledge retrieval / accumulation | `kb_search` first to look up the method; new methods are stored through `record_fact` and written into the "Methodology" section of the report at delivery |

## 6. Evidence and reporting

Each conclusion must contain at least:

- **Preconditions**: account tier, region, campaign period, whether real-name verification / a payment instrument is needed;
- **baseline**: the request / response and business outcome of a normal user;
- **proof**: the request / response and business outcome after reuse / tampering / concurrency (success count, balance, order status);
- **Impact**: size of the profit that can be made / replicability / whether real users are affected;
- **Remediation advice**: what is missing — uniqueness of eligibility, server-side recomputation, idempotency, rate limiting, graph linkage or manual review.

**Severity**: direct fund / entitlement loss that can be replicated in bulk → high / critical;
extra conditions required (a real payment instrument, internal permissions, bypassing manual review) → medium;
frontend display only / one-off for a single account → low, or record a fact only.

## 7. Common false positives

- The frontend shows a discount / changed price, but the server recomputes when the order is placed → not a vulnerability;
- A single account can claim multiple times, but the campaign rules always allowed it (check the rules / announcement);
- Concurrency succeeded but the final balance was reversed / rolled back by risk control → record "there is a block", not "arbitrage is possible";
- Manual review will stop bulk withdrawals → downgrade the impact and state the review conditions clearly;
- Same IP / same device does not mean the same person (NAT, shared household, company network);
- A third-party payment / KYC vendor blocked it — this neither proves that the platform's own controls are effective nor that they are not; state the responsibility boundary.

## 8. Reference files (open as needed)

| File | Contents |
|---|---|
| `references/scenarios.md` | Item-by-item test checklist, criteria, evidence and false positives for the six scenario groups |
| `references/ecosystem.md` | Black/gray roles / resources / commoditization / monetization and 2025–2026 trends |
| `references/signals.md` | Defensive risk signals and control points, mapped one to one onto the test items |
| `references/evidence.md` | Evidence rules, report wording, impact grading |
| `references/sources.md` | Research sources, licenses / usage, points worth borrowing |
