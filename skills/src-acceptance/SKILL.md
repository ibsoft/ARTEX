---
name: src-acceptance
description: Invoke this skill before submitting to SRC / customer acceptance — check from the receiver's point of view whether the vulnerability is "evidence-complete, impact verifiable, unmasked, reproducible", list the gaps that will get the report rejected, and give the actions that close them.
tags:
  cwe: []
  attack: []
  class: [acceptance, evidence, src, quality-gate]
---

# SRC Acceptance Standards (the pre-submission quality gate)

> The receiver only accepts "a reproducible real impact". Each item below is a hard reason for rejection; check them one by one before submitting.

## 1. Required material (any omission gets it rejected)

1. **Vulnerability title**: system + function + flaw + impact, do not write "suspected/probably exists";
2. **Target**: full URL/Host/IP, port, method, parameters;
3. **Identity and prerequisites**: anonymous/ordinary user/administrator, account, Cookie/token, network position;
4. **Reproduction steps**: numbered steps, each one executable; include the raw request (request line + headers + Cookie + body);
5. **Response evidence**: status code, key response headers, full response body or the dataset;
6. **Impact proof**: how many records were read / which fields, what test object was written and read back, the permission difference, the command output;
7. **Data volume**: ≥10 deduplicated records or the full set / total count; only 1 record is not accepted;
8. **Unmasked**: the original values of the target data; if `***`/`[redacted]`/`masked`/pixelation appears, it counts as not having obtained the data;
9. **Reproduction command**: curl/sqlmap/nuclei/python that can be run directly, noting the expected output characteristics;
10. **Attachments**: a screenshot containing the URL/key fields; the dataset artifact id + sha256; the traffic baseline/proof;
11. **Verification time**; 12. **Fix suggestion**; 13. **Unverified scope** (if any).

## 2. Acceptance thresholds by severity

| Severity | Minimum evidence |
|---|---|
| critical | Unauthorized / low-threshold RCE or administrator takeover; bulk sensitive data (≥1000 records or the full set + fields + sample); fund/order tampering that can be read back; command output + permission level |
| high | Unauthorized read of another user's sensitive data (≥10 records or the full set), arbitrary file read/write proof, restricted command execution, backend administrator privilege; a two-identity comparison |
| medium | Unauthorized access / injection requiring prerequisites, information leakage containing sensitive fields, stored XSS affecting an administrator; the raw request/response is present |
| low | Minor information leakage / configuration issue; a reproducible request and an impact statement |

## 3. Immediate rejection items (red lines)

- Only a version/banner/CVE match, without behavioural verification;
- Only 1 record / 1 screenshot, without the total count / fields;
- The evidence is overwritten by `***`, `[redacted]`, pixelation;
- No raw request/response, only the text "returned success / the vulnerability exists";
- An unauthorized access class with only one identity and no permission matrix;
- A write class without a self-created test object / read-back / cleanup, or one that touched production data;
- The reproduction command does not run or is inconsistent with the actual evidence;
- Writing "suspected/probably/theoretically" as confirmed;
- The report content does not match the finding evidence / traffic.

## 4. Closing actions (by gap)

- Missing data volume → use pagination / a time window / the export interface to get the full set, count the total and the fields, save the raw response;
- Missing permission → run a matrix on the same interface with the four identities anonymous/A/B/administrator;
- Missing write proof → create a unique marker test object, read it back after writing, record the before/after values and clean up;
- Missing command execution → prove the privilege with `id`/`whoami`/`hostname` + reading the first few lines of a sensitive file;
- Missing reproduction → paste the command that was actually executed verbatim and mark the expected output;
- Missing attachments → register the dataset/screenshot with `save_evidence`, record the sha256 and the artifact id;
- Missing traffic → bind the baseline and the proof with `traffic_refs`.

## 5. Pre-submission self-check

- [ ] `evidence_check` returns `src_ready=true`, or the missing items have been explained one by one
- [ ] Every vulnerability has "raw request/response + reproduction command + impact proof"
- [ ] Data classes have the total count / fields / unmasked sample; unauthorized access classes have the identity matrix; write classes have the read-back
- [ ] The report is consistent with the finding evidence, the traffic and the artifact
- [ ] The unverified scope is stated truthfully, nothing untested is written as confirmed
