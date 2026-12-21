---
name: component-vuln-intel
description: Call this skill when you have a component fingerprint or version number and need to determine whether a known CVE exists, find a PoC or decide whether it is worth attacking — the standard usage of the built-in vulnerability intelligence (search_vulns/get_vuln/get_poc/scan_with_nuclei), version range determination and false positive avoidance. Use when the intent involves known vulnerabilities / CVE / version matching / PoC.
tags:
  cwe: [CWE-1104, CWE-1395, CWE-1035]
  attack: [T1190, T1203]
  class: [vuln-intel, cve, fingerprint, exploit-selection]
---

# Component Vulnerability Intelligence (use the built-in platform capability, do not report CVEs from memory)

## Why the tool and not your own head

The version ranges of CVEs in the model's memory are frequently wrong or outdated. The platform intelligence database (NVD + CISA KEV + GHSA + PoC aggregation)
is the only trustworthy source: **`search_vulns` first, then decide whether to attack**.

## Standard workflow

1. **Get the fingerprint right**: component name + exact version (`Server: nginx/1.18.0`, `X-Powered-By`,
   `/actuator/info`, favicon, static resource hash, error page version number). If the version is uncertain, find a way to make it certain first;
2. `search_vulns` query: returns the CVE, CVSS, KEV (exploitation in the wild), the three-state `version_in_range`;
3. `get_vuln` for the details and the affected range description; `get_poc` to find public PoC / exploit links;
4. After a hit, **behavioural verification is mandatory**: `scan_with_nuclei` or a manually constructed request; the vulnerability only counts once you have the response characteristics;
5. When calling `report_finding`, state: component + version, CVE number, verification method, real response evidence.

## The three traps of version range determination

- **Distribution backports**: RedHat/Debian move the patch back to old version numbers, so a version match ≠ a vulnerability;
  the evidence must show "behavioural verification", a pure version number will be rejected by the platform's mechanical verification gate;
- **The version number is untrustworthy**: many products change or hide the version (`Server: nginx` with no version, `X-Powered-By: PHP`);
  in that case you can only test by behaviour (whether the endpoint exists, error characteristics);
- When `version_in_range` returns "possibly affected": write a fact noting "the version may be affected, behaviour not yet verified",
  then decide whether to invest in verification; do not report a vulnerability directly.

## Correct use of nuclei

- Confirm the template coverage first: `nuclei -t <matching template/tag> -u <url> -severity high,critical -stats`;
- The platform tool `scan_with_nuclei` assembles the command and keeps the traffic; when running it yourself, write the result to a file and then `save_evidence`;
- When the platform has an egress proxy configured, always append `-proxy "$EGRESS_PROXY"` to manual `nuclei` commands; `scan_with_nuclei` already includes it, do not add it twice.
- A template hit ≠ a vulnerability: check whether the request/response really triggers (some templates only match the version banner);
- For high severity templates (such as RCE), confirm the target is authorized and that business is not affected before executing.

## PoC usage discipline

- Public PoCs often carry callback / file-writing behaviour: read the code first and confirm it will not damage the target (no rm / no encryption / no bulk operations);
- When OOB is needed, use the platform callback (`listener_start` or interactsh) to keep the evidence;
- Record a fact for a failed exploit as well (which step failed, error characteristics), so nobody repeats the same attempt.

## High-frequency component priority list (look at these first)

- Web containers / frameworks: Tomcat, WebLogic, Spring(Boot), Struts2, ThinkPHP, RuoYi, JeecgBoot;
- Middleware / reverse proxies: Nginx, Apache, IIS, Kong, Nacos, Consul;
- Ops surfaces: Jenkins, GitLab, Zabbix, Grafana, Kibana, Druid, Actuator;
- Components: Fastjson, Log4j2, Shiro, XXL-JOB, RabbitMQ, Redis, Elasticsearch, MinIO;
- Office/OA: Seeyon, Weaver, Tongda, Landray (high frequency in domestic SRC).

## Reporting wording

- The title states "component + version + CVE + impact"; the evidence contains the request/response or the nuclei output;
- A KEV hit must be specially marked as "exploitation in the wild";
- A version match with no obtainable real impact: medium + "version match, behaviour not verified", and give the retest steps.
