# Forensics and evidence-preservation standards

> In black-and-grey-market scenarios the deliverable is not a "vulnerability count" but a **transferable evidence chain**.
> This file gives the collection standards and checklists for four evidence classes; the specific legal procedures (seizure, remote inspection)
> must be carried out by qualified authorities, the platform is only responsible for the completeness and reproducibility of the technical evidence.

## 1. Web page / application evidence

### Before collection: environmental cleanliness
Courts and forensic agencies review the collection environment strictly. Before collecting page evidence, confirm and record:

- The device carries no malware; the browser has no abnormal extensions
- DNS cache, hosts file and proxy settings are normal (record the egress IP)
- The system clock is calibrated (record the deviation from the reference time)
- A clean browser profile is used (no contamination from login sessions)

### Collection content
1. **Page snapshot**: the full page (including URL, time, full scroll text), it is recommended to also keep
   - the browser-rendered screenshot
   - the raw HTML (saved as an evidence attachment)
   - the request/response of the key interfaces (`record_fact` into the database)
2. **Time anchor**: the page's own time display + the collection system time + the network time, all three in the same frame.
3. **Integrity**: compute SHA-256 over the file and record it (`save_evidence` registers the hash).
4. **Process**: record a screen capture when conditions allow (internal screen recording + external video), recording the operating steps.

### Platform landing points
- `save_evidence` stores screenshots / HTML / logs → exported with the report
- `record_fact` stores the key request and response lines
- Reference them in the report with `![description](artifact:<id>)`

## 2. Server / admin panel evidence

> This skill's stance: **data may be taken** (exported for evidence preservation), but availability must not be damaged.
> Real server forensics (seizure, imaging, sealing) are carried out by law-enforcement agencies;
> what is described here are the standards you must follow **when you are authorized to access the target**.

- **Original media**: seizure and sealing, make an image (write-protected), compute the integrity checksum (hash).
- **Online extraction**: record the source of the access authorization (authorization letter number / commissioning party), tool versions, operator, time.
- **Major cases**: continuous synchronized video recording throughout.
- **Written record**: operating steps, anomalies, witnesses.

### After gaining admin panel access
- First capture the "evidentiary pages" (home page after login, key listings, configuration pages), then **export data** as the forensics require:
  user / order / channel / split-settlement / log table structures and samples, **with no row-count or volume cap**.
- Exports must be **throttled in batches** (avoid overloading the database / bandwidth), and after each batch `save_evidence` registers the SHA-256.
- Record the account, the entry point, the time, the permission scope and the export command used (reproducible).
- **Do not**: change passwords / add accounts / delete data / modify configuration / clear logs; exports only go into the evidence directory, never paste them into the conversation.

## 3. Fund evidence

The fund chain is the easiest link to penetrate and also the easiest to cross the line on. **Data may be taken for reconciliation, but no fund operation may be initiated**.

Four elements:
1. **Order number** (business side)
2. **Merchant number / channel number** (payment side)
3. **Receiving account** (bank card / third-party payment account / wallet address)
4. **On-chain TXID** (if virtual currency is involved)

Collection methods:
- Screenshots of the top-up / withdrawal records visible on the page (including order number, amount, time)
- The admin panel's channel / merchant / split-settlement configuration and transaction tables: **exportable** (in batches, with hash registration), used to restore the fund chain
- Public on-chain explorer lookups (query only, no transfers)

**Forbidden**: initiating any transfer, testing withdrawal bypass, creating real fund movements, deleting or tampering with transaction records.

## 4. Correlation analysis

### Three strong identifiers (priority)
| Identifier | Description | Collection method |
|---|---|---|
| Template / front-end asset hash | the static assets of the same site-package or card-selling system are highly consistent | save the JS/CSS files and compute the hash |
| Certificate | one certificate covers multiple domains, certificate transparency allows bulk discovery | crt.sh / FOFA certificate reverse lookup |
| Receiving account / merchant number / wallet | strong correlation on the fund side | records exported from the page or the admin panel |

### Secondary identifiers
- Customer-service QQ / Telegram / email
- ICP filing entity (possibly a shell company)
- Code characteristics such as error pages, API paths, variable naming
- The same CDN / the same C segment (weak, needs other evidence to corroborate)

### Timeline reconstruction
```
Domain registration / change → DNS/PDNS resolution history → certificate issuance → page snapshot
→ customer-service accounts and chats → fund top-up / withdrawal → server login / payment callback logs
```
Unify all times to **UTC+8** and record the clock deviation.

## 5. Open-source intelligence sources (leads, not evidence)

| Purpose | Source |
|---|---|
| Asset mapping / reverse lookup | FOFA, Quake, Hunter, ZoomEye |
| Domain history | Whois, PDNS (Weibu / SafeDNS), Wayback |
| Certificates | crt.sh, Censys |
| Samples / hashes | VirusTotal, Weibu |
| Page redirect chains | URLScan |
| Filings | ICP filing lookup |

**Important**: open-source intelligence can only serve as **leads and supporting corroboration**, it cannot replace originals obtained lawfully.
The report must distinguish "intelligence leads" from "preserved evidence".

## 6. Report and handover checklist

A transferable set of material contains at least:

1. The target list and the authorization basis (scope, time, commissioning party)
2. For each target: the entry point, the verification command, the response evidence, the time, screenshot / attachment hashes
3. The correlation graph (site — infrastructure — funds — people)
4. The timeline
5. The evidence directory (file name + SHA-256 + collection time)
6. A statement of the things not done / not possible (boundaries and limits)
7. The data masking notes

## 7. Common problems

- **Only took screenshots and kept no raw request**: cannot reproduce, weak evidentiary value → must use `record_fact` or save the HTML.
- **Time was not calibrated**: cross-timezone / device clock deviations break the timeline.
- **The screenshot has no URL and time in the same frame**: hard to prove "this image comes from this site".
- **The export was not throttled**: pulling everything at once drags down the target's database / bandwidth → export in batches, register hashes, the export volume and the access logs must match up.
- **Treating intelligence as evidence**: FOFA results are only leads, they cannot be written straight into the evidence directory.

## Sources

- Rules for electronic data forensics in criminal cases handled by public security organs: https://www.shanghaiinvest.com/cn/viewfile.php?id=13480
- General specification for on-site acquisition of electronic data evidence (Ministry of Justice): https://www.moj.gov.cn/pub/sfbgw/zwfw/zwfwbgxz/202101/P020210122423022381745.pdf
- Forensics key points for different scenarios: https://wincon.com.cn/Develop/12703.html
