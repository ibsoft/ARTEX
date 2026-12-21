---
name: payment-security
description: "Use this skill when verifying payment system security — order unauthorized access, amount consistency, callback signatures, idempotency/replay, state machine, refunds and concurrency. On production, do read-only observation; price changes / forged callbacks / concurrent deductions belong on a test merchant or sandbox."
tags:
  cwe: [CWE-639, CWE-472, CWE-345, CWE-841, CWE-362]
  attack: [payment, idor, business-logic, callback]
  class: [payment, evidence, business-logic]
---

# Payment System Security Verification

## 0. Choose the test surface first

- **Production**: order lookup, enumeration, signature validation, status observation, amount/ownership comparison.
- **Test merchant / sandbox**: price changes, forged callbacks, concurrent deductions, refunds, state machine jumps, balance/stock race conditions.
- The conclusion must carry a reproducible request/response; keep the original values of amounts, order numbers and user identifiers.

## 1. Assets and entry points

1. Identify the payment surface: cashier, order interface, callback/notification interface, refunds, reconciliation, merchant backend, wallet/balance.
2. Use `session_login` to establish at least two identities (A/B), and reuse them afterwards in `http_request(session=…)`.
3. Record for every endpoint: the method, the authorization method, the parameters, the returned fields (amount/status/ownership).

## 2. Read-only check list

### 2.1 Order unauthorized access (IDOR)
- Identity A accesses B's order id: `GET /api/orders/{id}`; compare 200/403, field ownership, amount.
- Walk through adjacent ids (at least 10 for the evidence, or the full set / total count; control the rate), confirm whether it is enumerable.
- Tool: `http_request` (read-only GET batch comparison, no movement of funds).

### 2.2 Amount consistency
- Is the amount shown on the cashier consistent with the amount in the order interface and the amount in the callback;
- Whether there are client-supplied amount/discount/currency fields (observe read-only, do not submit changes);
- Whether precision/currency/negative/huge values are trusted by the frontend (record only, do not submit on production).

### 2.3 Callback signature and idempotency (sandbox)
- Check whether the callback validates the signature, timestamp, nonce, amount and merchant number;
- In the sandbox use a wrong signature / a missing signature / replay the same notification, observe whether goods are shipped repeatedly or the status is changed;
- In production only do the read-only probe of "is a missing signature rejected" (do not send forged success notifications).

### 2.4 State machine
- The legal transitions of unpaid → paid → refunded → closed;
- Whether a path exists from "closed/refunded" back to "paid";
- Whether repeated callbacks and out-of-order callbacks are idempotent.

### 2.5 Concurrency and race conditions (sandbox)
- Concurrent deduction of the same coupon/balance/stock; concurrent callbacks for the same order;
- Use `job_start` to run the concurrency script, record the number of successes and the final status.

## 3. Evidence requirements

Every finding contains at least:
- The full request (method/URL/key headers/parameters, with credentials referred to as "credential #id");
- The response status code + key fields (amount/ownership/status);
- The comparison request (A vs B, normal vs abnormal);
- The impact statement: what can be read / what can be changed / whether extra conditions are needed;
- A read-only conclusion on production must state "no write operation was executed".

## 4. Common traps

- 401/403 does not necessarily mean "no vulnerability": change the identity, change the token location (Cookie/Authorization), change the parameter name and try again.
- The amount field may be in cents or li, watch the unit conversion, avoid misjudging 100 cents as 100 yuan.
- The callback may be asynchronous: look up the order to confirm the final status, do not only look at the callback response.
- Seeing a "price is modifiable" field in production only proves the client can submit it; the price-change conclusion requires getting an order amount change in the sandbox.

## 5. Deliverables

- Report every vulnerability with `report_finding`, using standard vulnclass categories such as "logic flaw / unauthorized access / payment";
- Attack chain continuation automatically dispatches "verify impact / collect data" intents; for payment continuations prioritize impact proof, put the money movement in the sandbox;
- The report states the test account, the test order number, the request/response and the actions not executed.
