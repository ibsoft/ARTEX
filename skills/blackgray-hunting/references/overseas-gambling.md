# Overseas gambling / black-and-grey-market platforms: roles, tech stack and assessment points

> Applicable: assessment, evidence preservation, threat intelligence and defensive research.
> This file only describes recognition, architecture understanding, verifiable methods and criteria; no real sites, domains or credentials.
> Public material is listed at the end; ratios, scale figures and vendor claims are background only, not factual assertions.

## 1. Roles and licences: first work out "who is operating"

| Role | What it does | Assessment meaning |
|---|---|---|
| Operator | Holds the licence / is attached to one, owns the brand, players, support and funds | The real holder of data and money, the admin panel is usually here |
| White Label | Provides the licence, platform, games, payments and admin panel; the operator puts on the brand | Many sites share one infrastructure set, **for same-origin judgement look at the platform, not the brand** |
| Turnkey | Sells the complete system and source code, the operator holds the licence and runs it | Same source code, independent deployment; version fingerprints are more obvious |
| Game Aggregator / Studio | Aggregates game vendors (PG/CQ9/JDB/AG/BBIN/Evolution etc.) | The main counterpart for wallet callbacks and launch sessions |
| PSP / payment channel | Cards, e-wallets, local transfers, crypto | Callback signatures and reconciliation are the focus; third-party facilities are out of test scope |
| Affiliate / Agent | Traffic referral and agent commission splits (multi-tier) | The agent admin panel is a common unauthorized-access surface; agent-specific domains allow same-origin correlation |
| Crypto VASP / OTC | Crypto deposit/withdrawal and off-exchange trading | On-chain addresses and TXIDs are forensic anchors; compliance duties vary by jurisdiction |

Common licence jurisdictions: Malta MGA, Curaçao, Anjouan, Philippines PAGCOR,
Isle of Man, Curaçao (Curaçao), etc. **A licence only states regulatory jurisdiction, it does not imply technical security**; in white-label models the
technical responsibility usually sits with the platform vendor, so record both the brand party and the platform vendor during forensics.

## 2. Platform layering (understand this diagram before knowing which layer to attack)

```
Client        Web / H5 / PWA / App / Telegram Bot / Kiosk
API Gateway   REST / WebSocket / auth / rate limit / multi-brand routing
Core          PAM (player accounts) Wallet  Game Aggregation  CMS/CRM
              Bonus Engine  Agent System  Reporting  Backoffice
Risk          KYC/AML  Fraud/multi-account  Geo-block  RTP limits
Payments      PSP Hub  Crypto  APM  reconciliation/settlement
Infra         Cloud / CDN / WAF / DB / CI-CD / logs
```

Assessment priority usually scales with the distance to "money and permissions":
**admin panel / agent admin panel > wallet callback > payment callback > odds settlement > unauthorized access / injection > front end**.

## 3. Three technical mainlines

### 3.1 Launch session + Seamless Wallet callback

The industry mainstream is "single balance + callback settlement":

1. **Launch**: the platform calls the vendor interface to open a session and receives a one-time launch URL (containing token/currency/player).
2. **Authenticate**: both directions of the call are signed (HMAC/SHA/token), some vendors require an IP allowlist.
3. **Transact**: the vendor calls back the platform wallet on every bet / payout, the platform returns the latest balance; **idempotency** is required
   (a repeated callback must not deduct or credit twice), and it must handle reconnects and "double spend / duplicate prize claiming".
4. **Report**: reconciliation per round / per day, the finance side checks the wallet records against the vendor records.

Test focus: signature algorithm and key management, timestamp/nonce replay window, whether a session token can be reused across players,
whether callbacks validate amount and currency, idempotency keys, whether error codes leak internal information, whether sandbox and production are isolated.
**Verify only in a sandbox or with a test account; do not create real fund movements.**

### 3.2 Odds and settlement

- Market types: European / Hong Kong / Malaysian / Indonesian; pre-match vs in-play (live).
- Live odds change very frequently (a single match can change thousands of times), the mainstream uses WebSocket/SSE to push diffs, REST only does snapshots and recovery.
- At bet placement there is usually an "in-play review": the displayed price is not the filled price, the server re-validates or rejects the bet.
- Common logic flaws: negative odds and limit aggregation validation, same-match parlays, settlement idempotency, the void rules for postponed/cancelled events,
  partial refunds and record recomputation, odds precision (floating point) and rounding.

Testing only verifies "whether the rules are wrongly accepted / settled", it does not actually bet real money; use a test account and the minimum amount.

### 3.3 Agent / affiliate system

- Multi-tier agents (tier 1 / tier 2 / …), agent-specific domains / invite codes, commission and rebates, turnover rebates (on volume),
  wagering turnover / rebates (on volume or wins/losses), negative-profit sharing.
- Common surfaces: an agent can look up sub-agent player profiles / bets / wins and losses; tier unauthorized access, ID enumeration, export interfaces without auditing,
  the agent admin panel shares authentication with the main site but has a different permission model.
- Correlation value: agent-specific domains, support accounts, receiving accounts and template asset hashes are strong identifiers for tying several sites into one family.

## 4. Money and payments

- Fiat: card acquiring, e-wallets, bank transfers, local APM; crypto: BTC/ETH/USDT (TRC-20/ERC-20) etc.
- White-label platforms often pre-integrate many PSPs; the operator contracts directly with the PSP, the platform only does the integration.
- **Illegal variants**: the "withholding of funds, collecting and paying on behalf" part of fourth-party / aggregated payment; payment-relay platforms use large numbers of personal/merchant
  collection codes to "break the total into small amounts", with order matching, deposits, QR codes rotated by collection saturation, and each participant taking a cut.
  When recognizing them, fix the evidence along the four segments "order — code — deposit — reconciliation"; the fund records are obtained by the authorized authorities.
- On-chain: address clustering, TXIDs, exchange deposit addresses, cross-chain bridges; record the time and amount, do not provide mixing or evasion advice.
- Test points for the top-up / withdrawal logic: callback forgery and replay, amount/currency tampering, negative values and precision, concurrent duplicate callbacks,
  the withdrawal review state machine, KYC threshold bypass (verify the rule only, do not actually withdraw).

## 5. Anti-analysis infrastructure

- **Domain rotation**: the same front end / interfaces hang on thousands of domains, replaced when blocked; blocking single domains has limited effect.
- **CNAME chains / fast-flux**: layered DNS pointing, short TTL, fast-changing IP pools, registrar / NS / CDN accounts are more stable than the domains.
- **Bulletproof / infrastructure laundering**: renting malicious infrastructure into legitimate clouds (AWS/Azure etc.) or subleasing it through "bulletproof CDNs",
  with abuse complaints passed along the chain; public research (Infoblox 2026-09) counts about 1.7 million Chinese-language gambling domains,
  the top four actors account for 99.5% of them, of which the FUNNULL bulletproof CDN and Vigorish Viper together hold about 81%.
- **Deduction**: forensics and takedown should fix the "persistent layer" first — CDN/cloud accounts, registrars, certificates, payment channels, support accounts,
  code fingerprints — instead of chasing domain by domain.

## 6. Real site vs impostor / scam site (scambling)

Impostor sites often mimic famous brands: near-identical templates, complete JSON-LD structured data, SEO keyword stuffing; the differences are
withdrawals disabled or reviewed infinitely, support only pushing top-ups, abnormal odds favouring "win first then kill", and newly registered domains with no history.
There are also "casino spam dumps" used as carriers for malware C2 or APT lures — **seeing a gambling look does not mean it is a gambling operator**,
first work out which industry chain it belongs to.

## 7. Assessment workflow

1. **Characterize**: brand / licence / platform vendor / language / currency / payment method / support channel; decide whether it is an operator site, white label, impostor or a carrier.
2. **Assets**: main domain, subdomains, apps, agent domains, support domains, static asset domains; DNS / certificate / WHOIS / historical resolution.
3. **Front end**: JS interface inventory, sourcemap, WebSocket endpoints, signature logic, multi-brand configuration.
4. **Accounts and permissions**: registration / login / KYC, dual A/B accounts, agent tiers, admin panel entry points and how they are authenticated.
5. **Wallet and payments**: sandbox callbacks, signature validation, idempotency / replay, reconciliation; verify with a test account.
6. **Odds and settlement**: rule boundaries, limit aggregation, parlays, settlement idempotency; verify the rules with a test account and the minimum amount.
7. **Evidence**: request/response, page snapshots, DNS / certificates, on-chain TXIDs, the agent tree, payment configuration (masked);
   unify the clock and register hashes, mask according to the minimum necessary.

## 8. Weakness ranking (the cost-benefit of this vertical)

1. Admin panel / agent admin panel unauthorized access, weak credentials, default credentials (one step all the way).
2. Missing wallet / payment callback signatures, replayable, amount not validated (directly affects money).
3. Agent / player object unauthorized access (ID enumeration, exports without auditing).
4. Odds / settlement rule flaws (negative odds, same-match parlays, settlement idempotency).
5. Upload / injection / SSRF / deserialization (generic surfaces, verify by component version and behaviour).
6. Bonus / turnover rebate / multi-account arbitrage (business rule class, the report must say "rule defect", not "profit obtained").

## 9. False positives and traps

- White label shares infrastructure: the same IP / template does not mean the same operator, the correlation conclusion must state the evidence strength.
- Reporting RCE on a version number alone: behavioural verification or OOB is required.
- The "admin login page" may be a honeypot / decoy; do not brute force, look at the certificate, static assets and error pages first.
- Jurisdiction differences: the same code base has different compliance configuration under different licences, a conclusion on site A cannot be applied directly to site B.
- An impostor site may be fraud or a malware carrier, the forensic stance differs from a real operator site (victims take priority).

## Sources (public material, for TTP reference only)

- Infoblox Threat Intel: illegal Chinese-language gambling domains and FUNNULL/Vigorish Viper infrastructure (2026-09/10)
- UNODC Southeast Asia transnational organized crime report (domain rotation and the effect of blocking)
- Silent Push: infrastructure laundering / bulletproof CDN
- OWASP / iGaming industry public material on white-label, seamless wallet and PSP integration
- Public iGaming penetration testing scope statements (RNG / KYC / bonus / payment / back office)
- Chinese public reporting: the industry chains and judicial cases of site packages, payment relay and fourth-party payment (background only)
