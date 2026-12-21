---
name: cn-oa-hunting
description: "Invoke this skill for the dedicated domestic OA/ERP/reporting product hunt (Seeyon, Weaver, Tongda, Landray, RuoYi, JeecgBoot, Yonyou, Kingdee, FanRuan, Sangfor, Hikvision/Dahua) — call it when the fingerprint hits these products and you need to judge the unauthorized access / upload / deserialization surface."
tags:
  cwe: [CWE-306, CWE-434, CWE-502, CWE-89]
  attack: [T1190, T1059]
  class: [cn, oa, erp, middleware]
---

# Domestic OA/ERP/Reporting Product Hunt

## General workflow

1. **Fingerprint**: the login page copyright / static resources / path prefix (`/seeyon/`, `/wui/`, `/general/`,
   `/ekp/`, `/jeecg-boot/`, `/webroot/decision`); record the product and version.
2. **Unauthorized surface**: login / registration / password recovery / interfaces / file download / upload / scheduled tasks / reports.
3. **Version matching**: `search_vulns` for vendor / product / CVE; NVD coverage of domestic products is incomplete,
   so the vendor advisory + behavioural verification is authoritative. See `component-vuln-intel` for the CVE workflow details.
4. **Behavioural verification**: unauthorized data, upload parsing, SQL boolean/time, deserialization OOB;
   for each class send the minimal request first, then widen according to the response.
5. **Evidence**: request/response, account role, timestamps, file hash; for uploads use a test file with a unique marker.

## Product quick reference (start with these entry points)

| Product | Common entry points | Verify first |
|---|---|---|
| Seeyon | `/seeyon/`, `/seeyon/rest/`, `ajax.do` | Unauthorized interfaces, upload |
| Weaver | `/wui/`, `/weaver/`, `/mobile/plugin/` | Unauthorized access, file read/upload |
| Tongda | `/general/`, `/ispirit/`, `/module/upload` | Login bypass, upload |
| Landray | `/ekp/`, `/ekp/sys/`, `/ekp/interface/` | SSRF, upload, unauthorized access |
| RuoYi | `/prod-api/`, `/druid/`, `/tool/gen` | Druid, unauthorized interfaces |
| JeecgBoot | `/jeecg-boot/`, `/jmreport/`, `/sys/common/upload` | SQLi, upload, unauthorized access |
| Yonyou | `/nc/`, `/portal/`, `/nccloud/` | Unauthorized access, deserialization |
| Kingdee | `/eas/`, `/k3cloud/`, `/KDService/` | Unauthorized access, upload |
| FanRuan | `/webroot/decision/`, `/ReportServer` | Unauthorized system info/template |
| Sangfor | `/por/login_psw.csp`, `/cgi-bin/` | Version CVE, login surface |
| Hikvision/Dahua | `/ISAPI/`, `/cgi-bin/` | Unauthorized device info/snapshot |

## False positives

- The path returns 200 but serves the unified login page / gateway page → it is not unauthorized access;
- The version number is visible but a hotfix is already applied → verify by behaviour;
- The upload succeeds but is not accessible / not parsed → it is not RCE;
- The deserialization only yields a DNS callback, with no command/file impact → record the OOB evidence, do not write it up as RCE directly.

## Reporting wording

Product + version + entry point + verification method (unauthorized response / upload marker / SQL difference / OOB) + impact + fix
(upgraded version / disabled interface / network isolation). Domestic SRC reports attach a reproducible curl and the account role.
