# Desktop task folder (permanently enforced · task root format)

> Enforced by the user (re-confirmed on 2026-08-04; **hardened again on 2026-08-04: a separate `js/` + the assets hold only public URLs**):  
> When you are given a task, **create the task root directory on the desktop in a format like "{target}_SRC_hunt"**; the subfolders are clearly separated and the rules are clear.  
> **Forbidden** to pile the reports / scripts / assets / js directly on the desktop root; **forbidden** to just drop a flat `xxx_dig` and shove the reports into the dig to make do.

---

## 1. Standard directory format (permanent template)

Desktop task root naming: `{target/topic}_SRC_hunt` or an equally clear name.

**When opening a new task these must all be created together:**

```
Desktop\{task-name}_SRC_hunt\
  README.md          ← task description, directory structure, progress, resume command
  assets\            ← the "publicly huntable URL assets" found during the hunt (domain / URL list)
  js\                ← the JS source files extracted / downloaded from the site (for analysis)
  reports\           ← the formal reports
  {short-name}_dig\  ← scripts, queue, state, findings, logs, temporary probes
```

**Reference example (must be aligned):** `Desktop\{target}_SRC_hunt\`

| Subdirectory | What goes in it | What does not go in it |
|--------|--------|----------|
| `assets/` | The list of publicly huntable URLs / domains (the target assets discovered and settled during the hunt: the url list, subdomains, the interface entry URLs, the attackable surfaces in the FOFA export, etc.); **free roaming also requires `seed_queue.md`** (business names / brands / SRC domains / wholly owned domains + pending/doing/done, see dig-scope §1.4; no upper limit on the number) | **Forbidden** to put the extracted `.js` here; reports and scan-running scripts are forbidden |
| `js/` | The JS files **extracted / downloaded** from the target site (LinkFinder / manual traffic capture / the front-end bundles downloaded in bulk), used for reverse engineering the interfaces | Formal reports are forbidden; putting the "URL asset list" here is forbidden |
| `reports/` | The formal reports `.md` (file name = the vulnerability title) | Scripts, state, half-finished logs, raw JS |
| `{name}_dig/` | The dig scripts, queue/state/findings, the small verification scripts, the logs, the temporary probes; **a new task must have `thread-must-read.md` (the iteration gate, see `hunt-iter`)** | The final delivered reports; **the finalized extracted JS belongs in `js/`, do not just pile it in the dig and treat it as an asset** |
| `README.md` | The structure description, the progress table, the resume command, the collection discipline; **it must have the iteration gate line** (see `hunt-iter.md`) | — |

### 1.1 Assets vs js (must be kept apart)

| Content | Correct path |
|------|----------|
| The publicly huntable URLs / domains / entry list (the surfaces found during the hunt that can still be attacked) | `assets/` |
| The `.js` source files pulled from the pages / the CDN | `js/` |
| The temporary downloads, the half-done ones, the JS/HTML caches used only for a single probe | They may first be in `{name}_dig/`; **the official extractions that have analytical value → move them into `js/`** |

**Forbidden (named by the user):** throwing the extracted JS into `assets/` again.

---

## 2. Hard rules

1. **One directory per task**, create it right at the start, then start producing.
2. **Four kinds of subfolder + dig**: `assets/` + `js/` + `reports/` + `{name}_dig/` — **the rules are clear, nothing is mixed**.
3. The report path is fixed: `{task root}/reports/`; in the scripts `REPORT_DIR` must point here.
4. The extracted JS path is fixed: `{task root}/js/`; the download / extraction scripts output here by default.
5. The URL asset path is fixed: `{task root}/assets/`; only lists of publicly huntable URLs / domains, no JS files.
6. Resuming, increments, Pass2/3/4 → **still go into the same task root**, do not open scattered desktop files.
7. On the desktop root it is **forbidden** to drop report `.md` files, queue, state, scattered py/js.
8. When the user has already specified a path, the user wins; when not specified → this format.
9. **A new task must carry the iteration gate:** create `{name}_dig/thread-must-read.md` at the start and write "for the iteration see `hunt-iter.md`". Pin the same sentence at the top of `README.md` and of the free roaming `assets/seed_queue.md`. The delivery when spawning a sub-thread must contain the iteration. The clauses live only in `hunt-iter.md`.

---

## 3. When the user says "cleanup" (operations)

The criterion is only the "Cleanup" row of `vuln-report-format.md`. This file only says how to delete, what to delete, and that the browser must not be touched.

Deciding that there is a report: `{task root}/reports/` exists and holds at least 1 formal report `.md`. The folder does not exist or is empty = no report.

### 3.1 No report → wipe the whole root

| Action | Description |
|------|------|
| **Delete the whole task root directory** | Remove the whole `Desktop\{task}_SRC_hunt\` tree |
| Everything inside it | `assets/`, `js/`, `{name}_dig/`, `README.md`, the process junk etc. are **deleted as well**, the assets are not kept separately |

Applies to: tasks without a vulnerability, tasks that only ran dig / assets / js without delivering a report, an empty `reports/` folder.

### 3.2 There is a report → keep only "assets + reports"

| Keep (deleting is forbidden) | Delete (may be cleaned) |
|----------------|--------------|
| `{task root}/reports/` and all the files in it | the whole `{name}_dig/` folder |
| `{task root}/assets/` and all the files in it | the whole `js/` folder |
| The task root directory itself (the shell stays) | `README.md`, other scattered scripts / logs / temporary files |
| | The task-related junk that was mistakenly dropped on the desktop root |

When there is a report: **forbidden** to delete `reports/`, `assets/`; **forbidden** to move the reports / assets away and then delete the whole task root.  
The shape after the cleanup:

```
Desktop\{task}_SRC_hunt\
  assets\   ← keep
  reports\  ← keep
```

(No `js/`, no `*_dig` and no README is fine as well.)

### 3.3 Scope

1. The user says "cleanup" and **names the task** → only handle that task root.  
2. The user says "cleanup" and means **all the task folders / going through the rules once** → every `*_SRC_hunt` on the desktop (and the equivalent task roots) is handled one by one per §3.1 / §3.2.  
3. Directories that are **not** task folders (tools, SRC document material folders, ordinary software installers, etc.) **must not** be mistaken for a task root and deleted.  
4. The **files** of this round's snapshot/console under the session **desktop** `.playwright-mcp` may be cleaned (only the temporary screenshots / logs inside that directory).

### 3.3.1 Browser account passwords and configuration — permanently forbidden to clean (named by the user on 2026-08-04)

> The user is explicit: **from now on, do not clean the account passwords saved by the browser.**

When cleaning, it is **forbidden in all cases** to touch, delete, reset or wipe the following objects (even if the user only says "cleanup"):

| Forbidden object | Description |
|----------|------|
| The accounts / passwords / autofill saved by the browser | the Chrome/Edge password store, Login Data, Autofill |
| The browser user profile directory | `User Data`, `Default`, Profile, `Login Data`, `Web Data`, the whole Cookies store folder |
| The profile of the real browser connected via CDP/9222 | `ClearBrowserCookies` on the whole store is forbidden, turning off "save password" is forbidden, wiping the credentials is forbidden |
| The credential store in the Playwright persistent context | clearing the logins in the storage state that the user depends on is forbidden (the temporary cookie files inside the task dig may be deleted together with the dig) |

**The browser-related junk that may be cleaned (only these):**

- The **snapshot / console temporary files** under the desktop `Desktop\.playwright-mcp\` (page snapshots, console exports)  
- The process cookie texts and the probe caches inside the task `{name}_dig/` (**not** the browser password store)

**Forbidden** to execute for the "cleanup": closing the browser user profile, deleting the Profile, `Clear-Site-Data` for the whole site, resetting the browser, clearing "passwords and forms", doing a global storage clear on the 9222 browser.

### 3.4 Execution order

1. List the task roots to handle (named or the `*_SRC_hunt` on the desktop etc.)  
2. For each task root check whether `reports/` **has files**  
3. **No report** → `Remove-Item` the whole task root  
4. **There is a report** → only delete dig / js / README / the rest; **lock and keep** `reports/` + `assets/`  
5. If there is a report but no `assets/` folder → you may keep an empty `assets/` or not create it; **never touch `reports/`**  
6. The browser: only the temporary snapshot/console of the desktop `.playwright-mcp` may be cleaned; **never touch the password store / Profile**

### 3.5 Self-check (before cleaning)

- [ ] Did you first count whether there are files in `reports/`?  
- [ ] When there is no report, did you delete the whole root (including assets/js/dig)?  
- [ ] When there is a report, did you keep only `assets/` + `reports/`, without deleting a report by mistake?  
- [ ] Did you mistake a non-task directory (such as an `SRC-docs` material folder) for a task root and delete it?  
- [ ] **Would you mistakenly clean the account passwords / Profile / Login Data saved by the browser? If forbidden, continue.**

---

## 4. Self-check (before writing files / delivering a report / opening a new task)

- [ ] Does `Desktop\{task}_SRC_hunt\` already exist (or an equivalent structure specified by the user)?  
- [ ] Do you have `assets/` `js/` `reports/` `{name}_dig/` `README.md`?  
- [ ] Is the extracted JS only in `js/` (**not** in `assets/`)?  
- [ ] Is `assets/` only a list of publicly huntable URLs / domains?  
- [ ] Are the reports only written in `reports/`?  
- [ ] Are the dig state and the scripts only in `{name}_dig/`?  
- [ ] Did something land on the desktop root by mistake? If so **move it into the matching subfolder** (not deleting it to make do)

---

**In one sentence:** opening a new task = `README + assets (public URLs) + js (extracted JS) + reports + *_dig`; **the JS never goes into the assets**. The cleanup criterion is only `vuln-report-format`.
