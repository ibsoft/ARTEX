# Research sources and usage boundaries

> This file records the public material referenced while researching `business-fraud-testing`, the licenses / usage terms and the points worth borrowing.
> Principle: **write only original summaries + links**; do not copy body text, code, images or datasets; when the license is unclear, only link and outline the idea.

## 1. Frameworks / taxonomies

| Source | Address | License / terms | Usage |
|---|---|---|---|
| MITRE CTID Fraud Matrix | https://ctid.mitre.org/fraud | MITRE terms of use (attribution required) | Stage / technique classification framework, own summary; do not copy the matrix content |
| MITRE ATT&CK | https://attack.mitre.org/ | MITRE terms of use | Own summary mapping the tactic ids related to account / entry point / evasion |
| OWASP WSTG (business logic testing) | https://owasp.org/www-project-web-security-testing-guide/ | CC BY-SA 4.0 | **Own summary + link**, no wholesale copying (avoid SA contamination) |
| PortSwigger Web Security Academy (logic flaws) | https://portswigger.net/web-security/logic-flaws | Copyrighted content | **Link only**, do not copy body text / lab content |

## 2. Risk control / anti-fraud knowledge bases

| Source | Address | License / terms | Usage |
|---|---|---|---|
| FraudFlow (RiskFlow Labs) | https://github.com/riskflow-labs/FraudFLow | Apache-2.0 | Borrow the "industry — scenario — chain — step — technique — signal — control point" structure; do not copy its data files; note the source where adapted |
| risk-hub | https://github.com/zhengpeitao/risk-hub | No license stated | **Link / ideas only**; do not copy the README / article body text |
| awesome-risk-control | https://github.com/yangliang1415/awesome-risk-control | No license stated | **Link / ideas only**; own summary of concepts such as rule engine / feature center |
| AI4Risk/awesome-fraud-detection | https://github.com/AI4Risk/awesome-fraud-detection | Apache-2.0 (the repository LICENSE governs) | Paper / dataset index, link only; do not download / redistribute the datasets |
| safe-graph/graph-fraud-detection-papers | https://github.com/safe-graph/graph-fraud-detection-papers | See the repository LICENSE | Graph method / dataset index, link only |
| FeeiCN/security-engineering | https://github.com/FeeiCN/security-engineering | No license stated | Logic defect / business abuse taxonomy ideas, link only; do not copy the chapters |
| MISP | https://github.com/MISP/MISP | AGPL-3.0 | Only as a reference to the threat-intelligence platform / intelligence-sharing concepts, do not integrate the code |
| StalkPhish | https://github.com/t3l3machus/StalkPhish | See the repository LICENSE | Phishing kit intelligence ideas, link only; do not copy the code / samples |

## 3. Industry reports / public research

| Source | Address | Usage |
|---|---|---|
| Threat Hunter: internet black/gray industry research / annual report | https://www.threathunter.cn/research/topics/black-grey-industry | Public report; cite facts / trends and note the source, do not copy whole passages |
| China financial black/gray industry governance research report (2025) | Public PDF (republished by media / research institutions) | Cite the taxonomy / trends and name the report; do not copy the charts / long passages |
| Minsheng Bank: research on black/gray industry fraud analysis and the fraud risk countermeasure model system | https://www.secrss.com/articles/57362 | Cite the taxonomy ideas of "logic bypass / tampering / disguise / element hijacking / automation / authentication forgery / monetization laundering", own summary |
| Public reporting by Economic Observer / Tencent Security and others | Media links | Background only, not factual assertions; note the source and year for ratio / scale data |

## 4. Points worth borrowing (already turned into original content)

- **Seven-stage chain**: intelligence / recon → resources → identity / account → entry point → evasion → abuse → monetization;
- **Resource commoditization**: phone numbers / SMS receiving, devices / cloud phones, proxies / residential IPs, account farms, data materials, payment channels;
- **Machine vs real-person crowdsourcing**: single-account characteristics vs linkage graph;
- **Scenario matrix**: registration / invitation, marketing entitlements, transaction refunds, content reviews, KYC, gang monetization;
- **Control points**: eligibility uniqueness, server-side recomputation, idempotency, rate limiting, graph linkage, manual re-review, cost view;
- **AI trends**: synthetic materials, AI order posts / refund evidence, agent automation; only detection / verification is written, never fabrication methods.

## 5. Explicitly out of scope

- Never copy any third-party README / article / report body text, charts, datasets or code;
- Never give the names, addresses, contact details or purchase processes of SMS receiving / proxy / account / material / captcha-solving platforms;
- Never give methods for producing real ID documents / faces / statements / contracts;
- Never give concrete step-by-step procedures for fund operations, money laundering, money running or chargebacks;
- Never give antivirus evasion / EDR bypass, C2 customization or residential IP pool operations.

If a source's license turns out to be inconsistent with the above: first disable the related content and update
`docs/threat-intel-and-content-source-license-list.md`, then decide whether to keep it.
