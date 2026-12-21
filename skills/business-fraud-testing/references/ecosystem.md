# Black/gray industry resources and monetization ecosystem (identification view)

> This file describes "which roles / resources the black/gray industry consists of, and what that means for business testing".
> **It does not provide purchase channels, contact methods, tool downloads, or ways to obtain accounts / numbers / proxies / ID documents**.
> Public material is a lead only; concrete facts follow the client's evidence and law-enforcement material.

## 1. Seven-stage chain

```
Intelligence / recon → Resource preparation → Identity / account → Entry point → Evasion → Abuse → Monetization
```

- **Intelligence / recon**: campaign rules, interfaces, risk-control trigger conditions, settlement cycles, customer service scripts.
- **Resource preparation**: phone numbers / SMS receiving, devices / cloud phones, proxies / residential IPs, accounts, payment instruments, data materials.
- **Identity / account**: bulk registration, account farming, real-name resources, account trading.
- **Entry points**: registration, coupon claim, order placement, review, withdrawal, customer service / after-sales.
- **Evasion**: device fingerprint, captcha solving, IP reputation, behavior detection, manual review.
- **Abuse**: arbitrage, order brushing, fake transactions, malicious refunds, forged materials, proxy ordering.
- **Monetization**: entitlement resale, proxy ordering, money running / water rooms, chargebacks, withdrawals, advertising / affiliate settlement.

Test value: **find "which stage has the missing control"**, instead of reproducing the whole criminal chain.

## 2. Roles and resources (degree of commoditization)

| Role / resource | Function | Meaning for the test |
|---|---|---|
| Card source / card dealer | Supplies phone SIMs (IoT cards, registered cards, overseas cards) | Number prefix, attribution and reuse rate are inputs to registration risk control |
| Cat pool / SMS receiving platform | Bulk sending and receiving of SMS verification codes | One-time use of codes, number-to-project binding, whether rate limiting can be broken by bulk registration |
| Number dealer / account farm | Registers, farms, real-names and sells accounts | Account lifecycle and behavior traces; device / payment / address linkage is more effective than a single-account profile |
| Proxy / residential IP supplier | Datacenter, residential, mobile and instant-switch IPs | IP reputation is only a weak signal; combine it with account / device / payment |
| Captcha solving | Graphic, slider, click-to-select and SMS codes | Code strength, behavior verification, failed retries and manual review |
| Device group control / cloud control / cloud phones | Bulk device control, script deployment | Device fingerprint, sensor / environment consistency, protocol fingerprint |
| Data materials / material dealer | Personal information, enterprise data, express / e-commerce data | Identity checks in registration / recovery / customer service scenarios; use synthetic data only in tests |
| Payment channel / code dealer | Collection codes, collecting and paying on behalf, money running | Fund aggregation graph, merchant id / collection account / order linkage |
| Traffic / advertising resources | Click farms, affiliate traffic, fake volume | Impression / click / conversion anomalies, attribution hijacking, settlement fraud |
| Content / bot resources | Review brushing, leaderboard brushing, traffic driving, brand attacks | Review-to-order binding, content deduplication, account graph |

**Commoditization trend**: resources are shifting from "individual part-time work" to "platform / API / SaaS form", billed per use, settled by success rate,
and supporting API integration for automation. Do not assume in testing that "a single account / single IP represents the black/gray industry"; look at **resource reuse and linkage**.

## 3. Machine cheating vs real-person crowdsourcing

| Dimension | Machine cheating | Real-person crowdsourcing |
|---|---|---|
| Actor | Scripts, protocols, emulators, cloud phones, device group control | Real users / real devices, paid per task |
| Single-account characteristics | Regular behavior, high speed, abnormal environment | A single account looks normal, hard to identify from a single request |
| Identification focus | Device / protocol fingerprint, rate limiting, idempotency, captcha | Linkage graph (device / address / payment / social), task clustering, fund flows |
| Test focus | Bulk interfaces, concurrency, environment forgery detection | Invitation / review / order-brushing task chains, commission settlement, gang clustering |

**Real-person crowdsourcing** is a growth point in recent years: platform-based tasks, instant settlement, low-barrier part-time work; a single account may be a real person,
but the **task publisher, collection accounts and device / address clustering** expose the gang. Testing must cover "a normal single account but an abnormal group".

## 4. Monetization methods and test mapping

| Monetization | Business entry point | Test focus |
|---|---|---|
| Newcomer / discount arbitrage | Registration, coupon claim, first order, invitation | Uniqueness of eligibility, refund recovery, linkage dimensions |
| Proxy ordering / resale | Membership entitlements, stored value, coupons | Whether entitlements are transferable, account delivery, device / payment binding |
| Order / review / leaderboard brushing | Reviews, ratings, leaderboards, live streaming | Order binding, content deduplication, behavior rate limiting, graph |
| Malicious refunds / chargebacks | After-sales, refunds, pay-later | Evidence review, refund allocation, chargeback clustering, limit recovery |
| Money running / water rooms | Collection, withdrawal, split settlement | Multi-level collection, fast in / fast out, merchant / account linkage (read-only) |
| Traffic / advertising fraud | Advertising, affiliate, recommendation | Impression / click / conversion anomalies, attribution, settlement rules |
| Account trading | Registration, real-name, social | Account lifecycle, device / real-name reuse, login location jumps |
| KYC / identity fraud | Real-name, withdrawal, account opening | Uniqueness of documents, liveness, material reuse, synthetic identity |

## 5. 2025–2026 trends (impact on testing)

1. **SMS receiving goes private / link-based**: shifting from a shared number pool to "one number, one project, one link", which lowers number interception and traceability;
   in testing the number reuse rate drops, but **project binding / device linkage** is still identifiable.
2. **Real-person crowdsourcing for SMS receiving / order brushing**: real phone numbers + real human operation, a single account looks more like a normal user; graph and task-chain analysis is required.
3. **AI-fabricated materials**: AI generates product-defect photos, ID documents / statements / contracts and customer service scripts, used for refunds / compensation / KYC;
   the testing focus shifts from "text rules" to "material consistency / multimodal verification / manual review".
4. **AI Agent automation**: agents can complete browsing, add-to-cart, ordering and payment flows; risk control has to cover
   the behavior sequences and permission boundaries of "automated but not a traditional script".
5. **Marketing entitlements become accountized**: coupons / points / membership entitlements are packaged into "accounts with entitlements" transactions;
   testing must verify the binding of entitlements to account / device / payment / real name, and the risk control after resale.
6. **Content / public opinion becomes a service**: bots, brand attacks and malicious reports are settled per task;
   testing must cover report rate limiting, content deduplication, the account graph and appeal re-review.
7. **The fund chain becomes a service**: money running / collecting and paying on behalf / multi-level collection; testing only performs read-only linkage and forensics, never fund operations.

## 6. Four conclusions for the test strategy

1. **Do not test only a single point**: the black/gray industry's profit comes from "resource reuse × rule gaps × scale",
   so one success on a single account has to be assessed for replicability.
2. **Linkage dimensions first**: cross-linkage of account, device, phone number, payment instrument, address, ID document and IP
   often explains "why it cannot be blocked" better than single-request characteristics.
3. **Control-point thinking**: for every scenario ask "at which step can the platform observe / block / raise limits / request manual review";
   testing means verifying whether these control points exist and whether they can be bypassed.
4. **Cost view**: stating in the report "how low the missing control pushes the attack cost" is more convincing than piling up requests.

## 7. Sources

- MITRE CTID Fraud Matrix: https://ctid.mitre.org/fraud (stage / technique classification framework, own summary)
- FraudFlow (Apache-2.0): https://github.com/riskflow-labs/FraudFLow (industry / scenario / chain / signal modelling, structure borrowed)
- risk-hub: https://github.com/zhengpeitao/risk-hub (risk-control business scope index, link only)
- awesome-risk-control: https://github.com/yangliang1415/awesome-risk-control (risk-control architecture / rule engine index, link only)
- AI4Risk/awesome-fraud-detection: https://github.com/AI4Risk/awesome-fraud-detection (paper / dataset index, link only)
- Threat Hunter black/gray industry research report: https://www.threathunter.cn/research/topics/black-grey-industry (public report, facts / trends cited)
- China financial black/gray industry governance research report (2025): public PDF, facts / classification cited
- FeeiCN/security-engineering: https://github.com/FeeiCN/security-engineering (logic defect and business abuse index, link only)

The above is research lead material only; no body text is copied and no actionable way to obtain black-market resources is provided.
