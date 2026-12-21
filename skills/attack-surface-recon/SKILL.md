---
name: attack-surface-recon
description: Call this skill when doing external attack surface reconnaissance at the start of a task or when entering a new asset domain — ownership verification via ICP filing / certificates / whois / ASN, subdomain and port enumeration, fingerprinting and sensitive file discovery, asset ingestion and coverage planning. Use when the intent involves recon / asset discovery / subdomains / fingerprints / port scanning.
tags:
  cwe: [CWE-200]
  attack: [T1595, T1590, T1592, T1596]
  class: [recon, asset-discovery, fingerprint, attack-surface]
---

# Attack Surface Reconnaissance Methodology

## Target deliverables (every recon must hand these over)

1. New assets with clear ownership (domain/IP/service/endpoint) — confirmed through the ICP filing / certificate / whois / ASN evidence chain, then `insert_assets`;
2. A fingerprint for every asset (status code/title/Server/tech stack/CDN/WAF);
3. A list of untested assets (the input of `list_untested_assets`);
4. One fact stating the coverage scope and the conclusion (including the failed items, to prevent repeated scans).

## 1. Ownership verification (prove ownership first, then talk about testing)

- ICP filing: query the MIIT filing database to confirm the sponsoring entity;
- Certificate transparency: `crt.sh` / `certspotter` to look up certificate SANs (one of the most reliable subdomain sources);
- whois / ASN: `whois <ip>`, `whois -h whois.radb.net <ip>`, confirm the IP ownership and the network range;
- Reverse DNS, favicon hash (`mmh3`/`whatweb`), page copyright / filing number;
- **Sharing an IP alone is not proof of ownership**: third-party business on the same IP must not be brought into scope (write a fact noting "same IP, not the same entity").

## 2. Subdomains and the domain surface

- Passive: crt.sh, `subfinder -d domain -all`, `amass enum -passive -d domain`;
- Active: `dnsx`/`naabu` to confirm liveness, `ffuf -w <wordlist> -u https://FUZZ.domain` for virtual host enumeration;
- Wildcard resolution check: does a random subdomain resolve (prevents false positives);
- Wildcard certificates may mask real subdomains, watch the **other domain names** in the SAN list (often old or alias domain names).

## 3. Ports and services

- Full-port fast scan: `nmap -p- --min-rate 2000 -T4 <ip>`; service identification `nmap -sV -sC -p<ports> <ip>`;
- masscan to converge on a large range: confirm the authorized range first, `masscan -p80,443,8080,8443 <cidr> --rate 1000`;
- Non-standard ports of interest: `8080/8443/8888/7001(WebLogic)/9200(ES)/6379(Redis)/27017(Mongo)/2375(Docker)/9090`;
- Direct service connection evidence: unauthorized Redis `redis-cli -h ip info`, ES `curl ip:9200/_cat/indices`.

## 4. HTTP fingerprinting (batched, keep the evidence)

- Platform tool: `http_probe` probes liveness for a batch of URLs, returning one JSON line each (status/bytes/ms/title/server/ct/redirect);
- Supplementary: `whatweb -a3 <url>`, `httpx -title -tech-detect -status-code -web-server`;
- What to watch: frameworks (Spring/Vue/React/ThinkPHP/RuoYi), middleware (Tomcat/Nginx/IIS),
  WAF/CDN (response header / block page characteristics), debug endpoints (`/actuator`, `/druid`, `/swagger-ui`);
- favicon hash and Shodan/FOFA reverse lookups can serve as same-origin fingerprints (use the corresponding tool/API when needed).

## 5. Sensitive files and information leakage

- Common: `/robots.txt`, `/sitemap.xml`, `/.git/config`, `/.svn/entries`, `/.env`,
  `/backup.zip`, `/www.zip`, `/db.sql`, `/.DS_Store`, `/phpinfo.php`;
- Swagger/OpenAPI: `/swagger-ui.html`, `/v2/api-docs`, `/openapi.json` (getting them means you have the full interface panorama);
- Spring: `/actuator`, `/actuator/env`, `/actuator/heapdump` (contains keys, high severity evidence);
- Frontend bundles: interface prefixes in `.js`, AK/SK, test environment domain names, sourcemaps (`.map` can directly restore the source code).

## 6. Coverage and ingestion

- Ingest new assets: `insert_assets` (type/name/owning company); out-of-scope ones are only recorded, not tested;
- Use `list_untested_assets` to find missed assets, and pick the next batch by "clustering by common prefix + sinking to static analysis";
- Check coverage through the coverage in `graph_overview`; do not rescan already-tested assets just to push the number to 100%;
- Task constraints (registered in `set_constraints`) take priority over any scan plan: only scan the allowed ports / ranges.

## Discipline

- Passive before active, light before heavy (avoid triggering a ban with full-port + large wordlist right away);
- Record a fact for every failed probe as well ("subdomain X does not resolve", "port Y filtered"), to reduce repetition;
- Stop and record immediately when you identify third-party assets / cloud hosting boundaries.
