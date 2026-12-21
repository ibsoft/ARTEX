# Anti-analysis infrastructure: the four anonymity layers and traffic countermeasures

> The technical base of the black market can be summarized as a four-part set: "anonymous IP / anonymous card / anonymous device / anonymous money".
> Understanding these four layers is what lets you judge "why I cannot get in" and "where I can break through".

## 1. Anonymous IP: second-dial and proxy pools

- **Principle**: use PPPoE reconnection to change the home broadband IP; mixed dialing lets one machine dial through multiple cities.
- **Impact**: attack sources share the address pool with normal users, so IP-based blacklists have a high false-positive rate; IPv6 further lowers the probability of tracing.
- **Impact on testing**: the target's risk control may block outright because of "IP reputation". When you hit site-wide 403s, first determine whether it is an
  IP reputation problem instead of blindly swapping the payload.
- **Forensic value**: the IP in the logs is only a weak identifier; it only becomes meaningful once bound to an account, a device and money.

## 2. Anonymous cards: cat pools and SMS-receiving platforms

- **Cat pool**: multi-port devices sending and receiving SMS in bulk; card machine separated, remotely controlled.
- **SMS-receiving platform**: number pool + SMS callback + billing and settlement. The number — project — card supplier three-way relation is the core of its admin panel.
- **Card sources**: carrier cards, IoT cards, virtual carriers, overseas cards, cloud vendor privacy numbers.
- **Recognition**: virtual number ranges, IoT card ranges, high-frequency registration with the same number.
- **Forensic value**: the commission records number → card supplier → platform are part of the fund chain.

## 3. Anonymous devices: cluster control / cloud control

- Cluster control: PC control host + phone modules; cloud control: the control host is on the public Internet, devices are decentralized.
- Box control: integrated motherboard + screen/battery trimming + memory cloning to cut cost.
- Protocol-level cloud control: leaves the real device behind and sends packets directly — detection shifts to protocol fingerprints and behavior sequences.
- **Impact on testing**: the device side is usually not exposed directly on the public Internet; what you can reach is often the **management admin panel**,
  which is exactly one of the breakthroughs.

## 4. Anonymous money: fourth-party payment and payment relay

- Fourth-party payment: unlicensed, aggregates WeChat / Alipay channels and resells them, taking roughly 1%–2.8% commission.
- Payment relay: merchant → fourth party → code supplier / agent → collector's personal account, aggregating tier by tier.
- Technical capability: multi-channel aggregation, dynamic routing / weights, risk-control rules, collect-and-pay-on-behalf split settlement, reconciliation.
- **Impact on testing**: payment callbacks and order state machines are the most common logic vulnerability surfaces; verify with the minimum amount only,
  and never create real fund movements.
- **Forensic value**: order number, merchant number, receiving account and on-chain TXID are the four elements of fund evidence.

## 5. CDN and the real IP

- The black market commonly uses Cloudflare or small domestic CDNs; the main site and the admin panel may sit under different protection levels.
- Channels through which the real IP leaks (ordered by reliability):
  1. Historical DNS / PDNS records
  2. Certificate transparency logs (other domains with the same certificate)
  3. Subdomains not placed behind a CDN
  4. Mail headers (the sending mail server)
  5. Same-C-segment neighbouring sites
- **Note**: obtaining the real IP does not mean you may attack it — it can only be tested while inside the authorization scope.

## 6. Anti-red / anti-ban (countermeasures against WeChat domain blocking)

- On the WeChat side there are roughly three layers: static blocklist + content scanning + propagation behaviour risk control.
- Black-market countermeasures: separate the sharing domain from the landing domain, rotate second-level domains, use jump pages, domain-check interfaces, block report entries.
- **The main domain and the second-level domain are not linked on the blocklist**, which is the premise of wildcard-resolution abuse.
- **Impact on testing**: the same business may have a large number of "one-off domains", so aggregate during mapping by
  "same template / same certificate / same receiving account" instead of searching by domain.

## 7. Domain system

- Wildcard resolution, bulk rotation, short domains, shell companies for filing, old domains used as jump hosts.
- **Recognition**: many random subdomains under the same main domain, bulk domains with concentrated registration times.
- **Forensics**: whois history + PDNS + certificate logs form the timeline.

## 8. Evasion and distribution

- Clone apps (side A / side B), hardened shells, super signing / TF signing / enterprise signing, H5 / PWA landing pages.
- **Impact on testing**: prioritize static analysis on the app side (hash / signature / permissions / embedded addresses / protocols),
  dynamic analysis must be isolated.

---

## Three deductions for the penetration strategy

1. **Do not fight the CDN head-on**: the main site has the strongest protection, look first for subdomains not behind a CDN, the admin panel, or neighbouring sites.
2. **Do not look for kin by domain**: aggregate by template hash, certificate and receiving account, only then can you find the same batch of assets.
3. **Do not use the IP as the sole identifier**: second-dialing makes IPs meaningless, accounts / devices / money are the stable identifiers.

## Sources

- Second-dial IP (Tencent Cloud): https://cloud.tencent.com/developer/article/2013313
- Principles of WeChat domain anti-red: https://blog.csdn.net/2503_92231666/article/details/148672205
- Attack and defence of black-market resource layers (Anquanke): https://www.secrss.com/articles/14533
- Card supplier ecosystem (Anquanke): https://www.secrss.com/articles/56050
