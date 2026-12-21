# Black-and-grey-market site types and business chains

> Purpose: match targets during the reconnaissance characterization phase. Only forms and methods are described here, no real sites, domains or payloads.
> Source: public reporting and security community material (see the end of the file), a qualitative generalization; ratio and scale figures are not guaranteed accurate.

## 1. Gambling sites (including "site packages")

**Business chain**: site build → member registration / top-up → betting / draw → withdrawal review → agent commission split.
"Site packages" are a SaaS model: the provider supplies the template, payment interfaces, domain, servers, defense and admin panel,
and the operator can launch a site by just changing a title. Therefore **same-origin sites are extremely numerous**.

**Page structure**: home banner / game-type entries / promotional campaigns / agent recruitment / online customer service;
member center (top-up, withdrawal, betting records, turnover rebate); agent admin panel (tiers, reports, dedicated domains).

**Admin modules**: player management, agent management, deposit review, teams and permissions, report center, odds / limits.

**Recognition signals** (check against these one by one):
- Keywords: gambling, lottery, live video, card-and-chess, turnover rebate, betting, odds, wagering turnover, site package, agent recruitment
- Structure: main site + independent admin domain (admin./ag./manage.) or an independent port
- Technology: PHP/ThinkPHP or Java site-package systems; front-end/back-end separation is common

**Playbook key points**: the admin panel is usually deployed separately from the main site → find the admin location first; same-origin template → one entry point can validate the whole family in bulk
(strictly limited to the authorized target list).

## 2. Fraud sites (pig-butchering / order-brushing / fake investment)

**Business chain**: traffic diversion → build trust (small amounts withdrawable) → escalate stakes → keep harvesting with "freezing / tax / unfreezing fee".
Order-brushing schemes go task hall → advance payment → chained orders / stuck orders.

**Page structure**: fake exchange (K-line, customer service, top-up, withdrawal review), fake wealth management / brokerage OTC, IPO subscription platforms,
order-brushing task halls.

**Recognition signals**:
- Keywords: make money with me, guaranteed profit, mentor, internal channel, order brushing, advance payment, chained order, frozen, unfreezing fee
- Domains: short registration time, cheap TLDs, no resolution history; imitating the name of a legitimate institution (one or two letters off)
- Distribution: links only handed out on WhatsApp / Telegram, apps distributed as clone packages

**Playbook key points**: the business core is at the **withdrawal review** step — verify whether its admin panel exists and whether the data can be read without
authorization; **never test withdrawal bypass, never create fund movements**.

## 3. Porn traffic-diversion sites

**Business chain**: traffic platform hands out addresses → off-site porn site / live-streaming app / gambling site → or divert to private traffic and monetize.
The standard three-stage form: trial view → top up membership → redirect to fourth-party payment.

**Recognition signals**: short trial view, paywall, payment redirect, cloaking (review traffic sees normal content),
site cluster + wildcard resolution, video slices in object storage.

**Playbook key points**: the monetization endpoint is usually gambling / fraud; **following the payment and redirect chain upstream** is more valuable than attacking the content site.

## 4. SMS-receiving platforms and card suppliers

**Business chain**: card supplier provides cards → cat pool receives and sends in bulk → platform number pool / API / billing → number reseller raises accounts and resells.

**Technical core**: number pool management, take-number / take-code / release API, success-rate billing, card-supplier commission admin panel.

**Recognition signals**: keywords "SMS receiving, take code, number pool, project, card supplier, integration, API documentation";
pages often carry developer documentation and online test interfaces.

**Playbook key points**: the "number — project — card supplier" three-way relation in the admin panel is the key to forensic correlation; export the structure and samples,
do not bulk-pull numbers.

## 5. Payment-relay platforms and fourth-party payment

**Business chain**: merchant → fourth-party aggregation → code supplier / agent → collector's personal account → tier-by-tier aggregation.

**Technical core**: multi-channel aggregation, dynamic routing and weights, risk-control rules, collect-and-pay-on-behalf split settlement, reconciliation tasks, agent tiers.

**Recognition signals**: keywords "payment relay, code supplier, collect-and-pay on behalf, channel, fee rate, settlement, split settlement";
the admin panel often has channel success rates and polling logs.

**Playbook key points**: the fund chain is "personal collection code — team leader — platform — overseas account", **the hierarchy is the evidence hierarchy**;
only fix order numbers / merchant numbers / accounts / on-chain TXIDs, and perform no fund operations.

## 6. Cloud-control / cluster-control platforms

**Evolution**: multi-instance emulators → cluster control walls → box control → real-device cloud control → protocol-level cloud control (packets sent with no real device).

**Technical core**: centralized control of device resources + scripted batch dispatch; cloud phone rental lowers the barrier.

**Recognition signals**: keywords "cloud control, cluster control, device management, script, task dispatch, cloud phone";
the admin panel often has a device list, online status, batch tasks.

**Playbook key points**: the forensic focus is the device — account — task three-way relation; do not operate any device.

## 7. Card-selling sites

**Form**: card-key stock → automatic delivery → order callback → sub-sites / agents → payment plugin.
Common open-source systems (Rainbow card / Dujiaosuka / Yiyuanwu) are mostly PHP.

**Recognition signals**: keywords "card selling, card key, automatic delivery, sub-site, agent, easy pay, code pay".

**Playbook key points**: the sub-site system can be used to trace multiple front-ends of the same system; source-code leaks (`.git` / backups) are a common entry.

## 8. Black-hat SEO site clusters

**Techniques**: site clusters, wildcard domains / wildcard directories, parasite hosting (breeding pages on high-authority sites), fast ranking (simulated clicks or packet sending).

**Recognition signals**: many structurally similar URLs, wildcard resolution, identical page templates, keyword stuffing, many outbound links inside the site.

**Playbook key points**: the core of a site cluster is "bulk domains + bulk content + link wheeling"; correlation analysis looks at template hashes and
the same admin panel.

## 9. Clone apps

**Techniques**: side A (shell) + side B (real function), review switch, code obfuscation, junk code, multiple developer accounts;
distribution relies on super signing / TF signing / enterprise signing.

**Recognition signals**: package name and icon close to another, behaviour during the review period differs from runtime, signature / developer account linkage.

**Playbook key points**: statically analyse the install package (hash, signature, permissions, embedded domains / IPs, communication protocols),
**do not execute the sample**; dynamic analysis only in an isolated environment.

---

## Three strong identifiers for correlation analysis

1. **Template / front-end asset hash**: the same site-package or card-selling system, static asset file names and hashes are highly consistent
2. **Certificate**: one certificate covers multiple domains (certificate transparency logs allow bulk discovery)
3. **Collection account / merchant number / wallet address**: strong correlation on the fund side
   Secondary identifiers: customer-service QQ / Telegram / email, ICP filing entity, error page and API path characteristics

---

## Sources (public material, for TTP reference only)

- Site-package model reporting: https://zone.ci/AnQuanKe/AnQuanKeInfo/31275.html
- Pig-butchering scam (Wikipedia): https://zh.wikipedia.org/zh-hans/%E6%9D%80%E7%8C%AA%E7%9B%98
- SMS-receiving platform cases (China News Service): https://www.chinanews.com/sh/2021/05-27/9486335.shtml
- Fourth-party payment reporting: https://zhuanlan.zhihu.com/p/541814091
- Cluster-control evolution history: https://zhuanlan.zhihu.com/p/69914141
- Black-hat SEO / site clusters: https://juejin.cn/post/7401009128203681828
- Clone app accumulation: https://juejin.cn/post/7273433799669301311

> Reminder: most of the articles above are personal records, **their authorization status is unknown**. Learn the TTPs only; do not reuse their targets and payloads.
