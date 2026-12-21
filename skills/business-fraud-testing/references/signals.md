# Business risk-control signals and control points (test cross-reference)

> How to read: first find the signals that correspond to the business scenario, then check whether the test items cover them; a signal does not mean "present = safe",
> you have to look at the thresholds, the combinations, manual review and the cost of false positives.

## 1. Account / registration

| Signal | Description | Corresponding test |
|---|---|---|
| Phone number prefix / attribution / carrier | IoT cards, virtual numbers, overseas numbers, mass registration within a short time | Newcomer eligibility reuse, bulk registration |
| Phone number — device — payment instrument linkage | Multiple accounts on the same resource | Self-invitation, account farms |
| Clustering of registration times | Same templated profile in a short time, same IP range | Bulk registration, real-person crowdsourcing |
| Templated profiles | Repeated or generated nickname / avatar / address / birthday | Account farms, volume brushing |
| Login location / device jumps | Cross-region in a short time, device replacement | Account takeover, account trading |
| Captcha behavior | Request frequency, failure rate, reuse, cross-project use | Captcha reuse / concurrency |
| Recovery / rebinding frequency | Immediate withdrawal / payment change after a reset | Account takeover |

**Control points**: registration rate limiting, number risk database, device fingerprint, real-name / liveness, manual review.
**False positives**: campus / corporate NAT, shared household devices, carrier prefix mislabeling.

## 2. Marketing / entitlements

| Signal | Description | Corresponding test |
|---|---|---|
| Claim frequency / device clustering | Multiple accounts on the same device / same IP / same payment claim coupons | Coupon stacking, purchase limits |
| Uniqueness of eligibility | Whether the phone number / device / real name / payment instrument counts only once | Newcomer gift, invitation |
| Claim → consumption delay | Ordering / reselling / refunding immediately after claiming | Arbitrage, proxy ordering |
| Refund / cancellation behavior | Cancelling after topping up, partial refund, refunding the free gift | Spend-threshold arbitrage |
| Coupon / points flow | Transfer, merge, cashout, cross-account | Points farming |
| Task completion sequence | Check-in / browsing / sharing too regular | Scripted farming |

**Control points**: eligibility unique key, campaign rule engine, claim / redemption rate limiting, refund recovery, manual spot checks.
**False positives**: a normal user topping up / returning goods; repeated participation allowed by the campaign rules.

## 3. Transaction / payment / refund

| Signal | Description | Corresponding test |
|---|---|---|
| Amount / currency / precision anomaly | Negative numbers, 0, oversized values, mixing cent / yuan | Parameter tampering |
| Discount allocation anomaly | Allocation of 0, the entitlement is not recovered after a refund | Refund allocation |
| Duplicate / out-of-order callbacks | Multiple successes for the same order, state rollback | Callback idempotency |
| Balance / stock concurrency | Negative balance, overselling, duplicate deduction | Double spend / flash sale |
| Clustering of refund / chargeback rates | Same address / device / product / payment instrument | Chargebacks, malicious refunds |
| Reuse of shipping address / payment instrument | Multiple accounts on the same address / same card | Gang arbitrage |

**Control points**: server-side recomputation, idempotency key, distributed lock / unique constraint, refund allocation, blacklist / quota.
**False positives**: the test environment has no payment wired up; legitimate promotions / returns; payment vendor delays.

## 4. Content / review / report

| Signal | Description | Corresponding test |
|---|---|---|
| Review-to-order binding | Cashback on a review without an order / without receipt | Review cashback |
| Duplicate / generated content | Same image / same text / templated, AI-generated | AI order posts |
| Review → refund timing | Immediate refund after the cashback | Arbitrage |
| Clustering of votes / ratings | Same device / same IP / bulk in a short time | Leaderboard brushing |
| Report frequency / hit rate | A few accounts reporting the same target in a concentrated way | Malicious reports |
| Quality of report evidence | Synthetic / duplicate / irrelevant materials | Complaint flooding |

**Control points**: order binding, content deduplication / multimodal review, rate limiting, reporter reputation, manual re-review.
**False positives**: concentrated complaints by real users; legitimate promotional reviews.

## 5. KYC / identity

| Signal | Description | Corresponding test |
|---|---|---|
| Uniqueness of documents | The same document on multiple accounts, document number reuse | Material reuse |
| Document / face / person consistency | The document photo does not match the liveness, re-photographed / synthesized | Liveness test |
| Duplicate materials | The same image / file hash across accounts | Synthetic identity |
| Device / environment anomaly | Emulator, cloud phone, virtual camera, inconsistent time zone / language | Device farm |
| Verification retries | Unlimited retries, results reused across accounts | Liveness / verification bypass |
| Additional verification before withdrawal | Small amounts pass, identity is only checked for large withdrawals | Tiered KYC |

**Control points**: document uniqueness index, third-party verification, liveness + device risk, retry cap, re-review before withdrawal.
**False positives**: poor document photo quality, failures caused by lighting / network; third-party service false rejections.

## 6. Gangs / monetization (read-only)

| Signal | Description | Corresponding test |
|---|---|---|
| Multi-level collection / fast in and fast out | Splitting one order across multiple accounts, night-time concentration | Money running / water rooms |
| Reuse of merchant id / collection account | Multiple stores / accounts with the same collection account | Gang linkage |
| Click / conversion anomaly | Bulk clicks on the same device / IP, abnormal conversion rate | Traffic fraud |
| Cashback self-invitation | Closed-loop invitation relations, commission cashed out immediately | Cashback arbitrage |
| Device / address / payment graph | Multiple accounts sharing resources | Account farms |

**Control points**: fund graph, merchant / account blacklist, settlement delay, manual review, read-only forensics.

## 7. Signal combinations and false-positive damage

- A single signal with a threshold easily causes false positives: shared devices, campus networks, household addresses and traffic during promotions all raise the frequency.
- Prefer **combined signals**: device + payment + address + behavior sequence, instead of a single IP / single phone number.
- Risk-control actions are tiered: prompt → captcha / second verification → restricted rights → manual review → freeze;
  the test report must state "which layer was triggered", not just "it was blocked".
- Cost of false positives: the loss from blocking real users may exceed the loss from letting a few black/gray operators through; the test recommendation must give
  schemes that reduce false positives, such as thresholds / manual review / allowlists.
