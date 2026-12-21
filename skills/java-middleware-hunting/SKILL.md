---
name: java-middleware-hunting
description: "Invoke this skill for Java middleware/framework work (Shiro/Fastjson/Log4j/Spring/Nacos/WebLogic/Jenkins/Confluence): when the fingerprint shows a Java stack, when a component CVE has to be judged, when looking for deserialization/Actuator surfaces, or when deciding which chain to hit first."
tags:
  cwe: [CWE-502, CWE-94, CWE-306]
  attack: [T1190, T1059]
  class: [java, middleware, deserialization, cve]
---

# Java middleware special focus

## Fingerprint first, then version, then behavior

1. **Fingerprint**: `Server`/`X-Powered-By`, error pages, cookies (`rememberMe`), static resource versions,
   favicon hash, Actuator/login page copyright.
2. **Components and versions**: Shiro, Fastjson, Log4j2, Spring Boot, Tomcat, WebLogic, Nacos,
   XXL-JOB, Jenkins, Confluence, GitLab.
3. **CVE process**: `search_vulns` → `get_vuln` → `get_poc` → behavior verification;
   version ranges, backports and KEV decisions all follow `component-vuln-intel`, not repeated here.
4. **Behavior verification**: OOB (DNS/HTTP) first, then a harmless echo (echo marker); a version match is not a vulnerability.

## High-frequency surfaces and verification order

| Surface | Do this first | Pass criterion |
|---|---|---|
| Shiro | `rememberMe=deleteMe`, watch the response | The cookie is handled by Shiro + OOB/echo |
| Fastjson | `@type` probe + OOB | OOB hit / reproducible on that version |
| Log4j2 | inject JNDI in the header/parameter/UA | Your own OOB receives the request |
| Actuator | `/actuator/env`, `/actuator/heapdump` | Anonymous read of the real configuration |
| Nacos | `/nacos/v1/auth/users` and the like | Anonymous returns users/configuration |
| WebLogic | console + T3 handshake | Version + behavior verification |
| Jenkins | script console/CLI | Harmless `println` echo |
| Confluence | `/rest/api/`, `/setup/` | Version/plugin behavior verification |

## False positives

- A WAF uniform 403/200 login page → change the path/encoding first to confirm whether it is a real entry point;
- The version number is visible but the vendor already backported → behavior verification is mandatory;
- Credentials in heapdump/env must record their origin and their usability (can they log in / call the API); pasting the string alone is not an impact.

## Reporting format

Component + version + CVE/configuration + verification method (OOB/echo/dual outbound) + impact + fixed version/configuration.
Mark a KEV hit as "exploited in the wild"; a version match alone is written as medium + "behavior not verified".
