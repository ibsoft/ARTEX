# Hunting scope · locked surface / free roaming (permanent)

> **Always enhance, never restrict to death** (the same spirit as `skill-as-boost`).  
> **The user should not have to notice the spinning only through "it has been a long time without a new report"** — the Agent must self-check and correct, pretending to be busy with the queue / the log is forbidden.  
> The **single-site type matrix** is consistent with `src-value-hunting.md`, this file does not shrink the types.  
> The **in-site tactics** (§4.0 making this target clear / §4.1 extracting the keys / §4.1.3 the leads from the response / §4.2.1 the differential surfaces / §4.2.3 the object graph with a session / the medium severity escalation chain / fat vs thin): section 4 of this file is authoritative; the density of the type probes follows `src-value` §3.  
> **Free roaming: as long as the user has not actively stopped it, keep digging; asking "should we continue" in the middle is forbidden.**  
> **The single-seed closed loop (2026-08-16): all the seeds follow "search one → deduplicate, drop the useless, drop the non-alive → dig out the rest → only then search the next one"; searching several seeds at once is forbidden.**

---

## 0. Decide the mode first

| User instruction | Mode | Behavior summary |
|----------|------|----------|
| A fuzzy target (only a group name, no URL list), no fixed URL list | **Free roaming** | Prepare as many seeds as you can → persist the queue → **the single-seed closed loop (search one → deduplicate, drop the useless, drop the non-alive → dig out the rest → only then search the next one)**; **searching several seeds at once is forbidden**; when continuing in an old folder, skip what has already been dug and searched; all done → random / rescan for the new ones (§1) |
| A fixed site / a fixed URL / a document URL / a URL list | **Locked surface** | **Do not proactively use FOFA to go out of scope**; the multiple hosts inside the asset cluster, the business-flow subdomains and the multiple paths of the same host **all have to be dug** |

Principle: **no surface specified = free roaming; a site / document / list specified = locked surface.** The instruction of the moment wins (if it is said on the spot to lock it down / not to roam, it overrides the default).

### 0.1 The locked surface criteria (prevent over-locking · user 2026-08-06)

What is locked is **"do not secretly turn into free roaming and FOFA the whole group"**, not pinning down the entry string.

| Locked (forbidden) | Not locked down (must be dug) |
|------------|------------------|
| FOFA / brute force scanning the whole group before entering the site, the unrelated business units | the multiple hosts that the entry brings or loads → dig them all |
| Jumping on your own to a collateral domain that is unrelated to the current asset | the subdomain, the gateway and the API domain switch after logging in / clicking a feature → follow the business flow |
| Using a document as a free roaming seed to expand the group | all the multiple paths / interfaces of the same host are expanded; the **business hosts of the same product** brought out by the JS / the configuration are included in this round |

**Counted as inside the locked surface:** the user's entry host; the business hosts in the pages / the JS / the configuration / the responses; the subdomains / the gateway that the business flow naturally leads to; the multiple hosts of the same asset cluster.  
**Counted as out of scope:** FOFAing the whole brand without entering the site; opening up an unrelated product line just because it "seems to be the same company".  
**Forbidden misunderstanding:** a locked surface ≠ only testing when the hostname matches literally; ≠ only testing the one path of the document; ≠ stopping as soon as a subdomain changes; a document means a locked surface by default, only when the user says otherwise that a group is dug is it free roaming.

**The locked surface ends:** when the matrix of the current asset cluster is done in this round you may stop or give a short report; it is not infinite free roaming.

**The order of the locked surface checklist (hard · prevents grinding the login wall on "1" and putting "important" last):**

| Do | Do not |
|----|------|
| The user marked "important assets / priority" themselves → **attack that group first** | Treating "one, two, three" as the first section that must be cleared from the top down |
| "All have to be dug" = every round will get to them; for the same skin only keep 2～3 representatives (§3.3) | Grinding the captcha / the default password of the login wall of the first checklist entry before touching CDP / BI / LIMS |
| The login shell is the same skin → the login form does not have to be dug again. What the representative site did in §4.2.2, the sibling gets with a glance at the difference (whether there are new reset / rebinding / ticket swap paths); without a new endpoint do not open another full matrix. Still compare whether `jump` / `service=` / `moduleId` is another business surface (if it is, dig it) | Opening another full matrix for every host of the same skin; skipping the whole lot just because only the login shell was compared |

It is forbidden to read §1.0.1 "do not pick the good surfaces and throw the other live URLs away" (free roaming, one seed) as meaning that a locked surface must run the full matrix in the original order.

### 0.2 The collaboration ruling (overrides the researcher "wait for continue")

| Context | Behavior |
|------|------|
| Free roaming with a fuzzy target | **Do not stop, do not ask to continue**; a missing comparison account → downgrade and test what can be tested, dig and note along the way |
| Locked surface / white box / writing code | When the checklist is exhausted or before running, you may report according to the convention of each file |
| Really missing the only technical precondition and it cannot be downgraded | After a very short error report, still dig the diggable surfaces; **using a question as a reason to stop working is forbidden** |

---

## 1. Free roaming

### 1.0 One diagram (must be gone through at the start)

```
A fuzzy target
  ├─ Is there a {target}_SRC_hunt on the desktop and it has not been cleaned up?
  │     Yes → continue the hunt: read the seed queue + covered_hosts + the reports/ + the dig STATE
  │           skip the done/cold seeds and the covered hosts; start from the pending ones
  │     No → start new: create the task root; prepare as many seeds as you can and persist them; the order may be shuffled
  │
  ├─ Does the knowledge base have the matching `*src-experience.md`? Only open it when it exists, not having one is not a gap
  │     Yes → open it in parallel with the short table; open it in a new window as well. The dedicated article = the criteria / the dead-end cluster, it is not this site's checklist and does not replace the matrix
  │
  ├─ Take the seed S (pending first; the P2 registrations are liveness-filtered first)
  │     → Only search this one S (the FOFA / the pool refill only revolves around S; the results of this seed can be paged)
  │     → The URLs that come out: deduplicate → drop the useless → drop the non-alive → the 100% holding gate
  │     → All the remaining live surfaces go through the full in-site matrix (§4) → what you break through is filed into the `reports/` per the format
  │     → The search domain R brought out by the good surfaces is only fed back into the queue, R is not searched before the remaining live surfaces of this seed are dug out (§1.1.1)
  │     → All the remaining live surfaces of this seed are dug out (or all useless / dead) → mark done → only then search the next pending one (do not ask to continue)
  │
  └─ Is the queue all done / covered is basically full and the user has not stopped it?
        → Randomly add keywords and search again  or  rescan the old seeds and only pick up what is new relative to covered host
        → When the company registry / SRC works, incrementally add the 4th level and the new business names
```

### 1.0.1 The single-seed closed loop (hard · user 2026-08-16)

> **All the seeds follow this, there is no exception.**  
> **Forbidden** to search all the seeds of the queue at once and dig afterwards.

```
Take one seed S
  → Only search this one S (the FOFA / the pool refill only revolves around S; the results of this seed can be paged)
  → The URLs that come out: deduplicate → drop the useless (§3.1) → drop the non-alive → the equity gate (§3.2.0)
  → Dig out all the remaining live surfaces (each site goes through §4.3, or it is recorded as useless / dead / a skipped same skin / already covered)
  → Only then is this seed marked done → only then is it allowed to search the next seed
```

**Forbidden:**

| Forbidden | Description |
|------|------|
| Searching several seeds in a row / searching them all at once | FOFAing the queue once to hoard a big pool and only then going back to dig |
| Switching to another seed while live surfaces remain | If there are still live URLs that were not dug after this seed was cleaned, open the next seed or the FOFA of the fed back R |
| Misreading "FOFA in batches" | "In batches" only means paging the results of **this one seed**, it is not searching several seeds in a row |

**What "digged out" is / is not:**

| It is | It is not |
|----|------|
| Every `host:port` that should be dug after the cleaning has gone through §4.3 (the checklist + the matrix + the four core techniques with differential surfaces + §4.2.2; with a session add §4.2.3; a thin surface is disproved at a glance), or it is already recorded as useless / non-alive / the same skin representative is done / the same gate is compared at a glance (§4.1.2) / globally covered | Finishing every historical path in the universe; spraying `'` once at each of 80 empty shells |
| Only after entering the site you find a dead shell, a 403 spin, the same skin → record it and you may skip that entry, it counts as handled | Running the matrix on two or three "good surfaces" and leaving the remaining live URLs to go and search the next seed |
| The pool is empty after the cleaning (all useless / all dead) → this seed is immediately done, search the next one right away | Getting the FOFA count of this seed is enough to consider it "searched, you can switch" |

**Dropping the non-alive (must be done after this seed is searched, drop them and dig the rest):**  
Not reachable / a timeout / a parking page / no business response = non-alive, do not dig it.  
401 / 403 / a login wall / an admin console challenge page = **alive**, do not throw them away as dead sites.  
**Alive ≠ worth spending time on the login form.** See §4.1.1: first find the business API / the business host after the redirect, without a session the main business is the unauthenticated hunting. For sending a session / reset / rebinding / ticket swap, when there is an entry point follow §4.2.2, without an entry point N/A, do not grind on the form. The same skin is in §3.3.

**Still allowed inside the closed loop of this seed:**

- Paging the FOFA of this seed, to fish out all the results of this seed  
- The good search domain R is persisted as pending (§1.1.1), but as long as the remaining live surfaces of this seed are not dug out **R is not searched**  
- The quota is used up: stop searching, dig the remaining of this seed that is already in the pool  

### 1.1 Prepare as many seeds as you can (hard · user 2026-08-06)

**Forbidden:** to only FOFA the user's original word; to fix the number of seeds as "at most N"; to consider the queue built once one batch is written; to never refill the queue once the company registry breaks; **to search several seeds at once and dig afterwards**.  
**Must:** after the layering, strictly follow the **single-seed closed loop (§1.0.1)**: search S → clean it (deduplicate, drop the useless, drop the non-alive, the equity gate) → dig out all the remaining live surfaces → only then search the next one. For a single site it is still §4.3 before switching to the next host inside this seed; "digged out" ≠ finishing every path in the universe.

| Dimension | Requirement |
|------|------|
| **Business names / products / sub-brands** | List as many as you can (payment / finance / cloud / chain / mobility / digital technology / international / the internal lines…); everything that can be swept up from the SRC, the official site, the news and the public registry names goes into the queue |
| **The wholly owned levels 1～4** | Child → grandchild → great-grandchild → great-great-grandchild, **dig to the 4th level as much as possible**; the entity names, the former names, the public brands / root domains are all seeds; **the equity investments do not enter** (§3.2.0) |
| **The wholly owned root domains / the registered main domains** | The big companies often have far more than 15; list whatever you can; the P2 long tail is liveness-filtered first and then FOFAed |
| **The SRC official site scope** | The business lines, the domains, the product list are **swept up completely into the queue (P0)** |

**The number: no upper limit.** The business names, the wholly owned levels 1～4, the root domains / the registrations, the SRC scope, the fed back R — list as many as you can. Some SRC are simply large, dozens to hundreds of entries are normal and mandatory, **cutting them down to a fixed number is forbidden**.  
"At least persist one batch before digging" only prevents the laziness of writing a single entry with the user's original word; **no number of entries is a goal, let alone an upper limit.** When the tool breaks → write down the many you already know and dig; when it works, **incrementally refill the queue**.

| Source | Description |
|------|------|
| The user's original word | The entry, not the only one |
| Business names / sub-brands | As many as possible, no cap |
| The SRC official site | Sweep it all into the queue as P0 |
| The wholly owned equity levels 1～4 | The 100% chain; the equity investments do not enter |
| The registrations / the root domains | List as many as you can; the P2 is liveness-filtered first |
| **The root domain fed back from a good surface** | A valid good asset confirmed by the FOFA / by entering the site → extract the **registered root domain (the second-level domain)** as a new seed and search it again (§1.1.1) |

**The layering (who goes to FOFA first):**

| Priority | Seed type | Strategy |
|--------|----------|------|
| **P0** | The business the user named, the domains / business lines published by the SRC, the root domains of the well-known products in use | It can be FOFAed directly; it still has to be cleaned |
| **P1** | The domains often seen in the company registry / the certificates whose title / org frequently collides with a brand | After the second-level liveness check they are FOFAed |
| **P2** | The large batches of ICP main domains, the historical shell domains | **They must go through the §1.2 liveness filter first**; if they do not pass → they are not sent to FOFA |
| **Useless/cold** | The dead registrations, the pure parking pages, the ones without a DNS resolution | They are not touched again in this round |

P0/P1 are done following the single-seed closed loop before the P2 is swept; **it is forbidden** to FOFA hundreds of unfiltered registrations one by one from the start. The queue may list many P2 first (no upper limit), but sending them to FOFA requires the liveness filter first, and only one is searched at a time.

### 1.1.1 Feed the root domain of a good asset back as a seed (hard · user 2026-08-07)

> Free roaming: when the FOFA / entering the site hits a **valid good surface** → **immediately** write the matching **search domain keyword that can be used with `domain=`** into the seed queue.  
> **Only after all the remaining live surfaces of this seed are dug out**, when it is time to jump, do you **preferentially** use that word to FOFA the whole domain; if there is a new host relative to covered, dig it, otherwise jump to another seed.  
> Purpose: do not pin the search to the single word of the user; the root domain of a good business cluster must be able to roll into the keyword pool and expand further.  
> **No change of route:** feeding back ≠ immediately going to search R; before the closed loop of this seed is finished it is forbidden to open a new search for R.

**The semantics (just understand them, the rules do not pin down example domains)**

| Concept | Meaning |
|------|------|
| **Business host** | A concrete site (a multi-level subdomain / an entry with a path), it enters covered and gets the matrix |
| **Search domain R** | The layer **reduced upwards** from a good host, the one that fits `domain="R"` (the business cluster root / the independent brand root, not every leaf host) |
| **When to persist it** | **As soon as a good diggable surface is confirmed it is persisted** (pending), **there is no need to wait** until that site is dug out in the universe |

**The reduction principles**

- A leaf subdomain → reduce it to the **business cluster root** it belongs to and then search (several third-level hosts under the same cluster correspond to only **one** R)  
- When it is already a business cluster root / an independent brand root → R is it itself  
- Under a big group, do not just feed back one group root that is already in the queue and call it done; **every newly appearing product / business cluster root** must be able to enter the queue on its own and then be used with `domain=`  
- **Forbidden** to brush the FOFA with every full host string as if it were a new seed  

**When to feed back (all the conditions at the same time)**

1. The source: the FOFA of this task **or** a host from entering the site / the JS / the responses (it has passed §3.2.0)  
2. **Good**: a big business surface / many JS · interfaces / a login into the backend / a business API / Swagger · an admin console etc., the matrix can continue  
3. R is reduced, and R is **not yet** in the seed queue  
4. The ownership passed the gate; the equity investments / the CDN / the third parties / the dead shells are **not fed back**

**Not fed back**

| Not written into the queue | Description |
|--------|------|
| A dead shell / Hello / a pure SEO same skin | No value for the business matrix |
| A CDN / an image host / a third-party library | Noise |
| The queue already has that R | Prevents an infinite loop |
| Several hosts of the same cluster but R is already pending / done | R is only added once |
| An equity investment / an outsourcing / out of scope | The equity gate |

**The rhythm of persisting and searching again**

1. **Good confirmed → immediately** add a line to `seed_queue.md`: seed=`R`, P0/P1, **pending**, the note "fed back · source host=…"  
2. **Keep digging the current host** (§4.3); keep digging the remaining live surfaces of this seed; it can run in parallel with the persisting  
3. **Only when all the remaining live surfaces of this seed are dug out and it is time to switch seeds**: preferentially take the fed back pending → `domain="R"` only searches this one R (the results can be paged) → deduplicate, drop the useless, drop the non-alive + the equity gate → **dig out the rest** and only then search the next one  
4. **When there are** new hosts / new surfaces relative to covered → **dig them out first**; **when there are none** → immediately jump to the next pending one (do not ask to continue)  
5. No quota: persist it first, dig the remaining of this seed that is already in the pool; when there is a quota and this seed is dug out, then search R  

**Forbidden:** brushing the FOFA with the leaf hosts one by one; recording only the host of a good surface without feeding R back; feeding back and then not going through the useless / non-alive cleaning and digging everything; searching R until it is done and still brushing; **going to FOFA that R while this seed still has live surfaces left**.

**In one sentence:** the good host is responsible for the digging; the **search domain R** reduced upwards immediately enters the seed pool; **only after this seed is dug out** do you preferentially FOFA the whole R to fish out the new assets, and with nothing new you jump.

### 1.2 The registration long tail · the live domain filter (hard)

**A registration ≠ diggable.** The long tail is filtered cheaply first, the alive ones are FOFAed, the dead ones are skipped directly.

| Dead / cold (skipped) | Alive / worth an FOFA |
|---------------|--------------|
| The root domain has no DNS **and** crt / the passive sources have no useful host either | The root or a **subdomain** has a resolution (the business often only hangs on api/admin) |
| The probes of the root + www + the known subdomains are all parking / default pages | Any host has a real business (login / API / admin console) |
| The FOFA `domain=` count probe size=0 or all park (when there is a quota) | Several hosts / ports / title differences have already been seen |
| Zero title / certificate / redirect association with the brand | The certificate SAN carries the business name; or the root domain brought out by an already confirmed live site |

**Forbidden to declare it dead on the basis of a single signal:** only the root / www is unreachable → you must check crt / the passive subdomains; only 401 / 403 / a login wall = **counted as alive**; without an FOFA quota the liveness filter only relies on DNS+HTTP+crt, **it is forbidden to filter an empty result and then brush the FOFA**.

```
The registration long tail d
  1) The root DNS? None → do not declare it dead right away, first do 3)
  2) A short timeout probe of the root / www on 80/443 → a business smell promotes it to alive; parking / unreachable → go to 3)
  3) crt / the passive subdomains → a useful subdomain promotes it to alive; 0 and the root / www are dead → cold
  4) With a quota you can choose the domain count probe; without a quota skip it
  5) It passes → the real FOFA → drop the useless → dig
```

**Still drop it quickly after the FOFA:** empty / very few and all CDN default pages; the titles are homogeneous parking pages; only mail / irrelevant ports; not related to the brand at all → **this seed switches to the next one immediately**, digging hard is forbidden.

| Stage | What it blocks |
|------|--------|
| §1.2 the liveness filter | The dead registrations at the domain name level |
| §3.1 dropping the useless | The host noise fished out of the live domains |
| §3.2 the hummingbird | The only doubtful ownership |
| §3.2.0 the equity gate | The equity investments / the entities that are not 100% |

### 1.3 The task folder: continuing the hunt / starting new / everything has been done (hard · user 2026-08-06)

**In one sentence:** if there is an old folder, first skip what has already been dug and searched; if it was cleaned, start new with several seeds in a shuffled order; if everything has been done, search again randomly or rescan to see the new ones.

**A. The old folder is still there (continuing the hunt)** — when the same fuzzy target is called again:

| Do | Do not |
|----|------|
| **Enter the existing** `Desktop\{target}_SRC_hunt\` | Create another one, "{target}2_SRC_hunt", or treat it as a completely new task |
| Read at the start: `assets/covered_hosts.txt`, `assets/seed_queue.md`, `reports/`, the dig STATE | Not looking at covered and running the full matrix again on the already done sites |
| Prefer the pending ones, the hosts that are not covered, the new FOFA surfaces that are not covered | Treating the done / cold seeds as P0 and running them empty again |
| A **new path / new port / new application** of the same host is still tested (§3.1.1) | Reading "skip what has already been dug" as "the new interfaces of the same host are not touched either" |

**B. The user cleaned the task folder (starting new)**

There is no covered / no old queue to rely on → create the new directory and queue; the seeds still follow §1.1; **the order may be shuffled**; it is forbidden to always grind the fixed order of the user's original word.

**C. Basically everything has been done and it has still not been stopped**

The seeds are almost all done / cold and the hosts are almost all covered → **asking to continue and idling are forbidden**. Prefer 1, the rescan is a spot check and not a production line.

1. **Dig again randomly (the default first move)**: add the business name / product / domain keywords, FOFA in a shuffled order, only enter the new hosts that are not covered  
2. **Rescan the old seeds (a spot check)**: for the ones that were done, look at the FOFA / the crt / the home page **at a glance**, **only what is new relative to covered matters** (a new host, a new path / new port / new application of the same host, a changed build number that brings out a new API)

**The gate for a qualified rescan (hard · prevents the rescan factory):**

| Only enter the site when there is evidence first | Switch immediately, the full matrix is forbidden |
|----------------|-------------------|
| A new host relative to covered | The umi / the build number has not changed and there is no new path |
| A **new** path / new port / another application of the same host | Only confirming "it is the same shell as Txx" |
| The JS hash changed **and** a new API was extracted | Only to confirm once more the vulnerability that is already in the `reports/` (an escalation chain, a new path, a new type do not count) |

- The rescan delivery only writes: the list of the new surfaces, or one line `0 new`. `0 new` **does not count as progress**.  
- **Two rescans in a row in this round** are both `0 new` → the next slot **must** go with a random new business name, opening another "XX rescan" is forbidden. The counter is reset after switching tasks / after the user opens a new window.  
- It is forbidden to open a thread for each of the already done seeds like Fortune/Ant Shield/Morse/Chain in turn and brush covered.

Still subject to: the 100% holding, the §1.5 quota, the §3.1.1 deduplication. The "do not report the false leads" in the experience articles ≠ "the root domain is permanently sealed" (see the matching `*src-experience.md`).

### 1.4 Persisting the seed queue + the end-of-round gate (hard)

**The failure mode:** finishing one round of searching and stopping + asking "should we continue" + not going on to switch the brand / the domain; **or searching several seeds at once and digging afterwards**.  
It is locked down with the **persisted queue + the round gate + the single-seed closed loop (§1.0.1)**.

**The path (the short path is preferred):** `Desktop\{task}_SRC_hunt\assets\seed_queue.md` (or `{name}_dig/seed_queue.md`)

| Seed | Type | Status | Note |
|------|------|------|------|
| A business name / an SRC domain / a wholly owned subdomain… | P0/P1/P2 | pending / doing / done / cold | When to FOFA, the size of the pool, why it is cold; when continuing the hunt, done = it has been searched, skip it first |

**At the start:**  
- Starting new → write the queue (the business names as much as you can + the wholly owned levels 1～4 + the SRC / the registrations; list as many as you can, no upper limit on the number; it may be shuffled)  
- Continuing the hunt → **read** the queue + covered + the reports, and start from the pending ones or from §1.3-C; **forbidden** to cover the history with an empty queue; the 4th level and the new business names may be added incrementally  

**Forbidden:** a queue that only has the user's original word; considering it complete once a fixed number of entries is written; only listing them out loud without persisting them; pretending not to have seen the old queue when continuing the hunt.

```
pending → doing → only search this one S → deduplicate, drop the useless, drop the non-alive + the equity gate → dig out all the remaining live surfaces → done / cold
The remaining live surfaces of this seed are not dug out → it is forbidden to take the next pending one to FOFA
Within the same tool loop round in which this seed becomes done/cold → immediately take the next pending one → doing → run the same closed loop again
Forbidden: ending the round after done and waiting for the user to say "continue"
Forbidden: searching several seeds at once and digging afterwards
All done and not stopped → §1.3-C (random / rescan), it is not stopping work
```

**The meaning of the terms, so nobody is fooled:**

| Wording | Correct | Wrong (forbidden) |
|------|------|--------------|
| This seed is done / this round is complete | Only the current seed or the current site ends; a seed is done = the remaining live surfaces are dug out, immediately switch to the next pending one and run the closed loop again | The whole free roaming is over, you can ask the user |
| One round of FOFA searching is done | The search results of this seed are all fished out, it moves into the cleaning + the digging; **you still cannot search the next seed** | The whole group has been dug; or you switch to the next seed right after searching |
| All the searching | The queue is all done → still go to §1.3-C, still do not ask to continue | Stop as soon as the searching is done |
| FOFA in batches | Paging the results of this one seed | Searching several seeds in a row / searching them all at once |

**Self-check before sending the final reply (hitting any one of them forbids ending the round and stopping the work):**

1. Are there still pending ones? → ending is forbidden; mark the next one doing and continue  
2. Did you just finish one seed? → asking to continue is forbidden; open the next one with the same rhythm  
3. Are they all done and is covered full? → go to §1.3-C + §1.5; only a stop by the user really stops it  
4. Is the last sentence "should we continue / shall we switch the brand / what is your instruction for the next step"? → **a violation**, delete the question and switch the seed  

**The blacklisted endings (in free roaming = a bug):** "the searching of this round is done, shall we continue?" "shall we dig the other brands too?" "let us stop here for your instruction" "shall I switch the seed?"  
**A legitimate real stop:** the user stops / cleans up / changes the target / explicitly locks the surface; the locked surface cluster is done; the environment is entirely unusable and after the alternative lines have been tried there is a very short error report.

**After the context compression / the continuation run:** preferentially read the `seed_queue` + `covered` + the `reports/` and continue from the first pending one or the unfinished doing; after the compression it is forbidden to only remember the user's original word.

### 1.5 The FOFA quota and refilling the pool

- **There is a quota:** only search **the current one** seed (the results of this seed can be paged) → deduplicate, drop the useless, drop the non-alive + the lightweight ownership check (§3.2) → **dig out the remaining live surfaces** → only then search the next one. It is forbidden to search several seeds in a row just because there is a quota.  
- **There is no quota (820041/429 etc.):** **stop brushing the FOFA empty** (including the liveness count probe); dig the remaining of this seed that is already in the pool; the P2 liveness filter switches to DNS+HTTP+crt; when there is a quota and this seed is dug out, take the next seed that was not done  
- **Empty result / the interface breaks / the quota is used up and the pool is empty:** refilling the pool still requires dropping the useless + dropping the non-alive + the lightweight ownership check + the equity gate  
  - crt.sh, subfinder, the `assets/` the user already has, the **in-scope** business hosts extracted from the JS when entering the site  
  - The new business names from the SRC / the company registry enter the queue; a new registration that enters as P2 must be liveness-filtered  
- When a tool is missing, switch the line, **do not stop working**; what you break through is filed to disk per `vuln-report-format`

### 1.6 Expanding the surface · the start · continuous digging

| Do | Description |
|----|------|
| The main expansion | **The single-seed closed loop (§1.0.1)**: search one → deduplicate, drop the useless, drop the non-alive → dig out the rest → only then search the next one (+§1.5); the hummingbird only for the doubtful |
| **Feeding the good root domain back** | A valid good surface confirmed by the FOFA / by entering the site → the new **registered root domain** enters the seed queue; **only after this seed is dug out** is it searched again (§1.1.1) |
| The host from the JS / the configuration / the responses | Only when the entry site has passed **§3.2.0** do the business hosts of the same product enter the queue; **what an equity investment site brings out is not rolled**; a new root domain also goes through §1.1.1 |
| The fake domains / the business keys / the third-party library domains | They do not enter the queue and are not sent to FOFA |
| The JS after entering the site | It is mainly responsible for the interface discovery of this site (§4.1: the paths + the keys); the real business hosts enter the queue as in the row above |
| The priority at the start | The business JSON / the backend / the admin console / Swagger / Actuator / the debug endpoints. **A login only means that there is a business surface behind it** (§4.1.1), it is not a reason to grind the login form; a weak password on the login form is not a starting move. Not using the form as the starting move ≠ not attacking the authentication interfaces (§4.2.2) |
| The rotation at the seed level | All the remaining live surfaces after this seed is cleaned go through §4.3 / are recorded as useless → only then switch to the next seed and search it; the P2 must be liveness-filtered first |
| Continuous digging | This site is done → switch to the next live site of this seed; the remaining of this seed is dug out → search the next seed; after the report is written you **do not stop**; when a tool breaks, switch the line yourself |
| Forbidden | Only searching the user's original word; **searching several seeds at once and digging afterwards**; opening the next seed with the FOFA while this seed still has live surfaces left; getting stuck on "the company registry has to be complete" and not digging; asking whether to continue; considering the task over after one round of FOFA; recording only the host of a good new root domain without feeding it back and searching it again; **brushing the FOFA with a new word while there are still live surfaces that were not dug** (§2.1) |
| Deep digging first | See **§2.1**; the expansion serves the in-site hunting, the count is not progress; **the breadth of the seeds and the depth of the matrix are not reduced** |

The SRC / the company registry breaks → it **does not block the digging**; use whatever seeds there are and refill the queue when it comes back.  
The progress can be briefly noted as "the remaining live surfaces of seed X are dug out / the report of site Y has been filed", **it must not end with a question and stop there**.

---

## 2. The spinning verdict (hitting it triggers the correction · self-triggering)

**The user's hard rule (2026-08-07): when it spins, jump.**  
Hitting the spin → **immediately** switch to the next live URL of this seed (or record that entry as useless), piling more probes onto a 403 shell, a health endpoint without account and password, an already covered login form shell or an already reported vulnerability is forbidden. Clicking the login form once ≠ §4.2.2 is done; once the authentication endpoints are ticked, do not attack them again.  
**Still digging through the redirects / the JS to find the business surface = not spinning.** Attacking the session sending / reset / rebinding / ticket swap per §4.2.2 = not spinning. Grinding the captcha / the default password / the same skin login again = spinning.  
A **fat surface** (many JS / a backend / a business JSON) that is still extracting the chunks, restoring the signature, writing the few lines of §4.0 and building the object graph → counts as working, it **does not** count as spinning. Only a **thin shell** (403, no business script, the same gate) is jumped after 15～20 minutes without a lead.  
**The remaining live surfaces of this seed are not dug out → it is forbidden** to use the spinning as an excuse to open a new seed with the FOFA.

| Signal | Meaning |
|------|------|
| The `reports/` does not grow for a long time + only 403/health/repeated paths pile up | **Spinning → switch to the next live host of this seed** (not to open a new seed and search) |
| The sub-thread / the current thread has no lead for a report that can be written for more than 15～20 minutes, only noise | **A thin shell** kills this line, switch to the next live URL of this seed; a **fat surface** that is still extracting the JS / building the object graph does not count here. Switching to another seed to search a new word is forbidden while the rest is not dug out |
| Stopping after one seed / one round of FOFA + asking to continue | An illegal finish (§1.4); after the FOFA you should enter the cleaning + the digging, it is not a stop and it is not immediately searching the next seed |
| Searching several seeds at once / opening the next seed with the FOFA while this seed still has live surfaces | It violates the single-seed closed loop (§1.0.1) |
| The old folder is still there but you start from zero and do not skip covered | It violates §1.3-A |
| Idling after everything is done / neither going random nor rescanning | It violates §1.3-C |
| Rescanning the already done seeds in a row in this round, the umi unchanged and still running the full matrix / only brushing covered | The **rescan factory** (the §1.3-C gate); the next slot switches to a random new business name |
| The queue is not persisted or only has the user's original word | Brands / domains are guaranteed to be missed |
| The reply ends with "should we continue / shall we switch the brand" | A blacklisted sentence pattern |
| Only searching the user's original word, not building the seeds that could be built | A missing surface (§1.1) |
| Mixing several seeds into one pot, switching the seed and running the full matrix on the covered ones again | It violates §3.1.1 |
| The hummingbird for every entry / the FOFA of every registration without thinking | It violates §3.2 / §1.2 |
| Digging deep into an equity investment company as if it were a group asset | It violates §3.2.0 |
| Still brushing the FOFA on 820041/429 | Brushing empty against an exhausted quota (the §2.1 gate D) |
| Still opening a new seed with the FOFA while this seed has undug live surfaces | Fake expansion progress (§1.0.1 / the §2.1 gate A) |
| Making new keyword mapping the main effort before §4.3 is done on the site | It violates deep digging first (the §2.1 gate B) |
| Dropping the current matrix as soon as a good word appears and only going for the FOFA | It violates "only feed back, never change the route" (the §2.1 gate C) |
| All the threads doing the FOFA / the liveness probing, nobody building the checklist | The double FOFA factory (the §2.1 gate E) |
| A front end but no interface checklist and blind scanning; only two or three types tested | Fake progress / a one-sided focus |
| Getting stuck waiting for the JS to be extracted | A misuse of §4.1 |
| The same skin login wall with the captcha / the default password again and again; the user marked an important surface but the first section's shell is cleared first | The locked surface order / the same skin read wrongly (§0.1 / §3.3 / §4.1.1) |
| Switching to the next company as soon as the login page is seen, the business API is not dug yet | It violates §4.1.1 |
| The checklist has the session sending / reset / rebinding / ticket swap but with zero payload you switch sites | **A missed test** (§4.2.2) → first add the probes, it is not a spinning jump to another site |
| The business endpoints are already extracted, they are all the same login code, and you still open the full matrix on the next host of the same product | **Grinding the same gate** (§4.1.2) → close this host, the sibling gets a glance at the difference, switch to a real business surface that was not dug |
| The reports do not grow for a long time, only the expansion and the liveness probing are visible | A hard-metric spin |
| The same skin mirrors getting the full matrix one by one; confirming once more the vulnerability that is already in the `reports/` and treating it as new | A repeated empty run |

**Does not count as progress:** the FOFA count, the blacklist, the liveness counter, the fake middleware / the pure file channel, confirming once more the one that is already filed, CORS (not hunted); **ticking off the four core techniques on a pure login code / "please log in again" / NotLogin / "the product is being upgraded"**; having sprayed `'` at every path but having no differential surface.  
**Counts as progress:** the few lines of §4.0 that make this target clear, the interface checklist (or a legitimate downgrade), the leads from the response that entered this site's queue, the full type matrix on the business JSON, the four core techniques with differential surfaces, §4.2.2 ticked off where there is an entry point or N/A where there is none, §4.2.3 the object graph / the id swap when there is a session, the formal report filed, **the unauthenticated exception broken through or disproved**.  
**In a locked surface:** the spinning correction only switches the path inside the scope, using the spinning to go out of scope is forbidden.

### 2.1 The deep digging first gate (correcting "only expanding and not entering the site" · user 2026-08-07)

> **The positioning (the same spirit as `skill-as-boost`):** this section governs the **rhythm / the spinning**, it is not a capability ceiling.  
> **It only corrects:** counting the FOFA results as progress, hoarding a pool of keywords without digging, both threads searching, dropping half of a site as soon as a good word appears to go brush the mapping.  
> **It never cuts:** preparing as many seeds as you can, the full type matrix, the injection / SSRF / XSS / RCE depth, following the JS and the hosts, the vulnerability chains, the new attack surfaces, switching the tool line, the extra effort demanded by the user's instruction of the moment.  
> The password: **search one seed → clean it → dig out the remaining live surfaces → only then switch the seed with the FOFA**; inside this seed the checklist comes before the matrix and the matrix comes before switching sites; a good word is only fed back, never a change of route; under a rate limit you only dig the pool.  
> The relation to §2 "when it spins, jump": **jumping on a dead shell / 403 noise (switching to the next live URL inside this seed)** = right; **opening a new seed with the FOFA while this seed still has undug live surfaces** = wrong (see §1.0.1 / the gate B).

#### 2.1.0 The capability boundary (prevent misreading it as cutting the capability)

| What this section can constrain (it only governs the rhythm) | **It definitely does not mean that** |
|----------------------|----------------------|
| While there are still live sites of this seed that were not dug out, do not search the next seed yet | Building fewer seeds, fixing the seeds at "at most N". The number of seeds has no upper limit, list as many as you can |
| While the matrix of the current site is not finished, it is forbidden to fill up the progress with "one more FOFA batch / first finish searching the seeds" | It is forbidden to follow the new host from the JS, it is forbidden to do more paths, it is forbidden to break through a high-value lead |
| Both threads must not become FOFA factories | It is forbidden for 2 threads to dig deep into two hosts at the same time |
| A good word is persisted and fed back first | It is forbidden to search the fed back R again, it is forbidden to add the 4th level / the new business names |
| Under a rate limit the empty brushing stops | The spare account may not be used either; refilling the pool is not allowed even when it is empty |
| The same gate stops: the same login code family is closed, the sibling does not open another full matrix (§4.1.2) | Switching as soon as the login page is seen; not extracting the business API; not attacking the unauthenticated exception either (a public list that shows another subject, a missing parameter that still returns a list); not following a new path / a changed return code that produces data |
| The fat vs thin layering of this seed: a thin shell at a glance, a fat surface dug deep (§4.3) | Killing a fat surface after 15 minutes without a report; treating a thin shell as a fat surface and opening a thread to spray the four core techniques |

When the rules conflict with the on-site reality, or when following them would let a vulnerability through: **the break-through and the evidence win**, the rules of this section give way to the output, and afterwards you may write down once why the gate was broken.

#### 2.1.1 Gate A — this seed still has undug live surfaces → stop opening new seeds with the FOFA

**Hitting any one of them → this round is forbidden to FOFA a new seed / a new keyword, only dig the cleaned remainder of this seed:**

1. After the current seed was cleaned there are still live hosts that are **not through §4.3 / not recorded as useless**  
2. Or in the last 15 minutes the main effort was the expansion / the liveness probing, while **the interface checklist is not built and the `reports/` did not grow**

**The FOFA / the expansion are still allowed:** paging the results of this seed (still fishing out this one seed); the remaining live surfaces of this seed are all dug out / recorded as useless and it is time to switch seeds; the user named another line; the site is completely dead / the human verification is blocking and it is recorded as useless; the random / the rescan after everything is done in §1.3-C.

#### 2.1.2 Gate B — before "this round is done" it is forbidden to fill up the numbers with a new keyword FOFA

When the current doing host **has not reached §4.3**, or when this seed still has undug live surfaces:

- **Forbidden** to make "first FOFA again / first search a wave of keywords / first finish searching the seeds and come back" the main move  
- **Must** first: §4.0 makes this target clear → the full JS (paths + keys, or a legitimate downgrade) → the checklist (the leads from the response are added at any time) → the matrix (§4.2.1 + §4.2.2 on the differential surfaces; with a session add §4.2.3, without an entry point N/A) → what you break through is filed to disk per the format or disproved; a medium severity on the same object escalates the chain first; then switch to the next live URL of this seed (a thin surface at a glance is enough)  
- A high-value lead (a stable injection / RCE / cross-tenant / unauthorized sensitive read / a usable credential (the key identification + a capability example that does not affect production, not a copied string) / an arbitrary login into an account / a takeover with a password change) is **broken through before switching sites** (consistent with §4.3)

Opening a new seed without reaching the target = **fake expansion progress**, it hits the §2 correction.

#### 2.1.3 Gate C — the good keyword / the search domain R: only feed back, never change the route for a feast

Aligned with §1.1.1, and the rhythm is nailed down:

1. A good word or a reduced search domain R → **immediately** written into the `seed_queue.md` as pending (the note says the source host)  
2. **The matrix of the current host continues**, the remaining live surfaces of this seed keep being dug, the half-done deep digging is not interrupted by a new word and R is not searched  
3. **Only when** all the remaining live surfaces of this seed are dug out / a line switch is mandatory / gate A allows the searching, do you preferentially `domain=R` or that word with the FOFA again, and then run the §1.0.1 closed loop once more  
4. **Forbidden:** brushing the FOFA with the leaf hosts one by one; mentioning a good word only in the conversation without persisting it; persisting it and never searching it nor marking it cold; going to search R while this seed still has live surfaces

#### 2.1.4 Gate D — the FOFA 429 / the rate limit / 820041 → the pool digging is mandatory

- The main account is rate limited → you may switch to the **spare key** (see the three FOFA accounts: main → backup → backup2) to fill the **current gap** (the missing pages of this seed / this R), it is not changing the syntax and hammering again  
- All three accounts are limited or there is already enough to dig → **the whole round is forbidden to FOFA again**, only attack what is already in the pool + the JS / crt to add hosts  
- **Forbidden** to idle while rate limited, to brush empty, to count "switching the account to brush the count" as progress  

#### 2.1.5 Gate E — multiple threads: deep digging first, the double FOFA factory is forbidden

When the user asks for N threads (such as 2 threads) the default is:

| Thread role | What it only does | Forbidden |
|----------|----------|------|
| The deep digging thread (by default all / the vast majority) | The assigned host: §4.0→JS (paths+keys)→checklist→matrix (the four core techniques with differential surfaces + §4.2.2; with a session §4.2.3)→report; a high severity finding is written into the DONE as proposed-for-entry / proposed-for-supplement / does-not-enter per hunt-iter | Opening a new FOFA keyword as its main business; **directly changing the short table**; opening the full matrix on a thin shell |
| Optionally 1 thread adding surfaces | Digging deep into the next good host of the queue, or the host brought out by the JS of the same cluster | Brushing the FOFA at the same time as the deep digging thread |

The FOFA is triggered by the main controller **in short bursts** (paging the results of this seed / only switching the seed after this seed is dug out / preferentially fishing out the new ones of a fed back R): once the results are in the queue the thread **immediately goes back to digging deep into the remainder of this seed**.  
**Forbidden** that all N threads are doing the FOFA / the liveness probing while 0 of them is building the checklist.  
**Forbidden** that the thread adding surfaces goes to search the next seed.  
The short table is only written by the main controller (or the single window); the sub-thread proposed entries are in `hunt-iter`. The spawn delivery must contain the iteration.

#### 2.1.6 Persisting and covered (so that pretending to be busy has nowhere to hide)

The recommendation for the doing site (if it exists, it is a better self-check, it **does not replace** the real digging):

```
{task}_dig/{host}/endpoints.md   # the interface checklist
{task}_dig/{host}/matrix.md      # the type matrix; the four core techniques are ticked off or N/A + the reason
js/{host}/                       # the full extraction of the JS (when there is a front end)
```

- **Writing `covered_hosts`** = it has gone through §4.3, it is not "I curled the home page / I saw it in the FOFA"  
- The three hard signs of progress (the heartbeat within 15～20 minutes): ① the JS + the checklist make progress (for a fat surface including the object graph / the signature restore) ② the four core techniques with differential surfaces have a real payload or N/A; with a session then §4.2.3 has an id swap ③ a new report or the matrix of this site is closed  
- None of the three but only the FOFA / the liveness counter is visible → **gate A is mandatory**, go back to the unfinished site

---

## 3. Dropping the useless · the ownership · the equity gate

**What the FOFA / the pool refill fished out must be cleaned, digging it all as it is forbidden.**

### 3.1 Deduplication / dropping the useless — the business paths are not dropped

| Must be dropped | Must not be dropped |
|------|--------|
| The duplicate entries of the same host:port | The different paths / interfaces under the same host |
| The fake TLDs, the business keys used as a domain | `/api/a` and `/api/b` |
| The CDN / static / third-party library domains | The different ports of the same host when the business differs |
| The intranet IPs, the unrelated sites | The different business hosts of the same brand |
| The blank / garbled / purely static shells without interfaces, the long dead pages | **401/403/login wall/admin console challenge pages often have surfaces, do not throw the whole site away because of a 4xx** |

**Forbidden:** reading "deduplicate the same host" as digging only the home page and dropping the interface paths.

### 3.1.1 The global deduplication of the whole task (hard)

Inside the same `*_SRC_hunt` several seeds inevitably collide with the duplicates — **forbidden** to treat them as new assets and run the full matrix again.

| Level | Handling |
|------|------|
| The same URL (the normalized host+port+path) is already in the assets / the queue / covered | Skip it |
| The same host:port has already completed §4.3 | Fished out again → skip the deep digging |
| A **new path / a new interface** of the same host | **Not skipped** |
| A **new port** of the same host or another application | Treated as a new surface |
| The representative of a real same skin mirror family (§3.3) is already done | The rest skip the full matrix |
| A vulnerability already filed in the `reports/` of this task | It is not submitted again as a new one (exactly the same, whether to write it follows the format). The same type on a different url, the same url with a different type are still tested |

The state is recommended to be persisted in the dig: the `assets/`, the covered/done hosts, the cold/black ones, the interface checklist of this site.  
After switching the seed **deduplicate against the existing asset table first and then dig**; the duplicate count is not progress.

### 3.2 The ownership (lightweight by default · the hummingbird only for the doubtful)

Before the deep scan: drop the useless → **§3.2.0** → the lightweight ownership check → into the pool. **The hummingbird is not a default step.**

#### 3.2.0 The equity scope gate (hard · prevents digging the equity investments by mistake)

> The lesson: the own domain of an equity investment company = not 100% held, not 100% held; no matter how many vulnerabilities it has, it does not count for this group's SRC.

| Can enter the pool by default | Cannot enter the pool by default |
|------------|------------|
| The group itself, the **100% held** children / grandchildren / great-grandchildren / great-great-grandchildren (4 levels as much as possible; beyond 4 levels it can still be followed as long as it is 100%) | **The equity investments**, the strategic / financial investments, the joint ventures that are not 100%, the associates |
| The brands / domains explicitly listed on the SRC scope page | Only because of "it received an investment from XX" to FOFA the whole domain |
| The known wholly owned brand root domains and the business subdomains | The own domains of the portfolio companies (the equity investment kind) |

**The exception named by the user:** the equity investments / the related companies enter the pool **only when the user explicitly says it in that turn** ("dig XX / dig this equity investment too"); not named → no matter how fat the surface is it does not enter the current group task, the cold pool is skipped.

| Signal | Action |
|------|------|
| An SRC / a known wholly owned brand / a root domain | It may pass |
| The registry holding is <100%, an equity investment, a strategic investment | The cold pool (unless the user names it) |
| The registered entity is another independent company, only an investment relationship | The cold pool |
| The ownership cannot be made clear and it is not an SRC / a known wholly owned domain | A shallow probe; once it is confirmed that it is not 100% → stop the deep digging, do not write a report for this group |
| A vulnerability was already found on the wrong entity | Mark it as not belonging to this group / do not submit it to that SRC; stop expanding that cluster inside the task |

**Forbidden:** treating "it received an investment" as a wholly owned child; rolling the whole family through the JS of an equity investment site; when the scope is wrong still "breaking it through first" because the surface is fat; FOFAing the whole "related companies" table of the company registry.

#### 3.2.1 By default the hummingbird does not apply

A surface that is close enough to the target's **wholly owned / SRC scope** (the subdomains of a known root domain, the wholly owned brands that are strongly related by certificate / title, the FOFA inside the scope of this seed, the host brought out by an already confirmed in-scope site) → **skip the hummingbird** and enter the site / do a shallow probe.  
An equity investment / not 100% → the cold pool, it does not enter this section. The fake domains / the CDNs / the third parties that were already cut as useless → directly useless, the hummingbird is not needed either.

#### 3.2.2 The hummingbird only when there is a doubt

The title / the certificate / the domain do not match; it does not look like a known root domain and there is no brand evidence; it looks like another company / an outsourcing / a shared shell; while digging deep it looks like an equity investment of another company → then the hummingbird or a certificate / WHOIS cross-check once.  
**Forbidden** to do the hummingbird for every entry; when the hummingbird fails, switch to the certificate / the title / a shallow probe, do not get stuck; an overseas domain / one without an ICP does not get the hummingbird; one with a registered entity still has to pass §3.2.0.

```
A doubtful host → the certificate / the title / the known suffixes (in seconds) → still unclear → the hummingbird once
  → hung / no ICP → WHOIS/org or a shallow probe → a business / a fat component promotes it to the deep scan; a dead shell goes to the useless pool
```

**A good asset:** inside the scope + alive on the public network + a login / a business API / a backend / a component surface.  
**A bad asset:** a fake domain, a third party, an empty shell, a pure health check; an unauthorized pure file up/down is not a vulnerability.

### 3.3 The same skin / the number ranges

Only when the **fingerprint is really isomorphic** (title / skeleton / build hash / API prefix / login chain): **2～3 representatives** of the family get the full matrix; the rest only get the probes (the home page + the JS hash + one or two business endpoints), no difference → **skip the full matrix**.  
**The same host ≠ the same skin**; the multiple paths of the same host are always expanded.  
**What the same gate already proved (§4.1.2) overrides the "find 2～3 more representatives" of this entry:** the first one's checklist + the unauthenticated exceptions are done, the other endpoints are the same login code → a glance at the difference of the sibling is enough, there is no need to gather two more full matrices. If the return code changes or a new path is extracted, then upgrade.

**The login shell is the same skin** → the login form does not have to be dug again. What the representative site did in §4.2.2, the sibling gets with a glance at the difference (whether there are new reset / rebinding / ticket swap paths); without a new endpoint do not open another §4.2.2. Still look at whether `jump` / `service=` / `moduleId` is another business surface; if it is, dig that surface.

**Does not count as a difference (opening the full matrix again is forbidden):** only the entry 200 vs 403; whether the same SPA can be opened; the same gateway prefix + the same login wall + the same JS hash; trying the weak password / the captcha once more.  
**Counts as a difference:** a new path / a new port / another application / a new business API; the same skin login but it leads to another business surface.

Inside this seed the fat and the thin are separated (§4.3): a thin surface of the same skin / the same gate is disproved at a glance, do not open a thread to spray the four core techniques at every leftover host.

---

## 4. The main path of a single site

The password for entering a site (the details are further down, no second set is written here): make this target clear → extract the paths + the keys → the effort per `src-value` §1.1 → do not spray on "please log in", test the empty list, stop when there is no difference → without an account, once the unauthorized access works swap the id (no restriction on the field name), with an account swap the id while carrying the session (no restriction on the field name) → a medium severity is followed first → fat deep, thin at a glance.

### 4.0 Make this target clear before entering the site (hard · prevents blind scanning)

Before the checklist, write it clearly in 3～5 lines (it must not become an essay):

- Who uses it (the consumer side / the merchant / the operations)
- The core objects (the orders, the work orders, the coupons, the documents…)
- Which fields the money, the permissions and the states live in
- Which layer is reachable without logging in

If you cannot make it clear, first capture the traffic and fill it in, starting the scan with it empty is not allowed. The parameters are changed around these later.

Seeing a mini program / an APP / a client / GraphQL / WebSocket / a bulk export / an Agent tool / a template preview / a file conversion / a command RPC → follow it as a **surface of this site**, it is not an "other on-site surface" that comes along for the ride. The `appId` / the mini program gateway / the client salt inside the package behind the H5 wall are used as the keys of this site.

### 4.1 Build the interface checklist first

**There is a front end:** open the business page → extract the full JS → `js/` → analyse the APIs / the parameters / the authorization → complete it with the captured traffic → the checklist → §4.2.

The JS is **not only about extracting the paths**. If there is one, write it into the checklist, if there is none write "none":

| What was extracted | What to do with it |
|----------|--------|
| The `/api/` paths | They go into the checklist as usual |
| The signing salt, the hardcoded key | Compute it yourself, attack with "only the sign, no Cookie" |
| The encrypted id + the front-end public key | Encrypt the neighbouring id yourself and swap it (see `idor-test.md`) |
| The async chunks, the sourcemap, the hidden/admin in the routes | Attack the matching API directly even when the page does not show it |
| The hardcoded demo account, the test tenant, the experience entry | **Use it as a key**. It is not the same kind of thing as spraying `admin/admin` at the login form |
| What runs commands / renders templates / the expressions / the file conversions / the RPC with commands / the Agent tools | If there is one, write it into the checklist and open the matching module (for the conversational tools see `agent-tool-exec-test.md`); **if there is none write "none"**. The examples are not a whitelist, the execution surfaces that are not on the checklist are still dug |

"A weak password is not a must-do" only concerns the login form dictionary. The account and password in the JS / on the page and the demo tenant are not forbidden.

**The downgrade (getting stuck is forbidden):**

| Scenario | What to do |
|------|------|
| Pure API / almost no business JS | Swagger/OpenAPI, traffic capture, the response link, the common gateway paths |
| It opens on the login page | **Follow §4.1.1**: first find the business surface, the main business is the unauthenticated hunting. For the login form, as soon as the visible part is broken through or disproved you stop. The session sending / reset / rebinding / ticket swap of the checklist follow **§4.2.2**, do not grind on the form |
| The JS fails to load / the CDN blocks it | Traffic capture + the inline HTML + the known paths, **idling while waiting for the extraction to finish is forbidden** |
| No comparison account | Without an account: once the unauthorized access works, swap the id (§4.2.3). With an account follow §4.2.3 with the session. Do not grind the registration for a second account. Stopping at the login form to "get in first" is forbidden |

Having a front end but an empty checklist and then blindly running dir = forbidden; having no JS and stopping the whole site = forbidden.

### 4.1.1 It opens on the login page (hard · free roaming defaults to unauthenticated)

**It must not be read as "everything login related is ignored".** What is ignored is the captcha on the form, the default password, the unlimited attempts. The empty password, the skipped step, the modified response, the JS key, the `tenant` / `moduleId` on the login interface, the list / details that peek out next to it — whatever is visible, attack it.

It opens on the login page → first find the business API / the business host after the redirect → the **main business** is the unauthenticated hunting and the four core techniques with differential surfaces there. Once you are in a session (the user gave an account / a JS demo account / the empty password worked) → immediately switch to §4.2.3, do not keep shooting quotes at the business endpoints.  
The login form: as soon as the visible part is broken through or disproved you stop; a tedious verification / someone else's identity page / the same skin shell is not worth the time. What is not worth it is someone else's login skin; your own ticket swap / callback / the binding is only attacked when it is in the checklist (§4.2.2), without it N/A.  
**Seeing the login page is not a reason to switch the asset.** Only when no business surface is found it is an empty shell. The same applies when the locked surface gave no account and password. The user gave an account on the spot, then the login is added afterwards.

The business surface may be another host, and it may also be **the gateway / the API behind the login of this host**. You dig the unauthenticated access against the business API, not against the login form. Not finding another domain ≠ this target is over.  
The login may be your own, and it may also be someone else's (SSO / CAS / OAuth / a unified authentication, and any third-party identity page). Someone else's login page itself is not audited — the criterion is "the owner of the login page is not the business of this target", it does not follow a product list. Follow the business surface of this target back.

**How to find the business surface (without logging in):**  
`service=` / `redirect_uri=` / `callback=` / `returnUrl=` / `jumpUrl=` / `next=`; JS / `env.js` / `baseURL` / `apiHost` / `/prod-api`; the 302 Location; `X-Frame-Options: ALLOW-FROM`; the `api` / `admin` / `gateway` / product hosts of the same brand.

The login form **can be tested, but not ground endlessly**:

| Whatever is visible, attack it and stop once it is broken through or disproved | Not attacked / not progress |
|---------------------------|----------------|
| The empty password, skipping the password step, modifying the response to get in | The captcha OCR, the slider, the default password dictionary, the unlimited password attempts |
| The hardcoded key in the JS | Pouring the injection at the username / password box to tick off the four core techniques |
| The extra business fields on the login interface (`tenant` / `corpId` / `moduleId`) attacked as an injection | Digging the same skin login form again |
| The business paths that already peek out next to the login (the list / the details / the statistics) attacked without authorization | Opening `401-403-bypass` to grind the login HTML; auditing someone else's IdP itself |
| The bare default password of the middleware (nacos and the like) recognizable at a glance | — |

**The four core techniques are fired at the business parameters of the business API.** The username / password box is not a business parameter (it is not the entry point of the injection four). An empty password / a skipped step / a login injection that produces a session on the same pair of fields is recorded as **arbitrary login**, see §4.2.2. When all the business endpoints need a token and there are no parameters before the login → the four core techniques are N/A (write the reason clearly), do not invent parameters.  
Breaking through the form shell or disproving it and stopping ≠ the authentication interfaces do not have to be attacked. The session sending / reset / rebinding / your own ticket swap / 2FA follow §4.2.2.  
**Only** when not a single business surface can be extracted from the redirects / the JS / the configuration, there is no unauthenticated business endpoint next to it and the checklist has no endpoint of the §4.2.2 kind → only then is it recorded as an empty shell and you switch to the next one. There is a business surface but you stop at the login form or switch directly = a violation.

### 4.1.2 All the business endpoints are the same login code (the same gate stops · 2026-08-18)

> **It only corrects the rhythm, it does not cut the capability.** The lesson: reading "dig every domain independently / extract the JS completely" as opening a thread with the full matrix for every 403 of the FOFA leftovers and every login shell; the checklist is there, the four core techniques are ticked off on the same login code, the report does not grow, and you open the next host of the same product.

**Do this first (the capability is not cut):** extract the JS, build the checklist, mark the METHOD; click through the unauthenticated exceptions (the public enumeration, the static JSON, the business JSON that still comes out without a parameter, the list / the details / the statistics). Compare the response with the table below, do not take "it did not produce data for now" as a "please log in".

| What the response looks like | What it counts as | What to do |
|--------------|--------|--------|
| The whole thing is just one "please log in / NotLogin", no list, no total, no list, no details | The login gate | The whole section of the four core techniques is N/A, do not throw `'` at it |
| There is a list / a total / a business field, even if `total=0` and the array is empty | There is a differential surface | It still has to be tested (swap the parameter, swap the id, inject) |
| An error, a 500, a timeout, or the length / the duration is clearly different from a normal request | There is a differential surface | It still has to be tested |
| A missing parameter but a list / the details come out | An unauthenticated exception | Attack it per §4.2.1 |

**An empty list means "the structure came out, the count is 0", it is not a "please log in".** Only when the whole page is the same login code and no list can be dug out next to it is the whole section skipped.  
**Stop:** after swapping the parameters the total is still 0 and there is no stable error / time difference → disprove it and switch to the next one, grinding until it produces data is not allowed. Compare the occasional 500 / timeout once or twice, if the difference is not stable then stop, do not retry until it goes through.

**The same gate = all the conditions at the same time:**

1. The business paths have already been extracted from the JS / the gateway  
2. The unauthenticated exceptions have already been clicked through  
3. The other business endpoints are the **same family of return codes** (the login failed / please log in again / NotLogin / the product is being upgraded / the system is busy with no count or time difference)  
4. **No** data of another subject comes out without logging in, and no list / details are spit out after a missing parameter  

**Then stop at this gate, do not run the full matrix again:** the four core techniques can stop against the same login code. If the checklist still has the session sending / reset / rebinding / ticket swap and **§4.2.2 is not ticked**, close that group first and only then record it as done — do not pour the injection at the "please log in". If the next host of the same product still has this `baseURL` + the same return code → **a glance at the difference** (extract the JS and see whether there is a new path / whether the return code changed), without a new exception do not open another full matrix. The FOFA **403 + the home page has no business script + Apache/TAPISIX forbids the directory listing** → disprove it at once and mark it cold, do not open a thread.

**It must not be read as:** switching as soon as the login page is seen (it still violates §4.1.1); not extracting the business API; not attacking the unauthenticated exceptions either; not following a changed return code that produces data / a new path / a new business host; **not attacking the authentication endpoints (the login / reset / rebinding / ticket swap) either**; treating an empty list / an error / a timeout as a "please log in" and skipping the whole section. Ticking off the four core techniques again at the gate, opening another sibling thread, grinding on an empty list until it produces data = spinning, not deep digging.

### 4.1.3 The response as a lead (hard)

The **id / the download URL / the token / the internal host / the role field** that newly appears in the response → immediately enter this site's checklist and attack it, it is not garbage and it must not be thrown away by switching sites.  
Once the list is broken through, the attachments and the exports still have to be shot at once (the parent object passed the authorization, the child object often did not).

### 4.2 The full type matrix (a one-sided focus is forbidden)

Where the effort goes first follows `src-value-hunting.md` §1.1 (the other subject without logging in / the authentication takeover / the id swap / the four core techniques including XSS are the same tier and are attacked first). This section constrains the type probes, it does not write a second priority list.

It is the union with `src-value-hunting.md`, at least: unauthorized access, unauthorized access / IDOR (**with a session it is as hard as the four core techniques, see §4.2.3**), injection, SSRF, the RCE chain, credentials (with an account and password you keep digging; usable = the key identification + a capability example that does not affect production, whether to write it follows the format), weak passwords (not a must-do on the login form, see §4.1.1; the JS demo account counts as a key), sensitive paths, XSS/CSRF, upload (do not stop at being able to upload and download), traversal, privilege escalation / logic (with a session see §4.2.3), **authentication / session (arbitrary login / account takeover see §4.2.2)**, JWT/OAuth and the other on-site surfaces (**CORS is not hunted**). Whether to write it is only governed by `vuln-report-format.md`.

#### 4.2.1 The hard four core techniques must not go days without being fired (user 2026-08-07 · no empty talk)

> The user named it: do not only pile up the unauthorized reads / the isomorphic lists; **injection, SSRF, XSS, RCE have to really be tested**.  
> **Forbidden** to write fobbing-off phrases like "do the minimum action" in the rules; the following are **the probes that each of the four classes must run through when a site enters the matrix** (if there is an entry point you attack it, only without an entry point is it N/A + the reason).

| Type | The probes that must be done (when there is an entry point) | N/A is only allowed without an entry point |
|------|--------------------------|----------------|
| **Injection** | An endpoint where you can see the count change, the content change, or that fetches a URL: test **every** query / filter / sort / keyword parameter above (baseline → probe → difference). Only "please log in" with no business field → the whole section is N/A, do not throw `'` at them one by one. **Choose the probe by the stack**, do not only throw the SQL single quote at every site: JSON/Mongo → the operators (`$ne` / `$gt`); the search box → the ES DSL or a list OR+total; Java → HQL/SpEL; a template → SSTI. The SQL surface still goes through `'` / boolean / time delay (by the database) → the WAF encoding. When it is blocked, change the position (query / json / header / path). Data comes out or there is a stable time difference → break through and write the report. The username / password box is not a business parameter; a `tenant` / `corpId` / `moduleId` on the login interface is tested when it exists (§4.1.1) | A purely static page, no query/body business parameter at all; only the login box with no other business field; the response only has the login code and no business field (§4.1.2) |
| **SSRF** | All the URL / callback / webhook / file / fetch / import / preview / proxy type parameters: the intranet, the cloud metadata, an exfiltration over DNS/HTTP; see whether it follows the request, is echoed, or hits your own listener | **Zero** URL fetching / proxy type fields in the checklist and in the captured traffic |
| **XSS** | Reflected: throw a tag / an event at the point where the parameter is echoed; stored: a nickname / a note / a message / a file name that can be written and then read back; combine it with whether it is readable without logging in | No echo, no user controllable write spot at all (write the reason) |
| **The RCE chain** | When there is an entry for a command / an expression / a template / a deserialization / a debug execution / a dangerous upload, follow it until it executes or is disproved; keep following a half chain | **Neither the checklist + the captured traffic + the responses** have such a sink. Not finding a word on the home page does not count; when the response later brings out a tool / a template / an exec, immediately add the attack |

| Hard prohibition | Description |
|------|------|
| **Going days without firing** | For several rounds / across natural days the process and the reports only contain the unauthorized reads / the lists / the configurations, and the four core techniques **have never fired a payload at a real parameter with a differential surface** → an illegal one-sided focus; the next round starts with the four core techniques |
| **Fake progress** | The findings say "already tested / N/A" but the parameter table is empty; only scanning the unauthorized 200 and then switching sites; **having sprayed `'` at every path but having no differential surface** |
| **A one-sided rhythm** | The unauthorized list is finished and then the host / the seed is switched, the injection / SSRF / XSS / RCE of the same batch of interfaces were not even looked at |

**Ticked off = the parameters with a differential surface are broken through or disproved**, it is not having sprayed `'` at every path. Attack first: the parameters with a `total` / a count, that spit the input back, that fetch a URL, that have a template / an expression. Only "please log in" and no business field → N/A, the reason is "the return code is only the login gate". An empty list / an error / a timeout are compared per §4.1.2, they are not a "please log in"; without a difference you stop.

The detailed parameter matrix is consistent with src-value §3～§4; **what counts is that the parameter table with the differential surfaces is ticked off, not that "it was done a bit".**

The delivery: what you break through is filed to disk per `vuln-report-format`.

#### 4.2.2 Arbitrary login / account takeover (tick them off when there is an entry point · prevents the spinning)

> **It is not a fifth core technique.** The four core techniques are still injection / SSRF / XSS / RCE. This entry hangs on "authentication / session": when there is an entry point you finish it, without an entry point N/A + the reason. The table is the **lower bound**, a new endpoint in the checklist is still followed; it must not be read as "with an account you are only allowed to fire these shots".  
> **It does not compete with §4.1.1:** 4.1.1 governs the form shell (the captcha UI, the default password dictionary, the same skin login HTML, someone else's identity page). This entry governs the session sending, the reset, the rebinding, your own ticket swap / callback and the 2FA — these **interfaces**. Stopping at the form shell ≠ these endpoints do not have to be attacked.  
> After the code sending / the slider is passed: whether the response carries a code, whether the code is bound to an account, whether the reset swaps the person, the empty password that gets into an account are still attacked. The details are in `authbypass-test.md` and in the account section of `logic-test.md`.

**Without an account** (the default of the free roaming, the locked surface gave no account) — one shot each, as soon as you are in or it is clearly impossible you move to the next item:

- **Arbitrary login:** the empty password / deleting the `password` from the request; skipping the password step and directly attacking the endpoint that really issues the Cookie/token; modifying the response `success` and seeing whether there is a real session; the login injection only checks whether a session comes out (it is not counted as the four core techniques); JWT `none` / a hardcoded key / a ticket made up on the client; your own ticket swap, callback and binding with the `uid` / `openid` changed (someone else's identity page itself is not audited, see §4.1.1)  
- **Takeover:** whether the reset / the verification code response carries a token or a code; if there is one, use it to log in or to go through the last step of the reset; in the last step change the `uid` / `email` / `phone` to someone else's or to a neighbouring number; when two identities can be constructed, put A's code into B  

**With an account** (the user gave an account, you got in, there is already a session) — the authentication endpoints are still attacked per this entry as "your own session + swap to someone else's identity", do not click through the personal centre once and call it progress. **The unauthorized access / logic on the business objects follows §4.2.3**, do not stop at the rebinding / the password change shots.

**The user's session must not be kicked out:** calling `/logout`, `/signout`, `/revoke` and everything about logging out / cancelling / revoking is forbidden. Do not test "whether the session is still there after logging out" (that shot requires logging out). The rebinding / the password change only checks whether it passes without the old verification; if it passes, change it back to the original value at once. When it cannot be changed back (the original password or the original email is unknown), only look at whether the response accepts it and stop, do not leave the user's account with a new password or the attacker's email. Do not really change the email on the user's account to test an old reset token.

- Rebinding the phone / the email: take away the old password, the old number verification (if it passes, change it back)  
- Changing the password: without `oldPassword` (if it passes, change it back; if it cannot be changed back, stop at the response)  
- The reset goes to the last step, the identity is changed to someone else's (what you touch is someone else's uid, not changing the user's own password)  
- Your own Cookie stays untouched, the `uid` in the rebinding / the password change / the profile packet is changed to someone else's  
- The password passed but the 2FA is not finished, can the session attack the rebinding, the password change, the business writes  
- Only arbitrary login is left: change the `role` of a low privilege ticket / swap to a high privilege ticket; getting into a page you could already get into does not count  

A single account: the `uid` is swapped to a neighbouring one or to one copied from a list, it only counts when it matches someone else; when it does not match, record the missing account. **Forbidden** to go back and grind the registration / the captcha to get a comparison account.

**Stop (it is tested, it is not spinning):** there is no such endpoint (N/A + the reason); or every shot of the table above has been disproved.  
**Spinning (stop immediately):** the captcha OCR, the default password dictionary, spraying the same skin form again, pouring the four core techniques at the "please log in", grinding the registration for a second account.

#### 4.2.3 Swapping the id / the object graph (no session ≠ no id swap)

Swapping the id = every parameter that can circle who, which record, which tenant, which file is swapped, **with no restriction on the field name**. One parameter or a bunch of complex parameters both count.  
**Without an account: once the unauthorized access works, swap the id.** Without logging in you already got business data, swapping it shows whether someone else's comes out. If the unauthorized access did not work, do not swap.  
**With an account** (Cookie / token / demo account / JS key) follow the table of this section: swap while carrying the session. The main business is the unauthorized access / logic, not continuing to shoot quotes at the business endpoints. The four core techniques are fired at those **business parameters**.

| If there is one, finish it | N/A only without an entry point |
|----------|----------------|
| **The object graph**: the list → the details → the attachments / the exports / the approvals, swapping the id at every level (no restriction on the field name) | A pure login wall, no object can be extracted |
| **The parameters that circle the people / the counts**: the neighbouring ids / the ones copied from the response / `0` / `-1` / empty / the ones in a complex packet that circle the people | There is not a single swappable one in the responses and in the lists (a single account is copied first, **giving up directly is forbidden**) |
| The **write endpoints** with `role` / `isAdmin` / `amount` / `status` / `vip` (assigning multiple values until it works and then breaking through; only change what can be changed back) | There is no write endpoint |
| **Skipping a step in a multi-step flow**; the claim / the stock / the coupon / the review → one concurrent shot | There is no such endpoint |

It is forbidden to grind the registration to get a second account. When the comparison is missing: use the neighbouring ids and the ids in the responses. The details are in `idor-test.md` and `logic-test.md`.

### 4.3 "This round is done" on this site = the lower bound for switching sites

You must not wait until everything in the universe is ticked off before switching sites. As soon as these are met you may switch:

1. The few lines of §4.0 are written (or it is recorded as an empty shell only after confirming that no business object can be extracted)  
2. The interface checklist is built (by default or downgraded; if the JS was extracted into a key table, otherwise write "none")  
3. The type matrix has all its **probes ticked off** per §4.2 / §4.2.1 / **§4.2.2** / **§4.2.3 when there is a session** (without an entry point record N/A + the reason, empty talk is forbidden; the four core techniques are ticked off on the differential surfaces, it is not having sprayed every path)  
4. The parameter matrix of the high value interfaces is covered (for the injection see the parameter table with the differential surfaces)  
5. What you break through is filed to disk per `vuln-report-format` (without a vulnerability do not write an empty report)  
6. You did not waste the time on the same skin mirrors / the already covered number ranges  
7. **It opens on the login page** (§4.1.1): the business surface has been found and the unauthenticated access has been dug (or it is recorded as an empty shell only after confirming that nothing can be extracted). For the login form it is enough that the visible part is broken through or disproved, do not grind  
8. **The same gate** (§4.1.2): the unauthenticated exceptions are clicked through, the other endpoints are the same login code → the four core techniques are closed. If the checklist still has the §4.2.2 endpoints, tick them off first and only then record it as done. A glance at the difference of the sibling of the same product without a new exception → it is recorded, it does not count as "the seed still has live surfaces that were not dug"  
9. **The authentication endpoints** (§4.2.2, do not write them into §4.1.1): if the checklist has the session sending / reset / rebinding / ticket swap / 2FA → the probes are ticked off or N/A + the reason. An endpoint with zero payloads = a missed test, it does not count as this round being done  
10. **The medium severity is filed**, the same object has not yet reached "can write / can see others / can take over / can execute" → **escalate the chain first, do not switch sites**. Once the file channel works switch to the business  
11. **The fat vs thin of this seed:** a fat surface (many JS / a backend / a business JSON) is dug until the object graph + the parameters with a difference (with a session add §4.2.3); a thin surface (a 403 shell, the same gate, the same skin without a new path) is disproved at a glance and recorded, it does not take the full 15 minutes and it does not open a thread with the full matrix

When there is a high severity report, before switching sites write one line proposed-for-entry / proposed-for-supplement / does-not-enter per `hunt-iter` (half a minute; writing "does not enter" also counts as done). **Merging the short table is not a condition for switching sites**, the main controller merges it later. No high severity = no proposed entry.  
**A high value lead is broken through before switching sites:** a stable injection / the RCE chain / the cross-tenant / an unauthorized sensitive read / a usable credential (the key identification + a capability example that does not affect production, not a copied string) / an arbitrary login into an account / a takeover with a password change or a rebinding — verify it and write the report or disprove it first.  
**A medium severity is not the order to switch sites:** while the escalation of the same object is not finished, follow it first.  
**A line switch is mandatory:** the site is unreachable, the human verification is blocking with no alternative host, it is a pure dead shell — record it and switch sites, do not stop working with a question. Seeing the login page is **not** a reason to switch the line.

### 4.4 The rhythm of a site

1. Decide the locked surface or the free roaming  
2. **Free roaming:** §1.0 + **§1.0.1 the single-seed closed loop** (continuing / starting new → prepare many seeds → liveness filter → only search this one S → deduplicate, drop the useless, drop the non-alive → the equity gate → dig out all the remaining live surfaces → only then search the next one → when everything is done, go random / rescan)  
3. **Locked surface:** the multiple hosts of the asset cluster / the business flow subdomains / the multiple paths of the same host; do not proactively use the FOFA to go out of scope  
4. §4.0 makes this target clear → extract the JS (the paths + the keys) → the checklist (the leads from the response are added at any time) → the effort per `src-value` §1.1: without an account, once the unauthorized access works swap the id, then the authentication endpoints / the four core techniques; with an account swap the id while carrying the session / add a field and then fire the four core techniques (including XSS) → this round is done  
5. What you break through is filed to disk per `vuln-report-format`; a medium severity on the same object escalates the chain first  
6. The reports do not grow for a long time → the self-check of §2; a thin shell switches sites, a fat surface fills in the types that are not ticked  

---

## 5. The heartbeat self-check (go through it once per round)

- [ ] Locked surface or free roaming? Was the locked surface locked down by mistake or are multiple hosts not followed / did you go out of scope with the FOFA?  
- [ ] `*src-experience.md` on the disk is opened in parallel with the short table; not having one is not a gap and does not mean the matrix was dug less  
- [ ] Were as many seeds as possible prepared (the business names + the wholly owned levels 1～4 + the root domains / the registrations), with no upper limit on the number? Were they mistakenly cut down to a fixed number?  
- [ ] Did the good surfaces of the FOFA / of the site feed the **new registered root domain** back into the seed queue (only searched after this seed is dug out, §1.1.1)?  
- [ ] **The single-seed closed loop (§1.0.1):** was one searched → deduplicated, the useless and the non-alive dropped → the rest dug out → only then the next one searched? Were several seeds searched at once?  
- [ ] Is the queue persisted? Are pending/doing/done updated? When continuing the hunt, were the done/covered skipped first?  
- [ ] Was the P2 liveness-filtered first? Are the dead registrations cold?  
- [ ] Is the hummingbird being done for every entry? Is an equity investment company dug as if it were the group?  
- [ ] When everything has been done, was a random new business name used **first**, and does the rescan have the evidence of something new first? Have **two in a row in this round** of `0 new` already been switched to random? Has a rescan factory been opened to brush covered?  
- [ ] Have the untested paths of the same host been mistakenly cut? Are the checklist / the matrix making progress?  
- [ ] Has the next one been opened as soon as this seed was just done? Does the final reply contain a continuation question?  
- [ ] When the FOFA quota is used up, did you stop brushing and dig what is already in the pool? Is the progress being filled up with counts?  
- [ ] **§2.1:** is this seed still opening new seeds with the FOFA while it has undug live surfaces? Is the mapping being used to fill the numbers before §4.3? Is a good word only fed back without a change of route? Are multiple threads a double FOFA factory?  
- [ ] In the last 15～20 minutes: is at least one of the checklist / the four core technique payloads on the differential surfaces / the id swap with a session / the report making progress? (extracting the JS / the object graph of a fat surface counts as progress; nothing at all + only the expansion → go back to the deep digging)  
- [ ] **The injection parameter table of this site / the SSRF · URL parameters / the XSS echo write / the RCE sink — were they fired on the differential surfaces per §4.2.1?** Were only the unauthorized reads piled up for days? Was `'` sprayed at every path to tick things off?  
- [ ] When it opens on the login page: was the business surface found and dug (the gateway of this host or the host after the redirect)? Was the login form ground endlessly? (§4.1.1)  
- [ ] When the checklist has the session sending / reset / rebinding / ticket swap / 2FA, is §4.2.2 ticked off or N/A? An endpoint with zero payloads is a missed test; grinding the form / the default password is spinning  
- [ ] With a session, were the §4.2.3 object graph / the id swap / adding a field attacked? Was the registration ground for a second account?  
- [ ] Did the id/url/token in the responses enter the checklist of this site? Once the list is broken through, were the attachments / the exports shot at?  
- [ ] Was only the path extracted from the JS, and the salt / the encrypted id / the hidden routes / the demo account not even looked at?  
- [ ] When a medium severity was filed, was the chain of the same object escalated first? Was a thin shell of this seed treated as a fat surface and sprayed with the full matrix?  
- [ ] Are the business endpoints already at the same gate (the same login code, the unauthenticated exceptions clicked through) and you are still opening the full matrix of the sibling of the same product? (§4.1.2) If the authentication endpoints are not attacked yet, was §4.2.2 closed first?  
- [ ] Have the rules of this section been misread as digging less / searching less / covering fewer types? (if so, correct it per §2.1.0, the capability is not capped)  

---

## 6. In one sentence

First decide the locked surface / the free roaming.  
**Free roaming:** prepare as many seeds as you can (the business names + the wholly owned levels 1～4 + the root domains / the registrations, **there is no upper limit on the number**, dozens to hundreds of entries are normal for a big SRC) → persist the queue → when continuing in an old folder skip what has already been dug and searched → **the single-seed closed loop (§1.0.1): search one seed → deduplicate, drop the useless, drop the non-alive → dig out the rest → only then search the next one** (the P2 is liveness-filtered first; **searching several seeds at once is forbidden**) → 100% holding (the hummingbird only for the doubtful) → **the full in-site matrix (deep digging first §2.1)** → **a good surface is only fed back, never a change of route (§1.1.1)** → once the remainder of a seed is dug out, the next one immediately (do not ask to continue) → when everything is done, search again randomly or rescan for the new ones.  
**Locked surface:** follow the multiple hosts of the asset cluster / the business flow to the end, do not use the FOFA to go out of scope.  
What you break through is filed to disk per `vuln-report-format`; the spinning corrects itself.  
**When it opens on the login page:** first find the business surface, the main business is the unauthenticated hunting; for the login form, as soon as the visible part is broken through or disproved you stop. Seeing the login page is not a reason to switch the asset (§4.1.1). All the business endpoints are the same login code and the unauthenticated exceptions have been clicked through → the same gate stops, a glance at the difference of the sibling, no other full matrix (§4.1.2).  
**The authentication endpoints** (the session sending / reset / rebinding / ticket swap / 2FA) with an entry point are ticked off per §4.2.2, without an entry point N/A; the form shell is not ground. When you get into an account or change someone else's password / binding, file it per the format.  
**The in-site tactics:** first §4.0 makes this target clear; extracting the keys from the JS is not only about the paths; the leads from the response enter this site's queue. The effort per `src-value` §1.1: without an account, once the unauthorized access works swap the id; with an account swap the id while carrying the session and then fire the four core techniques (including XSS, without downgrading it). A medium severity on the same object escalates the chain first. A fat surface is dug deep, a thin shell at a glance.  
**Injection / SSRF / XSS / RCE are fired on the differential surfaces per §4.2.1 and must not go days without being fired**; the four classes are pushed just as hard; the probe is chosen by the stack; only piling up the unauthorized reads is forbidden; spraying `'` at every path to tick things off is forbidden.  
**The rhythm password:** search one seed → clean it → dig out the remaining live surfaces → only then switch the seed with the FOFA; inside this seed the checklist comes before the matrix and the matrix comes before switching sites; under a rate limit you only dig the pool. The rules of this section only prevent the expansion from spinning, they **do not cut** the breadth of the seeds, the depth of the types and the ability to break through.
