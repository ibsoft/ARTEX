# Business fraud evidence and reporting

## 1. Structure of each conclusion

```text
Title: <business> + <missing control> + <replicable impact>
Preconditions: account tier / region / campaign period / real-name or payment conditions
baseline: normal user request / response + business outcome (balance, order status, entitlement count)
proof: request / response after reuse / tampering / concurrency + business outcome (success count, balance, order status)
Impact: size of the profit, replication cost, whether real users are affected
Evidence: traffic id / screenshot / attachment / dataset sha256
Remediation: eligibility uniqueness / server-side recomputation / idempotency / rate limiting / graph linkage / manual review
```

## 2. Original values that must be kept

- Request line, Host, Cookie / Authorization, request body, response status and body;
- Account identifier, device fingerprint, IP type, time (UTC+8);
- Amount, order number, entitlement balance, success / failure counts;
- Concurrency script, parameters, timestamp, final state.

## 3. Datasets

- List / export class: record the total count, the field list, the time coverage, samples (original values) and the file sha256;
- Persist large datasets with `save_evidence`, and report "total count + fields + representative samples";
- Account / device / payment instrument matrix: one row per dimension, marking "whether the server links them".

## 4. Impact grading

| Level | Criteria |
|---|---|
| critical | Bulk replicable, direct fund / entitlement loss, or takeover of a high-privilege account |
| high | Stably replicable, clear single-run profit; needs little precondition (test account / ordinary user) |
| medium | Needs extra conditions (a real payment instrument, internal permissions, bypassing manual review) |
| low | Frontend display only / one-off for a single account / reliably blocked by risk control |

## 5. False-positive cross-checks

- The frontend shows the price as changeable but the server recomputes on order placement → not a vulnerability;
- A single account claims multiple times but the campaign rules allow it → check the rules / announcement;
- Concurrency succeeded but the balance was reversed / rolled back by risk control → record "there is a block";
- Manual review stops bulk withdrawals → downgrade and state the review conditions clearly;
- Same IP / same device does not mean the same person (NAT / household / company network).

## 6. Report wording

- Write "missing control + replicable path + measured result", not speculation of the form "the black/gray industry can ...";
- Distinguish "verified", "partially verified" and "unverified";
- Give executable requests / scripts and the expected output in the reproduction steps;
- Bring the remediation advice down to concrete validation points (unique constraint, server-side recomputation, idempotency key, rate-limiting dimension, graph rule).
