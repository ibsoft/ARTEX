# Business fraud scenario test checklist

> Use together with `business-fraud-testing/SKILL.md`. For every item, build the baseline first, then apply a single-variable change;
> use only test accounts / sandboxes / synthetic data, do not cause real fund movements and do not read real user PII.

## 1. Registration / login / invitation / account

### 1.1 Reuse of newcomer eligibility

**Preconditions**: two test accounts A/B; the same test phone number, device, payment instrument and shipping address are controllable.

**Steps**

1. A claims the newcomer gift / first-order discount; record the eligibility interface, the coupon ID and the device / phone number / payment instrument.
2. B tries to claim with the same phone number as A (different account), the same device, the same payment instrument and the same address, one at a time.
3. Then try "re-register after cancellation", "rebind the phone number", "unbind then rebind" and "multiple accounts on the same device".
4. Observe what the eligibility decision is based on: user_id / phone number / device / payment instrument / real name / address.

**Criteria**: the server decides only by user_id, and rebinding / cancellation can reset the eligibility → reusable;
all dimensions are linked, or there is manual review → the control is effective.

**Evidence**: the eligibility responses of A/B, the coupon / entitlement balances, the binding relations and the order numbers; do not export real phone numbers.

**False positive**: the campaign rules allow each family member on the same device to claim once; risk control only blocks at settlement / withdrawal.

### 1.2 Self-invitation

**Steps**

1. Use A to generate an invite code / link and have B accept the invitation; record the invitation relation and the reward grant time.
2. Try A inviting A (same account / same device / same payment instrument / same address / same phone number).
3. Try the A→B→A closed loop, bulk small accounts inviting each other, and refunding / cancelling right after the invitation.
4. Check at which stage the reward is granted: "registration / first order / continuous activity / settlement".

**Criteria**: mutual invitation and cashout still work on the same device / same payment / same address → the linkage control is missing;
the reward is granted only after real activity / settlement → the control is strong.

**False positive**: the invitation reward always allowed the same household; the reward cannot be cashed out / can only offset purchases.

### 1.3 Registration captcha reuse and concurrency

**Steps**

1. Obtain one SMS / email verification code and record its validity period, the bound phone number / email and its purpose.
2. Submit the same code repeatedly, submit it across accounts, submit it after changing the phone number, submit it concurrently.
3. Check whether the code is one-time, whether it is bound to a purpose / scenario and whether the failure count is limited.

**Criteria**: the same code can be used several times / across accounts → defect; under concurrency only one succeeds → idempotency is effective.

**False positive**: the code is consumed once on the server but the frontend message is vague; the SMS vendor blocks on its side.

### 1.4 Password recovery / phone rebinding state machine

**Steps**

1. With a test account walk the "password recovery / phone rebinding / email change / third-party unbind" flows and record the token / state of every step.
2. Skip the verification step, reuse the reset token, give A's token to B, rebind while the old phone is unverified.
3. Check whether the old session becomes invalid after the reset and whether the original phone number / email is notified.

**Criteria**: the verification can be skipped, or the token works across accounts → account takeover risk;
the old session is still valid after the reset → session management defect.

**False positive**: it requires manual review / video identity verification; the token is bound to user_id and is one-time.

### 1.5 Account farm behavior signals (read-only / observation)

- Clustering of registration times, multiple accounts on one device, multiple accounts in one IP range, templated profiles, batch-generated avatars / nicknames;
- Jumps in login time / location, claiming entitlements without spending, reselling / refunding right after claiming;
- Use only logs the platform already has / read-only admin queries, never touch real users.

## 2. Marketing / entitlements

### 2.1 Coupon stacking and mutual-exclusion rules

**Steps**

1. Record the campaign rules: mutual exclusion / stackable, the threshold, the validity period, the eligible products / stores and whether it can be combined with other discounts.
2. Construct A+B coupons, platform coupon + store coupon, spend-threshold + discount + points deduction, cross-store / split orders / combined payment.
3. Modify the client-side fields of the coupon ID / type / face value / threshold / applicable range and observe whether the server recomputes.
4. After claiming the coupon, cancel the order / refund / partial refund and observe whether the coupon is returned and whether it can be used again.

**Criteria**: the server accepts stacking / deduction beyond the rules, or the entitlement can be reused after a refund → defect;
all combinations are computed by the server-side rule engine → the control is effective.

**False positive**: the campaign rules explicitly allow stacking; the coupon was returned but its validity period had already passed.

### 2.2 Cancelling / partial refund after topping up to the spend threshold

**Steps**

1. Top up the order to the threshold, use the spend-threshold discount / free gift / free shipping and record the order and the discount allocation.
2. Cancel the unwanted item / partially refund / refuse delivery and observe whether the discount is recovered proportionally.
3. Try "top up first, then refund down to below the threshold", "refund the free gift and keep the main item" and "split the order and refund separately".

**Criteria**: the full discount / free gift is still kept after the refund → arbitrage; it is recovered according to the allocation ratio → the control is effective.

**False positive**: the platform rules allow the discount not to be recovered on refund; manual review blocks the cashout.

### 2.3 Scripted farming of points / check-in / task rewards

**Steps**

1. Record the granting rules, rate limits, validity periods and cashout thresholds of check-in / tasks / browsing / sharing / invitation.
2. Submit repeatedly, submit concurrently, change the time / time zone / device, simulate the task completion callback.
3. Check whether points can be transferred / merged / cashed out and whether there is a daily / monthly cap.

**Criteria**: the same task can be claimed repeatedly, concurrency over-issues, the client can forge completion → defect;
the server is idempotent per event + has a daily cap → the control is effective.

**False positive**: the task allows repetition but within the daily cap; the points cannot be cashed out.

### 2.4 Purchase limits / flash sales / stock concurrency

**Steps**

1. Record the purchase-limit dimensions (account / phone number / device / address / payment instrument / ID number) and the moment stock is deducted.
2. Place orders concurrently from multiple accounts / devices and observe overselling, duplicate purchases and locked stock that is never released.
3. Try whether the stock / purchase-limit quota is restored after cancelling an order and whether an immediate re-purchase is possible.

**Criteria**: the purchase succeeds beyond the limit, the stock goes negative, locked stock is never released → defect;
server-side atomic deduction + idempotency + linkage of the purchase-limit dimensions → the control is effective.

**False positive**: the platform allows the same person multiple orders but caps the total; stock is released with a delay.

### 2.5 Repeated trial / subscription claims and prorated refunds

**Steps**

1. Record the trial eligibility (new user / new payment instrument / new device), the subscription period and the refund rules.
2. Resubscribe after cancelling, trial again with another payment instrument / account / device, and refund on the last day of the trial period.
3. Check whether the prorated refund is computed twice and whether the entitlement expires immediately after cancellation.

**Criteria**: unlimited trials, the entitlement is kept after a refund, the refund amount exceeds the amount paid → defect;
the eligibility is bound to the payment instrument / real name and the refund is computed on the unused days → the control is effective.

## 3. Transaction / refund

### 3.1 Price / quantity / currency / precision parameter tampering

**Steps**

1. Record all amount-related fields of a normal order request (unit price, quantity, discount, shipping fee, tax, currency, precision).
2. Change them one by one: negative numbers, 0, decimals, oversized values, a different currency, cent / yuan units, rounding boundaries.
3. Submit test orders only, do not pay; observe whether the order amount, the payable amount, the stock and the discount allocation are consistent.

**Criteria**: the server accepts the client-side amount / currency / precision and generates a low-price order → defect;
the server recomputes from the product / rules → the control is effective.

**False positive**: the frontend shows a change but the server rejects it; the test environment has no payment wired up.

### 3.2 Discount allocation inconsistent with the refund amount

**Steps**

1. Use a discount on a multi-item order and record the discount allocation, the amount paid and the refund rules of each item.
2. Partial refund / multiple refunds / refunding the free gift / refunding the shipping fee — does the cumulative refund exceed the amount paid.
3. Check whether the discount is allocated per item, whether it is recovered after the refund and whether the points / coupons are returned.

**Criteria**: cumulative refund > amount paid, the discount is still kept after the refund, an item with an allocation of 0 can be refunded in full → defect.

### 3.3 Payment callback replay and concurrent idempotency

**Steps**

1. In the sandbox / test merchant, record the payment callback's signature, timestamp, nonce, order number, amount and status.
2. Replay the same callback, send the same callback concurrently, change the amount / currency / order number, and send it with a missing / wrong signature.
3. Observe whether the order state, shipping, entitlement granting and balance are duplicated.

**Criteria**: a duplicate callback causes duplicate shipping / balance credit → defect; an idempotency key + signature + amount validation → the control is effective.


### 3.4 Concurrent double spend of stored value / gift card balance

**Steps**

1. With a test stored value / gift card, record the balance, the deduction interface and the refund interface.
2. Concurrently deduct / refund / transfer the same balance; observe whether a negative balance, a double use or an inconsistent balance appears.
3. Check whether balance changes have transaction records and can be reconciled.

**Criteria**: the number of successful concurrent deductions > the number the balance allows, the balance is not rolled back after a refund → defect.

### 3.5 Cash on delivery / pay-later / chargeback clustering

**Steps**

1. Record the activation conditions, the quota, the binding of the shipping address / phone number / payment instrument and the handling after a chargeback.
2. With test accounts try to activate multiple accounts with the same address / same device / same payment instrument and observe whether the quota is shared.
3. Read-only observe abnormal clustering of the chargeback / refund rate (same address, same device, same product); do not actually issue chargebacks.

**Criteria**: the same resource can be activated repeatedly across multiple accounts, orders continue after a chargeback, no blacklist / quota recovery → defect.

## 4. Content / review / report

### 4.1 Review cashback and AI-generated order posts

**Steps**

1. Record the rules of review cashback / order-post coupon returns: whether a real order is required, whether there is a review and the cashback time.
2. Submit templated / duplicate / AI-generated text and images with a test order and observe whether they pass the review and get the cashback.
3. Whether the cashback is recovered after a refund; whether the same image / text can be reused across accounts.

**Criteria**: cashback is still paid without a real order / for duplicate content, or it is not recovered after a refund → defect;
order binding + content deduplication + manual spot checks → the control is effective.


### 4.2 Score / vote / leaderboard volume brushing

**Steps**

1. Record the eligibility, rate limits and deduplication dimensions (account / device / IP / phone number) of voting / rating / leaderboards.
2. With test accounts vote repeatedly, vote concurrently, vote from another device / IP; observe the counters and the ranking.
3. Check whether there is "deduplication by cookie / frontend only" and whether "leaderboard weight can be amplified by small accounts".

**Criteria**: a single account can vote repeatedly, bulk small accounts can manipulate the ranking → defect; server-side deduplication + weighting → the control is effective.

### 4.3 Malicious reports / ticket flooding via complaints

**Steps**

1. Record the rate limits, deduplication, review and the impact on the reported party of the report / complaint entry points.
2. With test accounts report the same target repeatedly, report in bulk, forge evidence (synthetic materials).
3. Observe whether automatic takedown / banning is triggered and whether there is an appeal and manual re-review.

**Criteria**: a few accounts can trigger the automatic takedown of legitimate content, no rate limit / re-review → abuse risk;
reports require evidence + manual re-review + a quota → the control is effective.

## 5. KYC / risk control

### 5.1 ID document reuse / synthetic identity

**Steps**

1. Run KYC with the synthetic ID document samples provided by the client (not real individuals) and record the pass conditions and the stored fields.
2. The same document on multiple accounts, a different document for the same account, tampering with the document number / name / validity period, and PS / splicing / re-photographed documents.
3. Observe whether the uniqueness of the document, liveness, police / third-party verification and manual re-review are checked.

**Criteria**: the same document can be bound to multiple accounts, tampering passes → defect; uniqueness + third-party verification → the control is effective.


### 5.2 Liveness / face verification with synthetic samples

**Steps**

1. In the vendor sandbox / test environment use synthetic face / replay / virtual camera samples and record the rejection reasons.
2. Test the **detection coverage** for photo activation, screen re-photography, deepfakes and masks (only record whether it is detected).
3. Check whether the verification result is bound to the account / document / device and whether it can be retried infinitely.

**Criteria**: synthetic / replay samples pass, the verification result can be reused across accounts → defect;
liveness + device risk + a retry cap → the control is effective.


### 5.3 Detection coverage for device fingerprints / proxies / cloud phones

**Steps**

1. Use test devices / emulators / cloud phones / different network egress and observe the risk-control response during registration, coupon claim and order placement.
2. Record the device ID, the fingerprint fields, the IP type (datacenter / residential / mobile) and the consistency of time zone / language / sensors.
3. Verify "whether after changing the device / IP the newcomer eligibility / quota is obtained again", and whether anomalies enter manual review.

**Criteria**: changing the device / IP resets the eligibility with no linkage → defect; device + account + payment linkage → the control is effective.


## 6. Gangs / monetization (mostly read-only)

### 6.1 Identification of money running / water room fund aggregation

- Observe multi-level collection, fast in / fast out, night-time concentration, round / split amounts and multiple accounts on one device;
- Query orders / transaction records / collection accounts read-only and freeze the samples as the forensics require; **never perform any transfer / withdrawal / money-laundering operation**;
- Four elements of evidence: order number, merchant id, collection account, time / amount; on-chain record only the address / TXID.

### 6.2 Identification of traffic fraud / click farms

- Record the impression, click, conversion and settlement rules of the advertising / affiliate / recommendation slots;
- Observe bulk clicking on the same device / same IP / in the same time window, abnormal conversion rates and attribution hijacking;
- Analyze logs / reports read-only; never run real ad campaigns or click fraud.

## 7. General false positives and downgrades

- A frontend display change ≠ server acceptance; there must be a server-side business outcome.
- A single success ≠ scalability; you have to prove it is replicable / bulkable.
- Risk-control blocks (captcha / manual review / limits) must be written into the impact, not just "success".
- The behavior of third-party payment / KYC / SMS vendors must be separated from the platform's own controls.
- Note the differences between the test accounts / sandbox and the production environment; read-only production conclusions must be marked "no write operation executed".
