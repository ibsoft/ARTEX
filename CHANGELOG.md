# Changelog

The important changes of this project are recorded in this file. The format follows [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/).

## [Unreleased]

## [0.3.44] - 2026-12-22

### Greek console interface

The web console now ships a second interface language. **English stays the
default**; Greek is the second locale.

- The language selector is back in the top bar and on the sign-in screen, and
  the *System → Settings → Search & interface* page holds the same choice. The
  selected locale is stored in the browser (`artex_insbhrs_locale`) and applied
  after the hydration, so the prerendered HTML stays English.
- The message catalogs keep the English strings as the source of truth. Every
  catalog has a Greek overlay next to it (`*.gr.ts`, `screen-catalog.gr.a.ts`,
  `screen-catalog.gr.b.ts`); a key that has no Greek value falls back to the
  English string instead of rendering an empty label.
- The document language, the page title and the meta description follow the
  active locale, and the dates use the Greek calendar format and month names.
- The message keys, the API payloads, the file names and the static export are
  unchanged, so the Go service keeps serving the same bundle and the existing
  URLs keep working.
- The AI output, the prompts and the raw tool output stay verbatim; only the
  fixed interface text is translated.
- The Greek alphabet is served by a bundled Noto Sans / Noto Sans Mono subset
  (SIL OFL 1.1). The subsets are declared with a `unicode-range`, so the
  interface font never receives the Greek glyphs and a lowercase omega no
  longer renders at the cap height.

### Skill instructions in English

All 78 skills (167 files) are English now. The previous Chinese instructions
were translated; **the instructions themselves did not change**: the structure,
the tables, the code blocks, the identifiers, the file names and the cross
references are the same as before.

- The translation was checked mechanically: the Python files parse to the same
  AST, the shell blocks keep the same code lines, the code blocks are
  byte-identical under a mask and no Chinese character is left in the tree.
- `skills/src-hunting/references/打穿短表.md` was renamed to
  `skills/src-hunting/references/technique-index.md` (the reference is updated
  accordingly).

### The sandbox ships the toolchain the skills call by name

The worker sandbox image now installs the tools the skills name in their
examples, so an agent can run the documented command instead of discovering
that the binary is missing.

- `scripts/sandbox-toolchain.sh` installs and pins the release binaries (the
  projectdiscovery scanners, nuclei, ffuf, gobuster, feroxbuster, dirsearch
  equivalents, the secret scanners, jaeles, bettercap, websocat, k6, vegeta,
  rizin), the Go tools that publish no release binary (amass, hakrawler,
  kerbrute) and the tools that come from a source tree (radare2 / rabin2,
  Responder, PetitPotam.py).
- Every version is pinned and the resolved versions are written to
  `/opt/artex-tools/VERSIONS.txt`; the tool set is verified inside the image
  by `scripts/verify-sandbox-tools.sh`.
- A download that fails does not break the build: the tool is recorded in
  `/opt/artex-tools/MISSING.txt` instead. `SANDBOX_TOOLCHAIN_STRICT=1` turns a
  missing tool into a build failure, and `SANDBOX_TOOLCHAIN_GHIDRA=1` opts into
  the Ghidra headless analyzer (about 400 MB, off by default).
- The tools that cannot be obtained from a build host are listed in
  `/opt/artex-tools/UNAVAILABLE.txt` with the reason: `bloodhound-python` (the
  name on PyPI is an unclaimed placeholder), `dalfox`, `tplmap`, `netexec`,
  `nikto`, `msfconsole`, `printerbug.py`, `noPac.py`, `pywhisker.py`,
  `frida-server` and `gpp-decrypt`.
- `impacket` is pinned to `0.12.0`, the last release that ships the example
  scripts the skills call (`secretsdump.py`, `wmiexec.py`, `ntlmrelayx.py`).
  The scripts are also put on the PATH under the `impacket-` prefix the
  instructions use.
- The image also gained the clients the skills call: `smbclient`, `ldapsearch`,
  `rpcinfo`, `hashcat`, `john`, `hydra`, `sqlmap`, the Android build tools,
  `tshark`, `tcpdump`, `gdb`, `strace`, `ipmitool`, `aircrack-ng`, `siege`,
  `nbtscan`, `netdiscover` and the Ruby runtime of `wpscan` / `evil-winrm`.
- The `nuclei_scan` tool is now seeded as a real command tool: it runs the
  pinned binary against the baked template set (8936 templates, no download) and
  returns the matches as JSON lines. The seed is idempotent, so a tool that
  was edited, disabled or deleted in the UI is never touched again.

### The skills declare the host they need

- The `compatibility` field of the skill frontmatter now states whether the
  workflow needs a Windows host. The sandbox container is Linux, so the skills
  that call `Rubeus.exe`, `SharpHound.exe`, `Certify.exe`, `pe-sieve64.exe`,
  `winPEASx64.exe`, `PowerUp.ps1`, `Seatbelt.exe`, `PrintSpoofer.exe`,
  `accesschk.exe` or the WeChat client are marked as *Windows-only host* or
  *Mixed* (the part that runs in the sandbox is named).
- Three skills had a malformed frontmatter (`mini-program`,
  `pentest-verification`, `scopesentry`): the YAML was invalid, so the parser
  silently dropped the name and the description of the skill. They are fixed.

### Upgrade Notes

- The sandbox image grew from about 2.5 GB to about 4.7 GB. A deployment that
  builds the image locally needs the free disk space; a deployment that pulls
  the image from Docker Hub gets it with the next pull.
- For Docker deployments, run `./update.sh --upgrade --tag v0.3.44` in the host
  deployment directory, after overwriting the local `docker-compose.yml`,
  `update.sh` and `scripts/deploy-lib.sh` with the v0.3.44 ones.
- The skills are English now. A deployment that keeps an own `skills/`
  directory should replace it with the v0.3.44 one, otherwise the old Chinese
  instructions stay in place.

## [0.3.43] - 2026-12-19

### Bug Fixes

- **The transparent gateway could not create its TUN interface on Linux**: the
  interface name `artex-insbhrs-tun0` was 18 characters long, but the kernel
  allows only 15 (`IFNAMSIZ` - 1), so the interface creation failed. The name
  is now `artx-tun0` in the gateway, in the routing rules and in the sandbox
  firewall script.

## [0.3.42] - 2026-12-18

### Rebrand

The project is now **ARTEX-InsBhrs**. The product name, the binary, the Docker
images, the internal networks, the Go module path and the HTTP headers carry the
new brand.

- The display name, the page title and the meta description read `ARTEX-InsBhrs`.
- The binary is `artex-insbhrs`; the Docker images are `artex-insbhrs`,
  `artex-insbhrs-gateway` and `artex-insbhrs-sandbox`; the `cmd/artex` and
  `cmd/artex-gateway` packages are now `cmd/artex-insbhrs` and
  `cmd/artex-insbhrs-gateway`.
- The Go module path is `github.com/Autumn-27/artex-insbhrs`.
- The environment variables move from the `ARTEX_` prefix to `ARTEX_INSBHRS_`,
  and the internal HTTP headers become `X-Artex-InsBhrs-*`.
- The release source, the Docker Hub namespace and the download links point at
  `ibsoft/ARTEX` instead of the upstream publisher.
- The legacy `*_artex-internal` docker network name is still recognised by the
  deployment scripts so that the networks of an older release are cleaned up.

### English-only console

The whole project is English: the code comments, the user-facing messages, the
AI prompt templates, the SQL schema, the shell scripts, the Docker files, the
CI workflows and the documentation.

- The localisation layer is simplified to a single `en` locale: the message
  catalogs hold plain English strings, the language switcher is removed and the
  `zh-CN` locale is gone. The message keys and the API stay stable.
- The runtime matchers that translate the server messages are re-pointed onto
  the English strings the server now returns.
- The built-in agent descriptions in the message catalog match the descriptions
  the Go side seeds.
- The reason prefix written by the server is `[Model]`; the approval views strip
  both the current and the legacy prefix.

### Upgrade Notes

- For Docker deployments, run `./update.sh --upgrade --tag v0.3.42` in the host
  deployment directory, after overwriting the local `docker-compose.yml`,
  `update.sh` and `scripts/deploy-lib.sh` with the v0.3.42 ones.
- **The environment variables were renamed**: every `ARTEX_*` setting is now
  `ARTEX_INSBHRS_*`. Update the `.env` file before the upgrade, otherwise the
  new container starts without the database, sandbox or proxy settings.
- The stored browser preferences move from the `artex_*` keys to the
  `artex_insbhrs_*` keys; the previous ones are ignored.
- A database that was created by an earlier release keeps working: the schema
  is applied idempotently on every startup.

## [0.3.41] - 2026-12-16

### Security Fixes (sandbox escape, upgrading is strongly recommended)

Fixed a complete exploit chain that allowed escaping from the task sandbox to root on the host: an agent used the interactive shell running inside the control plane process to obtain root inside the control plane container, then exploited a docker-socket-proxy symlink-mount bypass together with an arbitrary-GID exec, ultimately creating a privileged container that took over the host.

- **The control plane no longer gives the agent a local shell**: In Docker sandbox mode the interactive shell tools that execute inside the control plane process, such as `shell_open` / `shell_send`, are no longer injected, and the `Monitor` tool that the SDK auto-injects is disabled through the session-level `DisallowedTools` (this policy takes effect before bypass mode).
- **docker-socket-proxy mount validation resolves symlinks**: The bind source is `Lstat`ed level by level under `ARTEX_INSBHRS_HOST_DATA_DIR`; symlinks, non-existent paths and files whose type does not match are rejected; `docker-socket-proxy` needs to mount the data directory read-only (already configured in compose, with the read-only traversal capability `DAC_READ_SEARCH` granted).
- **docker-socket-proxy only allows the fixed sandbox user**: Container creation and exec are only permitted for `ARTEX_INSBHRS_SANDBOX_USER` (default `1000:1000`); an arbitrary non-zero uid/gid is no longer accepted (for example borrowing the GID of the host's docker group).
- **The file tools now use kernel-level directory constraints**: Read, Write, Edit, MultiEdit, LS, Glob and Grep in the sandbox / task workspace all execute through `os.Root`, so a symlink pre-planted in the sandbox or swapped in by a race can no longer let the control plane read or write files outside the workspace (previously `Grep` could read out `jwt.key` through a symlink). The attachment copying and the attachment reading were changed to `os.Root` as well.
- **The control plane enforces an SSRF policy on direct outbound connections**: WebFetch (the direct-connect fallback when there is no proxy or the proxy fails) and the custom HTTP tools without a configured proxy validate the resolved IP of every connection against the SSRF rules of the recording proxy, covering redirects and DNS rebinding.
- **Child processes no longer inherit the infrastructure credentials**: `ARTEX_INSBHRS_PG_DSN`, `ARTEX_INSBHRS_DOCKER_PROXY_TOKEN`, `ARTEX_INSBHRS_GATEWAY_TOKEN`, `POSTGRES_PASSWORD` and `ARTEX_INSBHRS_PG_APP_PASSWORD` are removed from the environment of the child processes spawned by the local Bash, the local MCP stdio and the custom command tools.

### Defense in Depth (deployment changes)

- **The control plane container runs as non-root**: The `artex-insbhrs` service runs as `ARTEX_INSBHRS_RUN_AS` (default `1000:1000`, it must match `ARTEX_INSBHRS_SANDBOX_USER`), with `cap_drop: ALL` and `no-new-privileges` enabled; a new one-shot service `artex-insbhrs-perms` migrates the ownership of `./data` and `./skills` to that user before startup (the data directory is migrated as a whole only once, and only when the ownership changes). `/app` inside the image belongs to `1000:1000`, so the "one-click update" button on the page still works.
- **The Postgres application account is now a non-superuser**: A new one-shot service `postgres-roles` creates the non-superuser `ARTEX_INSBHRS_PG_APP_USER` (default `artex_insbhrs_app`) and transfers the ownership of the tables, sequences, views, functions and types under public to it; the control plane only receives the DSN of that account, and the superuser password no longer enters the control plane container. The `pg_dump` of the snapshot backups now uses `--no-owner --no-privileges`.

### Upgrade Notes

- For Docker deployments, run this in the host deployment directory: `./update.sh --upgrade --tag v0.3.41`. `update.sh` automatically generates `ARTEX_INSBHRS_PG_APP_PASSWORD` in `.env`.
- **Non-git deployments** must first overwrite the local files with the `docker-compose.yml`, `update.sh` and `scripts/deploy-lib.sh` of v0.3.41, and then run the upgrade command above; when only the image is updated while the old compose file is kept, the deployment-layer protections described above will not take effect.
- The first startup changes the ownership of `./data` to `ARTEX_INSBHRS_RUN_AS` (on the host this usually corresponds to the user with uid 1000).
- For deployments that have run untrusted tasks, it is recommended to rotate `POSTGRES_PASSWORD`, `ARTEX_INSBHRS_DOCKER_PROXY_TOKEN` and `ARTEX_INSBHRS_GATEWAY_TOKEN` in `.env` after the upgrade, and to delete `data/jwt.key` so that it is regenerated (all the login sessions will be invalidated).

## [0.3.40] - 2026-12-15

### Bug Fixes

- **The exported evidence ZIP was missing the task screenshots (#279, PR #280)**: When the exporter resolves `findings/screenshots/...` in a report, it now also looks under `data/tasks/*/` in addition to the session directory, so the screenshots produced by a task are no longer lost from the ZIP.
- **Garbled Chinese file names in the Markdown ZIP (#234, #226, PR #211)**: The vulnerability report file names are truncated on UTF-8 character boundaries, so multi-byte characters are no longer cut in half, which used to make the zip lose the UTF-8 flag and garble the whole string after extraction.
- **The source installation fails with `cp: server/webui/dist: No such file or directory` (#142, #117, PR #219)**: `install.sh` now creates the directory before copying the frontend artifacts.
- **The sandbox cannot start on Docker 25+ (#283, PR #267)**: The built-in Docker client uses Engine API 1.44 by default (Docker 25 rejects 1.43 and later), and it can be overridden via `ARTEX_INSBHRS_DOCKER_API_VERSION`.
- **Task / agent behaviour fixes**: The worker system prompt now tells it the wall-clock budget of the current round (PR #268); the quality rules of the goal decomposition are now built into the code and no longer lost when the prompt is edited (PR #266); the reason an intent ran out of budget (step count / wall clock / interrupted by the wrap-up) is recorded and shown to the planner (PR #261); passing the overall goal or the task description verbatim as a subgoal is rejected (PR #259); `set_goals` no longer writes the same goal repeatedly (PR #249); the seed intent now describes the first reconnaissance step instead of the whole goal (PR #258); writing a report tolerates a passed vulnerability row ID and raises an error when none of them match (PR #256); in local mode `wget` trusts the interception proxy CA (PR #255).
- **Tool process cleanup (PR #248)**: On cancellation / timeout the descendant processes that detached from the process group via `setsid` are cleaned up as well.

### Improvements

- **Reduced load for the dashboard and the tool history queries (PR #265)**: The tool history first fetches the IDs page by page and then joins the results, the counters and the asset type statistics use a 5-second coalescing cache, and the list page pauses the polling while the tab is in the background; two partial indexes were added to the `activity` table.
- **The task details show the trigger-driven agent sessions (PR #254)**: The trigger-driven sessions such as supervisor / verifier / reporter record the task they belong to and are listed in the conversations tab of the task details.
- **Reproducible frontend builds (PR #123)**: The `BUILD_ID` is pinned (by default the short hash of the current commit, overridable via `ARTEX_INSBHRS_BUILD_ID`; it falls back to `artex-insbhrs` when there is no `.git`; the override value may only contain letters, digits, dots, underscores and hyphens). Repeated builds of the same commit produce byte-identical frontend artifacts, which makes it easy to reconcile them against the source.

### Upgrade Notes

- For Docker deployments, run this in the host deployment directory (containing `update.sh` and `docker-compose.yml`):
  - `./update.sh --upgrade --tag v0.3.40` (if a proxy is needed, prepend the proxy environment variables as shown in the command generated on the page)
- The first startup creates two indexes on the `activity` table, so the startup takes a little longer when there is a large amount of historical data.
- If the host Docker is older than 25 (Engine API below 1.44), set `ARTEX_INSBHRS_DOCKER_API_VERSION=1.43` in `.env`.

## [0.3.39] - 2026-12-09

### Improvements

- **The "Version and updates" host upgrade command now explicitly carries the latest stable `--tag`**: For Docker deployments the generated host upgrade command no longer omits the target version when `ARTEX_INSBHRS_TAG` is empty or `latest`; it uniformly uses the latest stable release that the program has already queried from GitHub (normalised with a `v` prefix, not reusing the stale tag from `.env` and not hardcoding a version number), generating `./update.sh --upgrade --tag vX.Y.Z` (when an update proxy is configured, the `HTTP_PROXY` / `HTTPS_PROXY` / `ALL_PROXY` environment variables are spliced in automatically and the command supports one-click copying). Until the latest stable version number has been found, no version number is made up and no copyable upgrade command is shown; it appears once the query completes. The security boundary of only generating a fixed upgrade command and never letting the web page run arbitrary commands on the host is preserved, and the corresponding frontend unit tests were added.

### Upgrade Notes

- For Docker deployments, run this in the host deployment directory (containing `update.sh` and `docker-compose.yml`):
  - `./update.sh --upgrade --tag v0.3.39` (if a proxy is needed, prepend the proxy environment variables as shown in the command generated on the page)

## [0.3.38] - 2026-12-08

### Improvements

- **Docker upgrades skip the pull of unchanged images based on the remote manifest digest**: When running `./update.sh --upgrade`, `scripts/deploy-lib.sh` first compares the remote manifest digest of every deployment image (`artex-insbhrs`, `artex-insbhrs-gateway`, `postgres` and the `ARTEX_INSBHRS_SANDBOX_IMAGE` sandbox image) with the local image digest; when the digests match the pull of that image is skipped, and `docker pull` only runs when the digest changed, the image is missing locally or the digest cannot be inspected. When only `docker-compose.yml`, `update.sh`, `scripts/deploy-lib.sh`, the firewall script or the `.env` template changed, the unchanged images are no longer downloaded again, while the containers that need an update are still rebuilt with the new configuration; the `--skip-pull` parameter is retained and the regression tests in `scripts/deploy_test.sh` were completed.
- **Docker host upgrade guidance and proxy integration on the "Version and updates" page**: For Docker deployments "run the full upgrade command in the host deployment directory" is promoted to the primary action (with an explicit hint to run it in the host deployment directory and not inside a running container); the upgrade command is generated automatically as `./update.sh --upgrade` or with `--tag` according to the `ARTEX_INSBHRS_TAG` passed in via `.env` (with a "stuck" reminder when a version number is hardcoded); the update proxy of the same area is reused directly and can be edited, producing in real time a fixed upgrade command with the proxy environment variables that supports one-click copying (without opening up an arbitrary host shell execution channel); the original button that only replaced the main program is kept but demoted to a secondary action, keeping its note that it does not update the proxy, the gateway and the sandbox images.

### Upgrade Notes

- From this version on, the Docker deployments must run the full upgrade in the host deployment directory (containing `update.sh` and `docker-compose.yml`):
  - When `ARTEX_INSBHRS_TAG` in `.env` is `latest` or left empty: `./update.sh --upgrade`
  - When `ARTEX_INSBHRS_TAG` in `.env` is set to a specific version number: `./update.sh --upgrade --tag v0.3.38`

## [0.3.37] - 2026-12-08

### Bug Fixes

- **HTTP Basic Auth is compatible with the gateway policy sync / the upgrade health check (#244)**: The `/api/internal/*` endpoints, which already have their own token authentication, are exempted from the outer HTTP Basic Auth gate (the path is sanitized first to prevent a traversal bypass), while the Basic Auth gate on all the other routes of the site remains unchanged; this fixes the problem where the `artex-insbhrs-gateway` policy sync kept returning 401 once Basic Auth was enabled. In `scripts/deploy-lib.sh`, `wait_for_health` treats an HTTP 401 response from `/api/health` as "the service is ready" (it still rejects 403/5xx/timeouts), which avoids a spurious 60-second rollback when `update.sh` is run with Basic Auth enabled.
- **Self-healing of the `docker-socket-proxy` DNS resolution and of the internal network after an upgrade (#242)**: In `docker-compose.yml` the `artex-insbhrs-internal` alias and a token-verified `/_ping` health check are declared explicitly for `docker-socket-proxy`, and `artex-insbhrs` now starts only after `docker-socket-proxy` is ready (the existing authentication and sandbox restrictions are not relaxed); `scripts/deploy-lib.sh` automatically detects the legacy pinned tag and any drift of the `artex-insbhrs-internal` / proxy container networks, and after the upgrade it actually probes the connectivity of `docker-socket-proxy:2375/_ping` from inside the `artex-insbhrs` container, rebuilding and fixing it automatically when it is abnormal and cleaning up the leftover orphan networks; the main service adds a short retry for the sandbox reconciliation at startup.
- **Per-task temporary directories and the isolation of the local run area (#239)**: A separate private `.tmp` directory is created for every task/conversation, and the de-duplicated `TMPDIR` / `TEMP` / `TMP` / `ARTEX_INSBHRS_TMPDIR` are passed to the Bash, the background commands, the custom script tools and the stdio MCP; in local mode the built-in file tools (Read/Write/Edit/MultiEdit/LS/Glob/Grep) are strictly limited to the task/session root directory and the symlink escapes are intercepted; the Docker sandbox container explicitly sets `TMPDIR` / `TEMP` / `TMP=/tmp`, which ensures that task A cannot read the temporary files of task B.
- **Server-side pagination for the task list and the other full-table list endpoints (#237)**: `GET /api/tasks` supports server-side search, status/category filtering, sorting and pagination (the metrics are aggregated per page scope; the old calls that pass no pagination parameters default to the first page and keep the compatible structure instead of becoming an empty list); server-side pagination was added in the same way for `GET /api/conversations`, `GET /api/schedules` and `GET /api/companies` (keeping the bare-array compatibility for the old calls), and the paginated fetching was wired up in the frontend for the tasks, the dashboard, the scheduled tasks, the conversations, the company assets and the vulnerability conversations.

### Upgrade Notes

- For the Docker sandbox deployments affected by the changes to `docker-compose.yml` and `scripts/deploy-lib.sh`, it is recommended to run this in the host deployment directory:
  - **git clone deployments**: `git pull --ff-only && ./update.sh --upgrade --tag v0.3.37 --skip-git-pull`
  - **Non-git deployments**: synchronise the `docker-compose.yml`, `update.sh`, `scripts/deploy-lib.sh` and `scripts/artex-insbhrs-sandbox-firewall.sh` of `v0.3.37`, then run `./update.sh --upgrade --tag v0.3.37 --skip-git-pull`

## [0.3.36] - 2026-12-07

### Security Hardening

- **Refactoring of the Docker proxy authentication and of the least privilege (#235)**: The unauthenticated `tecnativa/docker-socket-proxy` was removed and replaced by reusing the `artex-insbhrs docker-proxy` service built into the control plane image (it joins only the `artex-insbhrs-internal` internal network, publishes no port to the host, and uses `cap_drop: ALL`, `no-new-privileges:true` and `read_only: true`). Every Docker API request is required to carry the shared secret `X-Artex-InsBhrs-Docker-Token`, only the minimal set of endpoints actually used by the ARTEX-InsBhrs sandbox lifecycle is allowed, and the container creation and the command execution request bodies undergo a strict structural validation and re-serialization (forcing non-root, managed naming and labels, and forbidding the privileged mode, the host namespaces and the arbitrary path mounts). The unused image, restart and info allowances as well as the blanket `POST`/`EXEC` allowances were removed.
- **Defense-in-depth isolation between the sandbox and the internal network, and the host upgrade automation**: The main service automatically resolves the IP addresses of the internal services and the `artex-insbhrs-internal` subnet and synchronises them to the interception proxy and to `artex-insbhrs-gateway` (explicitly blocking the access to the internal subnets before the `ARTEX_INSBHRS_GW_FWD` allow rules); `install.sh` and `update.sh` automatically generate `ARTEX_INSBHRS_DOCKER_PROXY_TOKEN`, reject the legacy unauthenticated proxy orchestration, handle the migration of the legacy internal network automatically, and write the host firewall rules from `scripts/artex-insbhrs-sandbox-firewall.sh` after the installation/upgrade/rollback.
- **Guided host upgrade for the legacy proxy**: If an existing user upgrades the main program through the "one-click update" button on the page but has not yet switched to the authenticated proxy on the host, the console automatically shows a hint dialog (and keeps a permanent note on the "System → Sandbox" page) offering one-click copy upgrade commands for both the git and the non-git deployments; the hint disappears automatically once `./update.sh --upgrade` has been run on the host.

### New Features

- **2026 ARTEX-InsBhrs annual summary report (#229)**: A count-only annual summary was added (`GET /api/reports/annual?year=2026`, `POST /api/reports/annual/seen`), aggregated directly on the PostgreSQL server: the vulnerability results of the whole year of 2026, the number of consecutive active days, the most productive month, the effective exploration time, the asset coverage, the tool/skill/LLM token counts and the cache hit rate, and the optional total number of the traffic records. It **contains no domain name, IP address, company name, task name or vulnerability title**.
- **Eight-screen colour-block recap and high-resolution local saving**: The console gained an eight-screen paged annual summary dialog (supporting Chinese and English, keyboard paging and a permanent "2026 Summary" entry in the top bar to revisit it). The last screen embeds a share-card studio built on the browser's native Canvas 2D, supporting **Colour Clash Pop / Dark Glass / Geek Terminal** — 3 skins × **landscape 16:9 / portrait 9:16** — 2 aspect ratios, with one-click saving of the 2x high-resolution PNGs and of the count-only Markdown summary to the local disk. The instances with 2026 data pop it up once automatically after the upgrade completes (the server persists the "already viewed" state, and it automatically yields to the host proxy security upgrade dialog so that the two do not overlap); the instances without data stay silent and do not get in the way.

### Upgrade Notes (must read for the Docker sandbox deployments)

- This release contains the `docker-socket-proxy` authentication hardening and the host firewall rule changes, and **clicking the "one-click update" button on the page alone can neither replace the proxy container nor write the host firewall**. Please run the following command in the original host deployment directory to complete the whole upgrade in one go (all the data is preserved):
  - **git clone deployments**: `git pull --ff-only && ./update.sh --upgrade --tag v0.3.36 --skip-git-pull`
  - **Non-git deployments**: first synchronise the `docker-compose.yml`, `update.sh`, `scripts/deploy-lib.sh` and `scripts/artex-insbhrs-sandbox-firewall.sh` of `v0.3.36`, then run `./update.sh --upgrade --tag v0.3.36 --skip-git-pull`

## [0.3.35] - 2026-12-04

### Core Architecture Highlights (containerised sandbox and transparent proxy gateway)

- **Per-task/per-conversation container sandbox isolation (`artex-insbhrs-sandbox`)**: Every task and conversation runs the Bash, the scripts and the Playwright browser in its own non-root Docker container; the controller manages the containers with the least privileges through `docker-socket-proxy`, the sandbox bridge disables the inter-container communication (`enable_icc=false`), and the memory/CPU/PIDs/SHM limits as well as the automatic shutdown on idle or on completion are supported.
- **Full-traffic transparent proxy gateway (`artex-insbhrs-gateway`)**: Using TUN + gVisor netstack (including the policy-route self-healing), it takes over all the sandbox TCP / DNS / UDP / ICMP traffic at the host network layer and hard-blocks the direct NAT from the sandbox to the public internet; once a proxy or a proxy pool is enabled, the original TCP and the DNS-over-TCP are transparently forwarded through the upstream proxy, and the direct UDP/ICMP is blocked by default to prevent leaking the real egress IP.
- **Proxy pool and per-container routing control**: It supports the scheduled rotation of the proxy pool, the health-check cooldowns, the failover and the automatic pause/resume when the whole pool fails, and it allows the egress policy to be set independently per task / conversation / scheduled-task container (inheriting the global proxy pool, binding a designated proxy node, using a custom proxy or connecting directly).

### What's New and Improved in This Release

- **Improved host sandbox upgrade commands and the rejection of the legacy orchestration**: In local mode the sandbox container page and the sandbox card of the system settings show two separate one-click copy command sets, one for the **git clone deployments** (`git pull --ff-only && ./update.sh --upgrade --tag <version> --skip-git-pull`) and one for the **non-git deployments** (which automatically backs up the old `docker-compose.yml` and synchronises the orchestration and the scripts of the matching version); `scripts/deploy-lib.sh` gained a `validate_sandbox_compose` check that rejects the legacy two-service `docker-compose.yml` files that lack `docker-socket-proxy` / `artex-insbhrs-gateway` / `ARTEX_INSBHRS_SANDBOX_MODE`, and the `docker-compose.yml` is backed up and rolled back together with the deployment snapshot.
- **The shell scripts switch between Chinese and English automatically based on the system time zone**: `install.sh`, `update.sh`, `scripts/deploy-lib.sh`, `start.sh`, `build.sh`, `dev.sh` and `reset-password.sh` automatically choose the Chinese or the English output according to the host time zone (the time zones of Greater China produce Chinese, all the other time zones produce English, and `ARTEX_INSBHRS_LANG=zh|en` can explicitly override it).
- **Improved update dialog and release notes**: The "standalone container → sandbox isolation" irreversible-upgrade notice of the "Version and updates" dialog of the system settings is now only shown in the Docker non-sandbox mode, so that the users who already run the sandbox-isolated version do not see a misleading hint during the later routine upgrades; the GitHub Release workflow automatically extracts the matching release notes from `CHANGELOG.md` and attaches the multi-architecture image information of the three images `artex-insbhrs` / `artex-insbhrs-gateway` / `artex-insbhrs-sandbox`.
- **Slimmed-down sandbox image (`artex-insbhrs-sandbox`)**: The Node.js runtime is now copied from the official `node:22-bookworm-slim` image (the NodeSource repository and gnupg are no longer pulled in), the minimal Chromium runtime plus the Chinese fonts replace the Xvfb / Mesa / LLVM / multi-language fonts that `playwright install --with-deps` brought in, the unused `chromium-headless-shell` is skipped, WidevineCdm and the non-Chinese/English language packs are stripped and the npm cache is cleaned; the uncompressed size drops from about 2.38 GB to 1.29 GB (-46%) and the compressed size from about 614 MB to 339 MB (-45%); the screenshots taken through the Playwright MCP / CLI (including the Chinese pages) were verified to work.
- **Fixed the case where, with a deployment directory named `ARTEX-InsBhrs`, the service was unreachable from outside, the upgrade health check returned 403 and an automatic rollback was triggered**: The main service connects to both the internal network and the sandbox network, and Docker picks the default network and the port publishing target in alphabetical order of the network names; the `artex_insbhrs_artex-internal` network that compose generates automatically sorts after `artex-insbhrs-sandbox`, so `8787/8788` was forwarded to the sandbox bridge — the access from the other machines timed out, while the access from the host itself (the `update.sh` health check, the `artex-insbhrs-gateway` policy sync) was mistaken for a sandbox source and returned 403. The internal network is now always named `artex-insbhrs-internal` (so it always sorts before the sandbox network), and a warning is issued when a custom `ARTEX_INSBHRS_SANDBOX_NETWORK` sorts too early; as a fallback, the main service automatically reads all the gateway addresses of the sandbox network (IPv4 / IPv6) at startup and no longer treats them as sandbox sources. No configuration change is required from the user.
- **Automatic detection of the sandbox subnet conflicts**: Before creating the sandbox network, `install.sh` / `update.sh` check whether the default subnet `172.30.0.0/16` overlaps the local interfaces, the routes (including the VPNs) or the other Docker networks; on a conflict an idle alternative subnet is used automatically (starting at `10.230.0.0/16`) and written to `.env`; an existing sandbox network keeps its original subnet and a manually specified subnet is left untouched; when the subnet variable is not set, `artex-insbhrs-sandbox-firewall.sh` reads the actual subnet directly from Docker.
- **Fixed the rollback error after a failed upgrade from a legacy version without the gateway**: When the snapshot contains no gateway image, the rollback now falls back in turn to the target version available locally, to `latest` or to any local `artex-insbhrs-gateway` image; the rollback start adds `--no-build`, so it no longer tries to build `Dockerfile.gateway` because the snapshot tag cannot be found.
- **`update.sh` switches to the new script automatically after pulling the new code**: The script and `scripts/deploy-lib.sh` were read into memory before the `git pull`, so in the past the upgrade still ran with the old logic even after the new code was pulled. Now, if either of those two files changed after the pull, the new scripts are automatically re-run once (with the original arguments, skipping a second pull, and without looping). The old `update.sh` shipped with v0.3.32 and earlier cannot be retroactively changed; after pulling the new code it stops at the compose validation and prompts "please run `./update.sh --upgrade` one more time" — the second run completes the upgrade with the new script.

## [0.3.34] - 2026-12-04

### New and Improved

- The sandbox container page and the sandbox card of the settings page gained the host upgrade guidance in local mode: the one-click copy commands for `git pull` and for `./update.sh --upgrade --tag <version>` are shown, together with an explanation that the web update only replaces the main controller program inside the container; the hint card is hidden automatically once the Docker sandbox mode is enabled.
- The home page of the repository gained an English version, [README_EN.md](README_EN.md) (the Chinese `README.md` remains the default and the two can be switched between at the top), and the chain-reaction "Open Source Guardian Program" description and application link were added before the screenshot preview.

## [0.3.33] - 2026-12-04

### New and Improved

- Container-level sandbox isolation and a full-traffic transparent proxy gateway (#217, #218): The Workers and the conversation tools by default run in their own non-root Docker container (`artex-insbhrs-sandbox`), and a standalone transparent gateway (`artex-insbhrs-gateway`, TUN/gVisor netstack + 15-second policy-route self-healing) uniformly takes over the sandbox TCP/DNS/UDP traffic and the egress blocklist, supporting the per-container routing of the tasks/conversations/scheduled tasks to a designated proxy or proxy pool.
- The Docker deployment was unified into a single sandbox isolation architecture: the standalone container images and the dual-version maintenance branch were removed, the upgrade scripts (`install.sh` / `update.sh`) support the automatic permission recalibration of the legacy workspaces and the automatic rollback of the snapshot, and the upgrade button of the settings page gained a `standalone container (standalone) → sandbox isolation (sandbox)` migration with an irreversible-upgrade safety notice dialog.
- Calendar workbench for the scheduled tasks and the `@schedule` / `@task` references in the conversations: The scheduled tasks were rebuilt as an interactive calendar with month/week/day/year views (month view swimlanes, a fixed scrolling time grid for the week/day, a year view overlay and the server clock), and the tasks and the scheduled tasks can be referenced directly in a conversation for the orchestration.
- Modular upgrade of the dashboard and of the settings page: The dashboard gained the vulnerability, the container environment and the lifecycle trend charts; the settings page was split by category into modular configuration cards; the findings page restored the scrollable packet viewer and improved the toolbar wrapping.

### Fixes

- Fixed the truncated sandbox command output, the leaked scan dial slots, the false TCP/53 positives, the misaligned sandbox status display in the conversations and the `spawn_task` polling issue, and added a switch for the storage of the anomalous traffic.

## [0.3.32] - 2026-11-27

### New and Improved

- The finding merging is now judged by the AI and completed directly (#189): The manual tick-box and the pending-suggestion step were removed, the `suggest_finding_merge` tool was disabled and the "suspected duplicate group · pending confirmation" manual confirmation card was dropped; the Reporter merges directly based on the root-cause evidence or keeps the findings separate, and the acceptance conclusion of `complete_finding_case_review` is narrowed down to `merged` / `independent`. The findings page and the "Findings" tab of the task details provide a one-click "AI auto-merge" entry, and `POST /api/exploration/finding-case-review` supports automatically queueing the cleanup in batches by filter/task without passing the `finding_ids` by hand.
- The screenshot and the evidence related settings are enabled by default, and the broken Playwright MCP screenshots inside the container are fixed (#188): The browser screenshots, the screenshot time markers, the automatic agent binding of the traffic and the automatic recording of the task intelligence are enabled by default when nothing has been explicitly saved (the values that the user disabled manually are preserved); `--browser chromium` is added automatically, the browser installation version of the Dockerfile is aligned, the local `playwright-mcp` is preferred over the wrapper, and the working directory of the stdio MCP is aligned with the current session/task directory.
- Added the manual notes and the editing for the findings (#198): `PATCH /api/exploration/findings/{id}` was extended to support the modification of the title, the category, the severity, the status, the summary, the evidence, the report and the notes; the finding detail page gained a notes card and an editing dialog, the finding list and the findings tab of a task show a preview of the notes, and the notes are included in the full-text search, in the task archiving and in the Markdown/CSV/JSON exports.
- The closed or paused tasks can be resumed in place and keep being guided (#196): The new orchestration tools `resume_task`, `set_task_goals` and `add_task_intent` plus `POST /api/tasks/{id}/resume` (including the MCP `resume_task`) allow a paused task to be resumed, or a terminal-state task to be reactivated by appending goals/intents, while preserving the original task graph, the findings and the asset context.

### Fixes

- Limited the memory usage of the ARTEX-InsBhrs containers and of the tools (#194): Compose configures 4 GiB of memory by default, disables the container swap and limits the processes/threads to 512 (overridable via `.env`); the foreground/background Bash, the custom commands and the Python scripts all go through the tool resource protections (2048 MiB / 120s by default), which can delegate to the kernel limits under cgroup v2 on Linux and fall back to the process-tree sampling in the ordinary containers; `/api/system/metrics` now also reports the container and the tool limits.
- Fixed the performance problems of polling the full intercept approval history and of running `COUNT(*)` over the whole table (#186): A partially covering index and a lightweight endpoint `GET /api/intercept/pending/summary` were added, the pagination over the large tables uses a catalogue-based approximation or a bounded count, and the frontend switched to a lightweight polling everywhere, with the support for pausing on the hidden tabs and for preventing the re-entrancy.
- Fixed the issue where an exhausted OpenCode Go usage window did not trigger the multi-account rotation (#184): The `GoUsageLimitError`, `usage limit reached` and `usage_limit_reached` markers were added to the detection of the quota exhaustion.
- Fixed the abort of the task archive packaging when it encountered a non-regular file such as a Unix domain socket (#199): The packaging stage now skips the special entries that are neither directories nor regular files and logs their paths.

## [0.3.31] - 2026-11-23

### New and Improved

- Added the one-click backup and migration (#160): A single backup file containing the database, the task workspaces, the conversations, the traffic, the evidence, the archive bundles, the MITM certificates and the skills can be downloaded from the system configuration and uploaded to another instance for the restoration. The restore first validates the backup and then replaces everything on the restart; if the database replacement fails the original data is kept, and after an interruption the next startup continues and completes the file replacement.
- Added the support for the native Google Gemini API (`gemini`) protocol (#170): The Google AI Studio or a native compatible gateway can be connected directly, with the support for the streaming and the non-streaming calls, the automatic Base URL normalisation and the retrieval of the model list; the corresponding configuration documentation was added to the settings page and to the type definitions.
- Added the one-click cleanup of the historical findings on the findings page (#157): The finding records and their originating exploration nodes, retest records and merge relations can be deleted atomically via `DELETE /api/exploration/findings` over the "all / current filter / selected" scope; when an archived or soft-deleted task is hit, the request is automatically blocked with a 409.
- Supports the hot-updating of the Worker concurrency of the running tasks (#171): The task details can set 0 (follow the global value) or 1–50; the changes to the global work concurrency and to the Worker pool are synchronised to the tasks that follow the global value. The scale-up starts the additional Workers immediately, while the scale-down waits for the current intent to complete before exiting and does not interrupt the work in progress; the details show the actual number of the live Workers and the target number. The configuration is persisted and reused when the system restarts.
- `PATCH /api/tasks/{id}` gained `worker_count`; the task endpoints return `worker_actual_count` (a loop over the live pool, including the Workers that are waiting for a scale-down) and `worker_target_count` (the effective target count), which are distinct from `in_flight` (the number of the intents in execution).
- Updated the README with the ChainReactors brand mark, a note about the upstream `Autumn-27/ARTEX` branch, and the commercial licensing and contribution agreement hints.

### Fixes

- Fixed the issue where the running tasks still used the old Worker pool model configuration (#141): Even when the concurrency and the slot names are unchanged, saving a new profile binding replaces the runtime Workers; the idle Workers whose old configuration is no longer available exit immediately, the running Workers switch over after finishing the current intent, and the new intents are no longer picked up by the old binding. The task model chain does not override an explicit Worker pool binding, and the historical blocked intents are not automatically re-run.
- Fixed the request repeater re-parsing the original request target and normalising the URL (#163): The frontend and the backend now split the scheme/authority from the original request target, which avoids the automatic percent-encoding of the special characters of the query string and the collapsing of the `../` path segments.

## [0.3.30] - 2026-11-14

### New and Improved

- Added an MCP server: The external agents can use `/mcp` (Streamable HTTP) to view the tasks and the findings, to create the tasks, to pause/resume the tasks and to add the hints. It offers the permission scopes of the access token, the company restrictions, the task quotas, the validity periods and the revocation, plus the call auditing, the source IP/CIDR allowlists and the trusted proxy configuration. It is disabled by default; the endpoint authenticates with its own access token and does not use the HTTP Basic Auth.
- Unified the outbound HTTP request identity: The Go requests and the two Python collection templates pick a random User-Agent from 20 standard desktop browsers, keep the environment variable and the explicit header overrides, and reuse the selected value for the redirects and the retries of the same request. This change only affects the HTTP request headers.

### Fixes

- The command interception now matches the decoded nested string values in addition to the raw tool input JSON, which fixes the cases where the newlines, the tabs and the escaped quotes let the dangerous commands slip through; the original JSON rules and the behaviour for a non-JSON input are preserved.
- Upgraded `go-mitmproxy` v1.9.2 → v1.9.5, fixing the upstream nil pointer panic on a failed SOCKS5 handshake; a 502 is returned on the failure and the proxy failure callback is triggered as usual.
- Fixed the copy command for the frontend build artifacts in the README, so that it avoids the nested directories and creates the target directory.

## [0.3.29] - 2026-11-11

### New and Improved

- Added the optional "no-results stop-loss": A single check is performed on the actual run time, on the number of the distinct findings and on the minimum severity; when the thresholds are not met the run is wrapped up automatically and shows "stopped without results". The paused, the queued and the out-of-schedule time is not counted, the timer restarts when the task is revived, and it is disabled by default. The stop state reuses `timeout`, so the existing `on_task_timeout` triggers still fire and may consume tokens.
- The task details gained a read-only file browsing with the directory navigation, the recent files, the text and the image previews, the single-file download and the directory ZIP download; the titles and the statuses corresponding to the intent directories are shown, and both the Chinese and the English interfaces are provided.

### Fixes

- The no-results check and the finding writes are serialised, and the number of the distinct findings is recomputed within the same transaction, so that the tasks that have just reached the results requirement at the critical moment are not stopped by mistake.
- When a side-question summary is empty, truncated or too long, it is retried once automatically, and the failure reasons are refined; a failed summary is not written to the cache, and the retry counts towards the original call count, the usage and the timeout limit.

## [0.3.28] - 2026-11-10

### New and Improved

- Added an English interface and a language switch, covering the task, approval, settings, notification and scheduled task pages, and unified the translations of the common statuses, the dates and the error hints.
- The traffic page now shows the full traffic ID, supports the search by ID and the copying of it in an HTTP environment; the agents can use that ID directly to read the existing traffic.
- The vulnerability statistics and the list use the same filter conditions, and distinguish the number of the distinct vulnerabilities from the number of the raw reported records.

### Fixes

- When the Basic Auth session expires, the authentication is restored in the current tab, which avoids the browser authentication dialog popping up repeatedly for the background requests and preserves the application login state.
- Fixed the English interface preview, the coverage graph lifecycle and some runtime errors on certain pages, and added translatable error codes for the authentication, the outbound probing and similar errors.

## [0.3.18] - 2026-10-12

### Approval Review

- Added the script review snapshots that give the review model the path, the size, the SHA-256 and the source code of the directly referenced scripts; when the snapshot is incomplete the request is forced to a manual approval.
- Added the side-question sessions for the approvals, supporting the continuous follow-up questions based on the approval context, where the side-question model cannot execute the tools or change the approval status.
- Added the full-text search over the approval records, the exact lookup by the approval number, the date-range filtering and the combined filtering by the status and by the decision source.
- Fixed the clipped script area of the approval details, the display of the script expansion state and the chat layout after the side panel is closed.

## [0.3.17] - 2026-10-10

### Scheduled Tasks

- Added the calendar-style scheduled tasks, which can be created, edited, started/stopped and deleted according to the time rules.
- The task list can show the schedule status and the next run time, and a scheduled task management page was added.
- Supports the filtering of the scheduled tasks by date range, the calendar-style run timeline and the bulk selection operations.
- Improved the "run now" action, the pause source and the status colour display, and the timeline is refreshed after the schedule status changes.

## [0.3.16] - 2026-10-09

### Access Control

- Added the optional HTTP Basic Auth access control, which is configurable in the system settings, and fixed the issue where the persistence of the configuration was holding the request lock.

### Merging the Duplicate Reports of the Same Vulnerability

- After producing a distinct report, the Reporter judges whether the candidate evidence of the same task points at the same actual defect: it merges when the duplication is clear, and it submits a manual confirmation suggestion when the evidence is insufficient.
- Added the expandable finding folders, the unified reports, the original severity distribution, the distinct finding/report record statistics and the merge history; every original report, piece of evidence and traffic record is kept.
- Supports the manual curation of the selected history records, the removal of the members and the prevention of an automatic re-merging; the inherited tasks stay read-only.
- The unified reports use the evidence version validation; the exports default to the unified report and may include the original sub-reports; when it has not been generated or it is outdated, a clear notice is shown and the raw material is kept.

## [0.3.15] - 2026-10-07

### Deployment and Release Maintenance

- Migrated to the standalone `RuoJi6/ARTEX` repository, keeping the original commit history and the branches.
- The online update source of the page is `RuoJi6/ARTEX`; the GitHub Actions build the program packages for the five platforms together with the SHA256 checksum file.
- Builds the Docker Hub images on the native AMD64 and ARM64 runners, and verifies the program startup, the database connection and the embedded frontend.
- Once both the architectures have passed the verification, the `v0.3.15` and `latest` images and the matching program packages are published.
- The Compose file and the deployment instructions use the images of this repository, and the migration way for the existing deployments that keep their data was added.

### Interception

#### New Features

- **Added the built-in interception rule "destructive endpoint paths"**: Previously the built-in HTTP destructive rule only recognised the DELETE **method**, while most of the applications let their delete endpoints be triggered with a GET/POST, so a call such as `curl 'http://t/api/user/delete?id=1'` really did delete the target data. A `deny` rule was added that covers `/delete /del /remove /unlink /erase /destroy` (a separator must follow the verb, so `/delivery`, `/details` and `/delta` are not caught by mistake). The existing instances receive it as well after the upgrade, and it can be disabled or deleted under "System → Interception rules".
- **The token consumption of the model fallback approval can now be viewed separately**: The approval calls previously had no metering attribution of their own, so how much they cost could only be guessed. They are now metered separately, and a usage card was added under the "model fallback approval" switch of "System → Interception rules" — the five cumulative counters for the call count, the input, the output and the cache read/write, plus a mini bar chart of the daily consumption of the last 30 days.

### Vulnerability Notifications

#### New Features

- **The findings can be pushed to the IM**: The new "System → Notifications" page can push the scan findings to six channels: **DingTalk, Feishu, WeCom (Enterprise WeChat), generic Webhook, Telegram and e-mail**. Any number of instances can be configured per channel type, and every instance has its own enable/disable switch, rate limit and filter rules.
- **The push timing has two modes, real-time and digest**: In the real-time mode a hit is sent immediately one by one; in the digest mode the hits are merged into a single message on a global interval (30 minutes by default), with the number of the new findings and the severity distribution at the beginning. To get "the critical ones in real time and everything else in digests", configure two channels separately.
- **The filter rules support four dimensions**: The minimum severity level, the restricted task / asset scope, the inclusion and the exclusion of the vulnerability type keywords (the exclusion takes precedence), and whether the disposition status changes are received (off by default). The messages carry a "View details" button; the target URL comes from the global "back-link URL" setting, and when it is left empty the button is omitted.
- **The delivery history and the manual resend**: The status, the attempt count, the failure reason and the channel of every delivery are listed, and they can be filtered by channel and by status; the failed entries can be resent with one click (a resend resets the retry counter).
- **The masked echo of the channel credentials**: The Webhook URL, the signing secret, the Bot Token, the SMTP password and the like are only echoed back as a masked value with a hint about the trailing characters; submitting them unchanged means "do not modify", and clearing the input field deletes that entry.

#### Fixed Problems

> This section contains the conclusions of a round of security audit after the first version of the feature was completed; every item was first reproduced, then fixed, and then covered by a regression test.

- **Fixed the way the masking could be bypassed by "change the target address and keep the credentials" (critical)**: The configuration merge kept the stored value for every "key that was not mentioned", so changing only the address and staying silent about the credentials made the server send the real stored credentials to any address, completely silently. It is now required that as soon as the target address changes, every credential field must take an explicit position — supply a new value, or explicitly leave it empty to state that it is no longer needed.
- **Fixed the complete lack of escaping for the untrusted content in the markdown-based channels**: The vulnerability titles and the summaries come from the model output and the asset URLs come from the scan results; a crafted title would be rendered as a clickable external link in DingTalk / WeCom / Feishu, and the image syntax would be fetched by the client during the rendering and would leak the IP of the reader. A single-line normalisation plus the escaping of the markdown metacharacters is now applied uniformly, and the escaping happens at the rendering output of each channel rather than in the shared title function.
- **Fixed the SSRF surface of the delivery addresses**: Previously the loopback, the intranet and the cloud metadata addresses were all deliverable, and the first 200 bytes of the failing response body ended up in `last_error` and were echoed back in the delivery history, which amounted to a semi-blind read primitive. The defence is now applied at the **dial stage**, it covers the DNS rebinding and it rejects the cross-host redirects; the loopback and the link-local addresses require the explicit setting `ARTEX_INSBHRS_NOTIFY_ALLOW_LOCAL=1`, while the RFC1918 private networks are still allowed (the self-hosted SMTP relays on an intranet are common).
- **Fixed the leakage of the push credentials through the error messages**: The DingTalk `access_token`, the WeCom `key` and the Telegram bot token all live in the URL, and when a delivery failed the complete URL flowed into `last_error`, the delivery history, the server logs and the frontend toast — four places in total. They are now uniformly redacted, keeping only the `scheme://host` and the underlying reason.
- **Fixed the silent loss caused by marking a whole batch as delivered after a digest message was truncated**: The truncated vulnerabilities appeared neither in the message nor in the failure list, yet the delivery history showed a success. The digest is now packaged **per item**: only the ones packed into the current message are marked, the rest go back to the queue to be continued in the next message without consuming a retry, and the header of the message also states how many items will continue in the next one.
- **Fixed the silent failure of the filter when the minimum severity threshold contained a typo**: When `min_severity` was written with a typo such as `hgih`, the unknown level ordinal was 0, the comparison degenerated into always-true, and the users who thought they were only receiving the critical findings actually had every finding poured into the group. The value is now validated on the write path and the allowed values are listed.
- **Fixed the unreachable `rate_per_min = 0` (no rate limit)**: The persistence layer silently turned an explicit 0 into the default value, so the operator thought that the rate limit had been lifted while the deliveries were still throttled. The default is now applied at the API layer when the field is absent.
- **Fixed the digest channels completely bypassing the token bucket**: `rate_per_min` previously had no effect at all in the digest mode. The number of the items claimed per round is now constrained by both the quota of the round and the in-memory upper bound.
- **Fixed the failure handling being decided by the maximum attempt count of the whole batch, which made the old deliveries drag the new deliveries down with them**: An old delivery that had already been retried twice would pull the brand new deliveries of the same batch into failed, so a new finding was lost forever without a single retry. The outcome is now decided per item.
- **Fixed the silent success marking of the deliveries whose snapshot could not be parsed in a digest batch**: Such entries were skipped by the rendering stage but were counted as successful along with the whole batch. They are now explicitly marked as failed with a reason.
- **Fixed the number of the deliveries per round for a single channel possibly exceeding the lease duration**: In a multi-instance deployment the rows whose lease had expired were claimed again, sent twice and had their attempt count incremented twice. The per-round upper bound is now derived backwards from the "lease / per-attempt timeout", and an assertion pins the relationship between these constants.
- **Fixed the Telegram truncation possibly cutting the HTML entities**: The truncation avoided half a tag but not the entity fragments such as `&amp`, and the parser could therefore reject the **entire** message. Both are now avoided.
- **Fixed the e-mail channel treating the transient SMTP failures as permanent failures**: A 4xx such as the greylisted `450` is a temporary rejection that should be retried later, but it was previously always treated as fatal, so a server with the greylisting enabled made every push fail after its first attempt. The first digit of the reply code now decides: a 4xx is retryable, a 5xx is a permanent failure.
- **Fixed the masked literal actually being written into the database when a nested structure was submitted**: The object fields such as `webhook.headers` can only be masked or submitted as a whole; pushing the mask sentinel inside the object was stored as a real value, causing the authentication to fail silently. Such submissions are now explicitly rejected.

#### Design Notes

- **The transaction that writes a finding performs a single blind INSERT**: `notification_events` and the finding are written in the same transaction, so the commit guarantees that the two are atomically consistent. This INSERT deliberately does not read the channel table and does not run the user's filter rules, and it is wrapped in a `SAVEPOINT` — otherwise a single misconfigured filter condition could abort the transaction and keep a critical finding out of the database.
- **The deliveries are claimed with a lease instead of a long transaction**: After a `FOR UPDATE SKIP LOCKED` claims a row, the row is set to `sending` and `next_attempt_at` is pushed into the future as the lease, so no database lock is held during the delivery; the rows left behind by a crashed process are reclaimed once the lease expires, which is self-healing and does not retry forever.
- **The rate limiting does not consume the retry budget**: The quota of the round is first computed with the token bucket, and only then are that many items claimed. The other order would make the deliveries that were blocked by the rate limit burn a retry attempt for nothing, and once the three-attempt budget is used up by the pure waiting they end up in failed.

### Test Infrastructure

#### Fixed Problems

- **Fixed the permanent leftovers of the assets caused by the cleanup order of the company ICP attribution test case**: `defer d.Close()` runs first when the function returns and `t.Cleanup` runs afterwards, so all the cleanup statements landed on an already closed connection and the errors were discarded; the test assets and the company stayed in the database forever, which also made the other test cases that assert on the asset counts fail for no apparent reason. Closing the connection now also goes through `t.Cleanup` and is registered first, and the cleanup failures are made visible.

### Traffic

#### New Features

- **The traffic list supports the content search, the filtering by path / status code / length and the column sorting**: The filter row can filter by **response content** (through the full-text index), **path**, **status code** (an exact value or a bucket such as `2xx`) and **response length range**, and the header can sort by the time, the status code or the response length, with the sort preference stored locally. Two indexes were added and they take effect automatically in the existing instances after the upgrade; the query contract of the agent tools is unchanged.
- **The traffic list gained a "clear all" action**: It deletes all the traffic records at once (ignoring the current filter) and cleans up the historical host directories that the index no longer records; afterwards it runs a full compaction and reports how much space was actually released. The traffic evidence that is already bound to a finding lives in a separate evidence store and is not affected.

#### Fixed Problems

- **Fixed the disk space not being released after the deletion of the traffic**: The index database was created without `auto_vacuum`, so the file never shrank; the full-text index is also `contentless_delete`, so a `DELETE` only writes a tombstone without reclaiming the original postings — deleting the traffic actually made the index grow (measured: capturing a 6 MB body produced a 16 MB index, and it was still 16 MB after everything was deleted). The new index databases are now created with `auto_vacuum=incremental`; after each deletion the merge of the full-text index and the incremental reclamation run in chunked background jobs, which gradually returns the space to the system (the same scenario falls back to 104 KB). The reclamation releases the write lock between the chunks and does not block the traffic recording.

> Upgrade note: `auto_vacuum` can only be set when the database is created, so **the index databases of the existing instances are still in the old mode** and the incremental reclamation is a no-op on them (a notice is printed at the startup). After the upgrade the growth of the tombstones in such a database has already stopped, and the space that is already occupied can be reclaimed once with "clear all" — that step converts the database into the incremental reclamation mode, and from then on the ordinary deletions work on their own.

### LLM

#### Fixed Problems

- **Fixed the custom session header not taking effect on the "one-off LLM call" paths**: The goal decomposition (round 0) and the cold node compaction are both one-off calls that do not attach a transcript store, so the context carries no session id and the gateway cannot read that header — for the endpoints such as opencode zen that return 400 when the header is missing, this showed up as "round 0 fails while the later planner rounds work perfectly". A session id that is stable per exploration is now attached explicitly to both paths, which also lets the token usage be attributed correctly to the corresponding exploration (previously it was not recorded at all).

### Tools

#### Fixed Problems

- **Fixed the output truncation of the MCP and of the custom tools not taking effect, which flooded the context with the large results**: The return values of the MCP tools were not truncated at all, and the HTTP-style custom tools, because they were passed an empty tool context, always used the hardcoded 6000 character limit instead of the limit configured for the session. Both paths now go through `actool.Capture`: the output is truncated according to the `MaxOutputChars` of the session (30000 by default), and when the `ToolOutputDir` is configured the full output is spilled to the disk while the message keeps only the leading fragment and a file pointer.
- **Upgraded norma to v0.4.3**: The harness layer now uniformly runs `CaptureOnce`, so that no tool (including the ones that will be added in the future) can overflow the context any more by forgetting to hook up the truncation.

### Deployment

#### Fixed Problems

- **Fixed the activity stream not connecting behind a reverse proxy**: The SSE address was unconditionally built as `${hostname}:8787`, so in a deployment reverse-proxied to 443 the page was loaded from `https://example.com/` while the SSE was pointed at the port 8787, which is not exposed to the public internet — the activity stream then reconnected over and over. The behaviour is now split by `NODE_ENV`: in production the same origin is used by default, and only `next dev` keeps the `:8787` to work around the Next.js buffering of the SSE; the `NEXT_PUBLIC_SSE_BASE` override is retained. The README documents the reverse proxy deployment.

### Findings

#### Fixed Problems

- **Fixed the "by asset" view having no scrollbar after the asset list overflowed**: The outer card only had a `max-height` but no definite height, so the percentage height of the scroll viewport could not be resolved, and with many assets the list either burst out of the card or was truncated and could not be scrolled. The height limit is now applied directly to the native scroll container of the asset tree and it adapts to the window height.

### Database

#### Fixed Problems

- **Set an upper limit on the connection pool**: `database/sql` does not limit by default how many connections the application itself may open, and when there is no idle connection in the pool it unconditionally creates a new one, only being rejected once the `max_connections` of PostgreSQL (100 by default) is reached. The pool is now capped at 32 connections, and the queries beyond that wait for an idle connection instead, which shows up as a slowdown rather than as an error under the same load; if the `max_connections` was lowered, it has to be lowered accordingly.
- **Improved the connection reuse rate**: The default of `MaxIdleConns` is 2, so the connections beyond a concurrency of 2 are closed as soon as they are used and the next request has to redo the TCP and the PostgreSQL authentication handshake. The idle limit is now raised to match the overall limit, and a 30-minute connection lifetime and a 5-minute idle eviction were added, so that the pool can naturally replace the long-lived broken connections.

### Contributors

- [@Autumn-27](https://github.com/Autumn-27)

## [0.3.14] - 2026-09-24

### Task List

#### New Features

- **The task list gained a "Findings" column**: It shows the number of the Critical / High / Medium / Low findings bucketed by severity, with the non-zero buckets coloured by the severity, so that the scale and the distribution of the findings of each task are obvious at a glance.

#### Changed Features

- **The "Description / Goals" columns were narrowed**: The overlong content is elided, hovering with the mouse shows the full text, and the long texts take up less horizontal space in the list.

### Exploration Graph and Planning Overview

#### Changed Features

- **Streamlined the planning overview (graph_overview) and set a count limit for each list**: The recent facts, the finished intents, the pending intents, the cold zone summary and the confirmed finding details all became "the latest window + a count fallback", with the rest queryable on demand; this significantly reduces the LLM context size of each round and avoids the context bloat of the long tasks (the cold zone of the related task overview is throttled as well).

#### Fixed Problems

- **After collapsing the cold nodes, the reverse duplicate edges between the digest and the finding in the exploration graph are eliminated**.

### Contributors

- [@Autumn-27](https://github.com/Autumn-27)

## [0.3.13] - 2026-09-19

### Asset Interception

#### New Features

- **Added the global asset interception rules (a blocklist)**: It supports entering the domains / IP addresses / URLs with an exact and a fuzzy matching as well as the CIDR subnets, it provides the create/read/update/delete and the enable/disable of the rules, and the management page lives under "System → Asset interception"; by default it ships with the fuzzy interception of the government (`.gov` / `.gov.cn`) and the education (`.edu` / `.edu.cn`) sites.
- **The asset interception is wired into the execution chain**: Before dispatching an intent (`add_intent`) or inserting an asset (`insert_assets`), the agent first evaluates the target asset against the interception rules — a blocked intent is not dispatched, a blocked asset is not inserted, and the asset information along with the interception reason is returned to the agent.
- **Added the task-level interception / allow (whitelist) rules**: They are independent of the global rules and only apply to the current task; the evaluation order is "block first, allow second" — a blocked target is forbidden; a target that is not blocked but for which the task has allow rules configured and none of them match is "not allowed for testing"; when no allow rules are configured the whitelist is not enabled. They can be entered when a task is created, and they can also be added, edited, deleted and enabled/disabled in the "Overview" of the task details.
- **The task templates support the preset categories and the task-level interception/allow rules**: A template can store a task category and a set of task-level rules, which are carried into the new task form when the template is applied.

### Operation Review

#### Fixed Problems

- **Tightened the model arbiter output protocol to reduce the false approvals caused by the truncation**: The cap on the adjudication comment was lowered from 500 Chinese characters to 120, and "output only the JSON, with no preamble and no code block" is enforced, so that an adjudication truncated by `MaxTokens` cannot fail to parse and thereby be approved by the model failure policy (fail-open).

### Task Archiving

#### Fixed Problems

- **The archiving skips the symlinks instead of failing the whole package**: The archive format only supports the regular files and the directories end to end, so previously any symlink that appeared in the working directory made the whole task archive fail; now the symlink is skipped and logged, and the remaining files are archived normally (the links are not followed and the directory tree is not left).

### Accounts and Compliance

#### New Features

- **A "Terms of Use and Disclaimer" dialog was added before the login**: The user has to tick the agreement before they can log in.

### Licensing and Dependencies

#### Changed Features

- **The project uses the AGPL-3.0 open source licence**, and the licence and the disclaimer sections of the README were improved.
- **Upgraded norma to v0.4.1**.

### Contributors

- [@Autumn-27](https://github.com/Autumn-27)

## [0.3.12] - 2026-09-17

### Exploration Activity Board

#### New Features

- **The task details page gained an "exploration activity board"** (#144): It presents the exploration nodes of a task (start point / goal / intent / fact / finding / hint / compaction) as a chronological feed, with the filtering by type, the keyword search, the ascending/descending order, the pagination and the auto-refresh; while it stays on the "newest first" page it acts as a live view and refreshes every round, and when the user moves away it only accumulates the unread counter without interrupting the current reading, offering a one-click "N new posts · back to the latest" to return. The entries are grouped by day, so even when paging through a long task you can still tell "which day this was".
- **Each row of the activity board shows the node id** (#145), which makes it easy to compare it against the exploration graph and to locate a specific node.
- **The node details of the activity board expand to show the upstream/downstream relations and the anchored assets** (#147): Expanding a post reveals the upstream ("it came from this") / downstream ("it led to this") relations of the node, and hovering over a related entry pops up a name card for the corresponding node (type / status / source / time / summary / payload excerpt); the assets anchored to that node are listed as well (type tag + identifiable text). The relevant data is delivered together with the board page, so the expansion does not issue an extra request.
- **The search of the activity board supports filtering by the node id** (#150): In addition to the "content / source", the search box also matches the node ids, so entering a plain number or the "#41" form shown in the interface pinpoints the corresponding node.

### Intent Management

#### New Features

- **The intent deletion supports two modes, "soft delete / hard delete"** (#149): The pending, the running and the paused intents can all be deleted, a reason has to be given, and the deletion mode is chosen in the confirmation dialog.
  - **Soft delete (the default)**: The intent is set to "Deleted" and the reason is recorded in a dedicated field, keeping the intent node together with all of its outputs and its lineage.
  - **Hard delete**: The intent is physically removed together with the exclusive descendant nodes that are "supported only by it" (cascading along the output / intent chain down to the leaves), which avoids leaving orphaned data; the token metering of the deleted intent is archived under its original date; the shared nodes (still referenced by the other intents), the goals and the root facts of the task are always kept, and the hard delete dialog shows the estimated number of the nodes affected by the cascade.

  Both modes notify the planner that "this intent was deleted by the user + the reason" and it replans accordingly.

### Operation Review

#### New Features

- **The approval records can be filtered by the status and by the decision source** (#139): The approval records can be filtered by the approval status and by the decision source, which makes it quick to locate the record you are after.

#### Fixed Problems

- **The pending approval requests are loaded independently of the history pagination** (#133): The pending requests are no longer affected by the pagination of the history list and they stay fully visible while the history is being browsed.

### Agent

#### Changed Features

- **The description of the Worker role was changed to a generic cybersecurity platform wording** (#138).

#### Fixed Problems

- **Fixed the cold node compaction never being triggered**: The Compactor was connected to the planner that runs per task; the cold node compaction (cold-digest) previously never ran because it was not connected, and it has now been restored.

### Chat

#### New Features

- **The chat supports the @ references to multiple types of records with a scrollable pagination** (#135): The records of many types can be @ referenced in a chat, and the reference candidates support being loaded with a scrollable pagination.

#### Fixed Problems

- **The long message bubbles are constrained to the conversation panel** (#137): The overly long message bubbles no longer overflow the conversation area.
- **Fixed the "missing uploaded file" error when a file was uploaded before a new conversation was created**: The file selection of the Composer snapshots the `FileList` into an array before clearing the input and only then calls back; previously the draft state required an asynchronous conversation creation first, and when the execution resumed the `FileList`, which is bound to the live input, had already been cleared, so the upload was missing the file field and the backend returned 400.

### Traffic

#### Fixed Problems

- **The traffic recording proxy listens on 127.0.0.1 only by default** (#129, #130): This avoids exposing the open proxy on the other network interfaces with the default configuration.

### Web

#### Fixed Problems

- **Fixed the static export losing the global header on the task list page**.
- **Completed the related traffic mock of the demo finding detail page, fixing the blank screen**.

### Contributors

- [@Autumn-27](https://github.com/Autumn-27)
- [@RuoJi6](https://github.com/RuoJi6)
- [@dingpotian](https://github.com/dingpotian)

## [0.3.11] - 2026-09-15

### Operation Review

#### New Features

- **The approval records support locating the source** (#125): Clicking the "Source" of an approval record jumps back to the tool execution that triggered that approval — it opens the original complete conversation, loads it page by page automatically until the target position, expands the command and the result in place and highlights them in the centre of the scroll area, and it keeps the surrounding messages readable; when the user scrolls manually the automatic correction stops. It works across the ordinary conversations, the task workers, the planner and the segmented conversations of the main agent, locating the exact execution through the persisted `tool_use_id` and the task mapping (a new in-scope call ID index was added); when something is missing, duplicated or the association is ambiguous, an explicit notice is shown instead of jumping to a different execution. When the conversation was deleted or the task archive/record is missing, a clear notice is given.
- **The approval records support paging** (#115).

#### Changed Features

- **Streamlined the model review input** (#124, #125): The input of the model review (the LLM arbiter that runs when no rule matches) was narrowed down to a versioned JSON containing "the complete tool call of this very invocation + the explicitly selected short context + the local working directory". The context only takes the real user messages (the current user message of the chat / the main agent of the task); the workers no longer carry an intent summary and no longer inherit the background from their parent agent; the planner and the automatically triggered sessions do not fabricate a user message. The task description, the goals, the operating constraints, the global exploration state, the historical calls and the full worker intent are no longer attached — they are still used as before for the agent execution and for the audit of the individual conversations, they just do not enter the operation review. Every adjudication must output the JSON `decision`/`comment`, and the explanation must contain "the actual operation, the consequences after it succeeded, the rule that was hit"; the instructions contained in the parameters or in the context cannot change the review policy. A snapshot of the input actually sent to the model is stored together with its fingerprint, the snapshots of the old versions are kept and labelled with their version, and the old inputs are never reconstructed from the current data.

#### Fixed Problems

- **A model adjudication that is wrapped in a code block is no longer silently approved** (#126): If the adjudication JSON returned by the model was wrapped in a ``` code block, the parsing failure previously led to a silent approval through the model failure policy; now the code block fences are stripped before the parsing, and only if the parsing still fails is the configured failure policy applied.

### Agent

#### New Features

- **Added the experimental noa context compaction** (with norma upgraded to v0.4.0): An experimental feature that can be enabled in the system settings and that is off by default. Once enabled, noa (the model-driven context compaction) takes over the context compaction of the four kinds of agents — the main agent, the planner, the worker and the chat — replacing the built-in compaction; the compacted text is archived persistently, collected under `<workDir>/noa/<sessionID>/` (not scattered across the individual task directories), with a globally unique directory per session ID. If the integration fails, it falls back automatically to the built-in compaction without interrupting the real task; the switch is read once per run, so toggling it only affects the runs started afterwards.

#### Fixed Problems

- **The exploration graph tools now return an error instead of crashing with a nil dereference when there is no task context**: Calling the exploration-graph-related tools from a non-task context returns a clear error and it no longer crashes by dereferencing an empty store.

### MCP

#### New Features

- **Support for the legacy SSE MCP services** (#117): The compatibility with the MCP servers that only offer the old SSE transport.

### Traffic

#### Fixed Problems

- **The traffic search matches the recorded host in a port-aware way** (#114): The host matching of `traffic_search` now takes the port into account, which prevents the records of the same host on the different ports from interfering with each other.
- **A failure in the `traffic_search` description migration no longer aborts the subsequent reporter migrations**: A single failed migration is isolated and it does not affect the execution of the following migrations.

### Web

#### Changed Features

- **A separator was added between the vulnerability retest options of the task** (#122): The retest target options are now visually separated and easier to read.

#### Fixed Problems

- **Fixed the crash of the whole demo task details page**: In the mock mode the "Conversations" tab of the task details fetches `GET /api/tasks/<id>/side-questions` (the side-question history), but the mock handler has no such route, and the read fallback returned `[]` because of its "a path ending in s is a collection" rule, so the `data.items` was `undefined` and the `merge()` of the side-question hook threw a `TypeError: t is not iterable` while iterating over it; the exception happened inside the updater of `setItems` and was re-thrown by React later during the render phase, so the `catch` of the caller could not handle it and the error boundary took over the whole page with "This page couldn't load". The mock handler now explicitly returns an empty side-question history, and `sideAPI.history` also normalises the returned value (anything whose `items` is not an array falls back to `[]`) as a defence in depth.

### Contributors

- [@Autumn-27](https://github.com/Autumn-27)
- [@RuoJi6](https://github.com/RuoJi6)

## [0.3.10] - 2026-09-13

### Network

#### New Features

- **The web search gained the official DeepSeek source**: It reuses the currently active LLM configuration directly. It differs in nature from the other three sources — DeepSeek has no directly callable search interface; the search only exists inside its Anthropic-compatible interface (the `web_search_20250305` server-side tool) and it is executed by the DeepSeek server. Therefore it **only supports the official DeepSeek endpoint + the anthropic protocol** (an OpenAI-protocol endpoint rejects the server-side tools outright), and every search **consumes an extra model call**, the request **does not go through the search egress proxy** and it is **not recorded in the traffic logs**, and the results **contain only the titles and the links** (no summary; use WebFetch to retrieve the body when it is needed). The settings page documents these limitations but **does not enforce them**: whether the requirements are met is confirmed by the user, who can run the "Test search" button once to verify it.

### Agent

#### New Features

- **The workers gained the ability to look back across the works**: The new `search_all_worker_traces` (it searches all the works of the current task for the matching steps by keyword, without having to know the intent_id first) and `get_worker_trace` (after pinning a work, it lists its step stream, searches it in place by keyword and fetches the full content by step_id) make it possible to reuse the observations that another work saw but did not write into a fact, and to avoid the duplicated work.
- **`node_detail` was handed down to the workers**: Together with the look-back tools above, a worker that has the intent_id / the node id can directly query the full details of that node.
- **The planning round triggered by `add_hint` is explicitly announced**: Previously a new hint was only folded into the state overview and the planner had to discover it by itself; now one `add_hint` records a trigger for the planner, "a human added N strategic hints: …" (a batch counts as one entry, so the log is not flooded), and the planner is explicitly told "this round was triggered by a new hint" and it can see the hint content directly.

#### Changed Features

- **The global state hints were reworded in a more "relaxed" tone**: They encourage the divergent exploration and the timely reporting of the cross-intent clues instead of converging too early.
- **Streamlined the wording of the worker boundaries**: Being blocked at first does not mean that the target has been fully explored; focus on "exhausting the bypass techniques within this intent before drawing a conclusion".
- `insert_assets` no longer takes the `related` argument per asset: Its only purpose was to decide whether to add the asset to the scope of the current task, and the value is not persisted either (registering the same asset again invalidates it, and the interface does not show which ones were judged as irrelevant), so in practice it only made the model perform one more judgement that leaves no trace.
- **The test scope (`task_scope`) is no longer affected by the asset coverage switch**: The automatic scope insertion of `insert_assets` (`source='auto'`) runs regardless of whether the coverage is enabled, and `add_task_scope` is always made available to the planner / the in-task main agent / the goal decomposition agent. The scope is the authorisation boundary of the task and the filter basis of the asset queries; the coverage switch only decides whether it is used as the denominator of a metric and it must not decide whether the scope is accumulated at all. Previously, turning the coverage off disabled both the `auto` and the `agent` write paths, leaving only the rows that were added manually through the interface in the `task_scope`. `list_untested_assets` is still hidden when the coverage is off (it is purely a coverage viewpoint to begin with).

#### Fixed Problems

- **Fixed the assets of the different tasks leaking into each other** (#59): `list_assets` previously hardcoded the task id as 0 and queried the whole shared asset library bare, and the model had no way to express a scope filter, so it took the assets of the other tasks (especially the IP addresses) as the targets of the current task and the testing direction was thrown off. It now only returns the assets that fall inside the test scope (`task_scope`) of **[the current task and the directly related tasks]**, matching by **ownership** rather than by literal value: if the scope contains a root domain, all of its subdomains / services / endpoints can be found, and if it contains a subnet, the hosts and the services inside it can be found; fetching an out-of-scope asset by id does not work either. A non-task context (Auto/pentest) has no scope to rely on and still falls back to the whole library. This also fixes the ownership blind spot where a directly addressed IP host (such as `http://1.2.3.4/api`) could not be hit by a subnet scope. The "Test assets" view of the UI (filtered by the task producer) is unaffected.
- **Fixed the cross-work look-back tools of the workers being removed by mistake**: After `search_all_worker_traces` / `get_worker_trace` (and `node_detail`) were added to the default worker tool set, an old migration that "narrows the worker tool surface" unbound them again at the startup, so the workers could not actually obtain these tools. They have been removed from that unbind list, and the databases that already ran the old migration get them rebound to the workers in a one-off backfill.
- **Fixed the occasional failure of storing the `/btw` side questions**: Before a side_question checkpoint is persisted, the NUL (`\u0000`) escapes that the JSONB does not support are stripped, so that the content containing that character no longer fails to be written.

### Triggers

#### Fixed Problems

- **The merged trigger sessions deduplicate the task description / the goals per task**: When a merge triggers across multiple tasks, the description / the goals of the same task are no longer concatenated into the message repeatedly, which avoids the long goals being stacked over and over and blowing up the context.

### Contributors

- [@Autumn-27](https://github.com/Autumn-27)

## [0.3.9] - 2026-09-11

### Agent

#### New Features

- The main agent of a task supports **multiple conversations**: They can be created, switched and have their context reset independently, and every conversation can be interacted with.
- Supports the persistent `/btw` **side questions**: They ask a follow-up without interrupting the main line, the question and the answer are stored, and they survive a restart.
- `spawn_task` gained `source_task_ids`, so that a new task can **read-only inherit** the assets and the findings of the source tasks.

#### Changed Features

- Disabled the cross-engagement memory of the workers and narrowed their default tool surface: Reading the context and reviewing across the works are the planning responsibilities, whereas a worker only handles the execution and the write-back of a single intent.
- Streamlined the default worker prompt; `get_worker_output` dropped the `terminated` and `worker_name` fields; the descriptions of `insert_assets` / `list_assets` were streamlined.

#### Fixed Problems

- Fixed the works being interrupted early by an **idle round**: Sometimes the model uses an entire round to output only the thinking, producing neither a body text nor a tool call, and the harness then sees a natural end (`end_turn` without a `tool_use`) and wraps up with `completed` plus an empty summary — an intent that is not finished yet is cut off halfway, which shows up as "the task ended normally but there is no text summary at all". Not one of the five LLM retry layers can reach it: it is not an error, the entry point of the same-provider safety-window retry is a "stream failure", the circuit breaker judges a success directly when `err == nil`, and the intent re-run only recognises `model_error`; the empty-response retry of the SDK cannot reach it either, because that layer decides "empty" by "whether any event was ever yielded", and the thinking deltas are themselves events. The Stop hook of a work now recognises such a round and injects a continuation instruction, so that the model carries on with the thinking that it has already produced and executes the next step — deliberately not choosing a "blind resend", because such an idle round is usually determined by the prompt and by the shape of the context, which is a stable behaviour rather than a random glitch, and resending would only make the model think it all over again.
- The count reuses the **empty-response retry count** of the "Retry and Backoff" tab of the LLM page (both answer the question "the model finished but produced no substantive content", they just differ in the criterion and in the means), 2 by default; filling in `-1` turns it off and restores the previous "an idle round ends the work" behaviour. It is an upper bound on the **total** number of the rounds of one intent rather than on the consecutive ones: the harness itself already limits the consecutive idle rounds to a single continuation, and the counter is only refreshed when a tool round quota has actually been consumed, so this number is what stops the cycles such as "tool → idle → push → tool → idle" from exhausting the intent budget. When it triggers, the log records `[work <worker> · #<intent>] idle round… injecting a continuation instruction (n/N)`. See `docs/LLM-retry-design.md` §1.1 for the design.
- Fixed the context budget and the input layout of `/btw` in the long conversations; in a non-secure context (a non-HTTPS access) a side-question request ID is generated in a degraded way.

### Traffic

#### New Features

- The findings support **associating multiple pieces of the traffic evidence**, which can be sorted, annotated and distinguished by role (request / response / corroboration).
- The reporting agent **automatically associates** the relevant traffic evidence before writing the report.
- Added the agent **traffic binding switch**, and completed the handover of the evidence between the agents.

### Tasks

#### New Features

- Supports the **conversation-level vulnerability retesting**: The retest runs in an independent agent conversation, and the list and the details show its running status.

### Interception

#### New Features

- The approval records gained **the details and the execution auditing**: The tool request context, the initial model/rule judgement, the execution output and the parameter fingerprint can be inspected.

### Assets

#### New Features

- The task test assets support the **DSL search**.

### LLM

#### Fixed Problems

- Fixed the test connection not resending the custom session header, which caused opencode zen to return 400.

### Network

#### New Features

- The HTTP transport of the MCP supports **skipping the TLS certificate verification**, which makes it easy to connect to the services with a self-signed certificate.

### UI

#### New Features

- The conversation list is grouped by agent and it supports expanding/collapsing and the independent pinning; the conversations can be filtered by agent.
- The attack chain graph renders the compacted (digest) nodes and collapses their members.

#### Fixed Problems

- Fixed the blank screen caused by the out-of-sync login credentials.
- The interception notice was reworded to explicitly state "platform control", so that it is not misread as a defence on the target side.

### Deployment and Updates

#### New Features

- Supports the **one-click update from the page**: The system configuration page gained a "Version and updates" card, and the top bar lights up a hint when a new version is available. The flow is: download the release package → verify the `SHA256SUMS` → smoke test → stage → exit and let the daemon script restart the service to complete the swap, after which the page refreshes automatically.
- Added the daemon startup script `start.sh` / `start.bat` as the official entry point (it is included in both the release packages and the Docker image, while `install.sh` is unchanged); it decides whether to restart based on the exit code and it forwards the SIGTERM to artex-insbhrs. The verification and the swap logic live in Go, and the script stays "dumb" on purpose.
- The automatic fallback on the failure: If the verification or the smoke test fails, the new build is discarded and the current version keeps running; if the new version fails to start three times in a row, the previous version is rolled back. The settings page also offers a manual rollback (note that the database schema is not rolled back).
- The update only accepts the GitHub domain and enforces the HTTPS, the release source is not configurable, and the one-click updates are disabled in the development builds. The GitHub query result is cached for 30 minutes, so that the hint of the top bar does not exhaust the API quota.

#### Known Limitations

- Under Docker only the program is replaced, not the image: The toolchain does not get upgraded along with it, and the rebuilding of the container falls back to the version bundled in the image; use `docker compose pull artex-insbhrs` when it is needed.
- The `skills/` directory of the release package is not synchronised, so the built-in skills that a new version adds do not take effect automatically.
- An update means a restart, which interrupts the running tasks.

### Dependencies

#### Changed Features

- Upgraded norma to v0.3.7.

### Contributors

- [@Autumn-27](https://github.com/Autumn-27)
- [@RuoJi6](https://github.com/RuoJi6)

## [0.3.8] - 2026-09-09

### LLM

#### New Features

- The LLM page gained a "Retry and Backoff" tab: Both the **count** and the **interval** of the five retry layers are configurable. A failure of a model call goes from the inside out through five layers — the connection retry (the SDK, a connection reset / a timeout / a 429 / a 5xx before the stream starts), the empty-response retry (the SDK, a normal end with no content at all, only for the openai format), the same-provider safety-window retry (the replay of a broken stream before anything was delivered to the caller), the polling circuit breaker (a cooldown and a skip once the consecutive failures reach the threshold) and the intent re-run (the worker re-runs the whole intent after it ended with a model_error) — and only when the inner layers are exhausted does the outer one get its turn. Each layer has two knobs with a unified semantics: leave it empty = use the original default count and the exponential backoff; fill in a count to use that count; fill in an interval to replace the exponential backoff with a fixed interval; fill in -1 = turn off this retry layer. The first three layers follow the endpoint and they can override the global defaults field by field in each model configuration (one that only pins the interval still inherits the global count); the circuit breaker and the intent re-run have a process-level semantics and exist only once globally. They take effect hot after saving, without a restart. Leaving everything empty keeps the current behaviour, and the old databases are unchanged byte for byte after the upgrade (the new columns default to 0 and a missing settings key means all the defaults). The connection test deliberately does not carry these parameters — it has a 30s hard timeout, and stacking the user-configured retries on top of it would only turn a working endpoint into a timeout failure. See `docs/LLM-retry-design.md` for the design.
- Every LLM configuration supports a custom **session header** (`session_header_key`): When it is not empty, every LLM request carries that HTTP header, with the value being the session id of the current run (`conv-<id>` for a chat conversation, `exp<x>-worker-i<intent>` for a worker, and so on), which is useful for the gateways that do the prompt caching / the sticky routing based on a session-id header. In the implementation the session id is read from the request context and injected, no change to norma is needed, and a shared provider can emit different header values per conversation. The old databases are migrated, and the frontend LLM configuration dialog gained an input field.

#### Fixed Problems

- Fixed the `23502` error raised directly when saving an LLM configuration because the session header field was empty: The column is `NOT NULL DEFAULT ''`, and the mistakenly applied `NULLIF($n,'')` wrote the unfilled session header as a NULL, triggering the not-null constraint; the parameter is now passed directly with the empty-string semantics.

### Agent

#### New Features

- The wall-clock timeout was changed to a **wrap-up in place**: It relies on norma v0.3.6, and when the `MaxDuration` is reached the running tool is interrupted and the wrap-up continues on the live ctx for the configured number of rounds (writing back the already identified content plus a summary, with a terminal state of timeout); it no longer relies on the separate external hard ctx of `maxDur+90s` of the worker/planner to kill a stuck run outright as `aborted_tools`. The chat goes through the same harness and automatically gets the same behaviour, and the mainagent is unaffected since it has no `MaxDuration`.
- The stall fallback: When the planner wakes up on a heartbeat / with no changes and the whole graph no longer contains any open or running intent, its opening remark becomes a stall warning that explicitly states that no worker is running and that there is no queued direction, and that this round must produce one or more new intents that do not duplicate each other (it must not produce 0 intents).

#### Changed Features

- The worker prompt was restructured: The raw JSON of the intent / the startup instructions / the anchored assets was moved into the system prompt, rebuilt every round and never squeezed out by the compaction, and a continuation no longer depends on the first transcript message being kept; the startup user message was slimmed down to only the global state overview (which may be degraded and tolerates a stale value). The price is that the per-intent data is mixed into the system prompt and the cross-intent cache reuse is lost — a deliberate trade-off for "never losing an intent".
- Streamlined the default text of the planner / worker and fixed several practical problems: The planner distinguishes the `recent_done` entries by status (for blocked/exhausted it inspects the trace first before deciding, neither treating them as dead ends nor blindly re-running them), the negative conclusions were changed to "observation / questionable, not a verdict" and they must be backed by the evidence before being trusted, when the goal is not met and there is no open/running intent something must be produced (a hard bottom line), and the depth takes priority over the coverage; the worker only writes the negative conclusions as "observation + tentative reading", the verdict belongs to the planner, and the cross-intent clues are written into the summary of a fact for the planner instead of being chased down itself. The reseed appends the new defaults as a new version and switches to it, while the user-defined / the old versions are kept in the history and can be rolled back.
- Narrowed the default tool set of the work agent and the asset write-back hints: A worker is only responsible for the execution and the write-back of a single intent, while reading the context and reviewing across the works are the planning duties, so `list_facts` / `node_detail` / `list_companies` and the cross-work retrieval (`search_all_worker_traces` / `list_worker_traces` / `get_worker_trace`) were removed from its default tools, leaving only `list_findings` (to check for the duplicates before reporting a vulnerability) + `add_finding` / `record_fact` + `insert_assets` / `list_assets`; the prompt dropped the stale field descriptions that conflict with the `insert_assets` schema (`type=tech`/`on_url`/`props`). The old databases get a one-off migration that strips the corresponding bindings, while the identically named bindings of the planner/main are left alone.

### Exploration Graph

#### New Features

- **The exploration graph cold node compaction (cold-digest)**: The old, long inactive intents / facts are folded into digest nodes that are shown in the `graph_overview`; the original nodes are kept permanently and they can be fully restored by id (the storage is lossless, only the presentation is compacted, and the folding is reversible). The hot and the cold are determined by the reverse reachability plus "any live branch means hot", with an R=6 round debounce and the connected-component grouping; the background compaction (the minor folds the cold blocks that are not covered, the major re-reads the source and re-compacts to merge the fragments) comes with an activity re-check and a cooldown mutual exclusion, it never touches the hot path and it never overwrites a revived node. The overview side provides the `cold_digests` and the asset-indexed `cold_index`, with `expand_digest` / `expand_index` responsible for the restoration. The overview of a related / inherited task likewise reuses its own folded view, and `expand_digest` supports a read-only restoration across the tasks. `expand_digest` / `expand_index` are given to the planner and to the main agent only, not to the workers. All of them come with a migration for the old databases.
- `graph_overview` now outputs the full `finding_list`: The findings are the most valuable output of a task and there are usually not many per task, so they are now all included in the overview (unlike the facts, which only give the most recent window), and the planner/worker can see all the confirmed findings at a glance in every round without calling `list_findings` again. Each entry is slimmed down to `{id, summary, evidence?, from_intent?, assets?}`, where the affected assets are given directly as readable content (url / domain / ip:port) rather than as bare ids.

#### Changed Features

- `graph_overview` no longer flattens the `hosts`: The coverage block drops the host list (in a wide-scope task it carried up to 500 host strings per round, of a limited value for the planning decisions) and keeps only the `host_count`; the concrete hosts are looked up on demand with `list_assets`. The new top-level `done_intents_total` (the total number of the finished intents) runs alongside the `recent_done_intents`, which is truncated to ≤15, so that the planner knows whether it has been truncated when it deduplicates.

### Tools

#### Changed Features

- The default binding of `add_company_scope` was moved from the worker to the planner: Defining the scope of the company assets belongs to the planning / main control / Auto responsibilities, while the worker only executes the exploration. The seed of a new database binds it to mainagent/planner/auto by default, and the old databases get a one-off migration.
- The planner is bound to `list_assets` by default: It now has both the `list_assets` (a DSL search over the whole library) and the `list_untested_assets` (the untested ones within the scope); the old databases are backfilled in one-off, without overriding an unbinding that the user made.

### Tasks

#### New Features

- The task list gained a "Running Workers" column: It counts the intent nodes with `state='running'` under that task, with exactly the same definition as the "Running Workers" of the overview of the task details; when there is no running worker it shows 0.

### Network

#### New Features

- Added the **global egress proxy** configuration: All the target traffic can leave through a unified global proxy (http/https/socks5, with the `user:pass` support). When the traffic capture is enabled it acts as the upstream of the MITM recording proxy (the traffic is recorded as usual and then leaves through the proxy, so both the interception and the pass-through paths go through the upstream and do not leak the source IP); when the capture is disabled it is injected directly into the bash environment of the agent and into the WebFetch (`proxyEnv` gained the `ALL_PROXY` support for socks5). The configuration is stored in the settings KV table (no migration needed), and the frontend system configuration page gained a "Global proxy" card that is independent of the web search proxy and of the LLM proxy.

### UI

#### Fixed Problems

- Corrected the semantic errors of the intent status labels: `exhausted` "Exhausted" → "Budget Exhausted" (it actually means that the step / time budget was cut off midway and only a part of the results was written back, not that this direction has been fully explored), `blocked` "Blocked" → "Execution Error" (it actually means that the retries for a model / API / network failure were used up and the intent was basically not explored at all, not that the target / the WAF blocked it), and the previously missing `stopped` "Stopped" (a work stopped manually by the user) was added.

### Dependencies

#### Changed Features

- Upgraded norma to v0.3.4: The MCP tool output gained the truncation and the spilling to the disk (see `651b961`); the later v0.3.6 supports the in-place wall-clock wrap-up.

### Contributors

- [@Autumn-27](https://github.com/Autumn-27)

## [0.3.7] - 2026-08-31

### LLM

#### New Features

- The model configuration gained an "output limit", and it is possible to choose which request field name the limit uses: The limit caps how many tokens a single reply may generate and it is sent with every request, with 0 (the default) meaning "do not send this field, let the server default decide". It is a different thing from the "context window" — the latter is the total capacity of the model, it is used locally only to compute the compaction threshold and it does not appear in the request. The field name switch only matters for the `openai` (Chat Completions) format: empty (the default) sends `max_tokens`, which the vast majority of the compatible gateways only accept; the official OpenAI reasoning models (the o series / GPT-5) are the opposite and only accept `max_completion_tokens`, and they report `unsupported_parameter` directly when they receive `max_tokens`, so such endpoints have to be switched to the new field manually. Each of the two formats has its own fixed field name (Anthropic uses `max_tokens`, the Responses API uses `max_output_tokens`), so for the non-openai formats the switch is greyed out and it is cleared on save. A link that had never been wired up before was completed at the same time: none of the five places — planner / worker / chat / the main agent / the goal decomposition — had ever set an output limit; the openai family did not send it at all and Anthropic fell back to the 8192 of the SDK, so merely adding the configuration item without wiring up that link would have had no effect once a number was filled in. The value is now resolved per round from the configuration, just like the "streaming output", so it takes effect in the next round after a failover switch. The behaviour of the old databases is completely unchanged after the upgrade (the new column defaults to 0 and the field name is empty).
- When "Test" is clicked in the backend, the status code of every HTTP attempt and the raw gateway response body are written to the server log (the response body is trimmed to 4K), which makes it easier to diagnose the 401s, the quota messages, the empty frames, the returned HTML pages and the similar cases, instead of only seeing the ok / err collapsed by the UI. This log does not depend on the "LLM logging" switch.

#### Changed Features

- The task LLM configuration chain can now be modified in any state, and the "running / paused / chain exhausted" restriction was removed: After a task ends (done / failed / timeout) the main agent conversation still goes through this chain, and when a model of the chain misbehaves it used to be impossible to change it and therefore impossible to continue the interaction. Both terminal-state blocks — the one in the backend HTTP layer and the one in the DB transaction — were removed, and the frontend dialog now allows the editing and the saving for the terminal-state tasks as well. Saving a terminal-state task no longer reopens the quota-blocked intents (those intents are moved to open, where no worker executes them and they no longer satisfy the "re-run intent" condition); to keep running, re-run the intent / add a goal as before, and they bring the task back into the running state.

### Agent

#### Changed Features

- "Send a message to steer a running Worker" now reuses the existing pause / resume + transcript resume mechanism, and it behaves like the main agent conversation: Previously it used a bespoke intervention persistence protocol that touched the scheduling barrier, the resume flow and more than ten activity query filters. The message is now injected via the input of the next round, the intent runs directly in its own goroutine, it is not limited by the 3-slot worker pool and it runs as soon as it is sent; the frontend keeps the message box and restores the "continue directly" button, and the sending is carried by the SSE. There is no DB schema change. The trade-off: The messages only live in the memory, with no crash recovery, and while a message is being sent the task may momentarily exceed the concurrency by one worker (a low-frequency scenario, acceptable).

### Tasks

#### Fixed Problems

- Fixed the out-of-memory (OOM) crash when archiving the large tasks: The archive is now written to the snapshot as a stream, instead of reading the whole task into the memory at once; the three recovery gaps on the cold archive path were also closed — with the modern installations the traffic only lives in SQLite, and previously a crash between the PostgreSQL commit and the SQLite commit left the traffic of the archived task stranded in the hot storage with no way to recover it; now a temporary journal is written whether or not a history directory exists, and a missing `journal.json` is treated as discardable.
- Fixed the sluggishness of the system when there are many tasks: There was a noticeable delay when loading the conversations and the interface. The queries for the task list, the task context and the exploration records were optimised together, and the frontend dashboard, the conversation page and the task details page were reduced accordingly to fewer duplicate requests.

### Assets

#### Changed Features

- Removed the "at most 256 rules" limit on the company asset scopes: The companies that enter their scope IP address by IP address or domain by domain easily hit that limit, and once they do they have to split into several companies, even though the scope itself does not get slower because it has more entries. The limit was removed in all the three places — the backend, the frontend and the demo mock — while a single rule is still limited to 1024 characters, and the 2 MiB request body limit is kept as a fallback (roughly equivalent to forty or fifty thousand rules).

### Skills

#### Fixed Problems

- Fixed the "upload failed: zip: unsupported compression" error when uploading a skill archive: The Go standard library only ships the Store and the Deflate decompressors, so the bzip2 and the Zstandard archives written by the compression tools at a non-default level could not be opened at all. These two decompressors have now been added (pure Go implementations, no new external dependency); the formats that genuinely cannot be handled — Deflate64 / LZMA / XZ / PPMd and so on — as well as the encrypted archives, are now reported with a clear notice before the extraction, naming the file that uses which compression method and how it has to be repackaged, instead of throwing the low-level English error at the user.
- Fixed the skill file name validation treating the Chinese file names as illegal: The path validation was originally an ASCII allow-list of `[A-Za-z0-9-_./]`, so as soon as the archive contained a single file with a Chinese name (such as `reference/notes.md`), the whole upload failed with "the archive contains an illegal path". It is now a Unicode block-list: The file names in any language and the spaces are allowed, while the control characters, the invalid UTF-8, the zero-width and the bidirectional control characters (the RLO file name spoofing), `\ % # ? * : " < > |` as well as the `..` / the absolute paths / the empty path segments are still rejected; the behaviour of the directory traversal protection is unchanged. The skill names are relaxed in the same way — for ASCII they are still limited to the lowercase letters, the digits and the hyphens (the agentskills.io specification), while the non-ASCII letters such as the Chinese ones may be used directly as a skill name, but the spaces, the dots and the path separators are not accepted.
- Fixed the garbled file names or the outright rejection of the archives produced by the Windows compression tools: Such zips do not set the UTF-8 flag and they write the file names in GBK, so the file names are now decoded with GBK as a fallback before the path validation. At the same time, a quoted frontmatter such as `name: "example-skill"` now yields the correct skill name.

### UI

#### New Features

- The findings page gained a flat "All findings" view, which is now the default, and it is switched with the original "By task" view through the tabs of the page header: In the grouped view you have to expand each task one by one to see the findings, which is a detour when you just want to scan the list across the tasks. The flat view is one big cross-task table (10/20/50/100 rows per page) and it behaves exactly like the grouped view — tick to export, expand in place to see the evidence and the detailed report, change the name / the category / the severity in place, change the disposition status, dig deeper, delete. The two views share the statistic cards and the filter bar, the switching does not lose the filters, and the current view together with the filter items is stored locally; the polling only hits the current view, and the in-place changes are written to both caches, so switching over never shows stale data.
- The findings page gained a "by asset" view: On the left there is an asset tree (company → root domain / IP → subdomain → service → endpoint, with the company level appearing only when the assets really belong to one), and on the right the findings of the entire subtree of the selected node; it shares the same table and the same set of the filters with the other two views. The tree only collects the assets that have findings, and the ancestor chain is filled in on demand (when a finding is only attached to the deepest endpoint, the levels above can still be reconstructed); the counts on the nodes are the subtree aggregates deduplicated by finding. The findings whose asset was deleted, or that were never associated with an asset, go into the "unassociated assets" bucket. Unlike the other two views, the asset view does not poll — it only queries when you enter the view, change the filters, add/remove/edit a finding in the page, or press the refresh button on the tree; the left tree is a navigation structure and there is no need to recompute it every 5 seconds. Each level of the tree only shows the increment relative to the level above (the subdomain without the root domain suffix, the service shown as `https :443`, the endpoint showing only the path); the complete values are in the hover tooltip and in the breadcrumb. When there are too many nodes, the endpoint / service level is dropped entirely with a notice, and the counts are still included in the upper level.

#### Fixed Problems

- Fixed the conversation records being squeezed and unreadable in the conversation details on the mobile: On the narrow screens the conversation list is collapsed, so that the width is given to the records themselves.

### Dependencies

#### Changed Features

- Upgraded norma v0.3.2 → v0.3.3: Added `Config.MaxTokensField`, which allows the output limit of the OpenAI Chat Completions to be sent as `max_completion_tokens` instead (the reasoning models only accept that key). The two keys are mutually exclusive and only one of them is sent, with the default still being `max_tokens`.
- Upgraded `golang.org/x/mod` v0.37.0 → v0.40.0, fixing the two dependency security warnings.

### Contributors

- [@Autumn-27](https://github.com/Autumn-27)
- [@neouks](https://github.com/neouks)
- [@begininvoke](https://github.com/begininvoke)

## [0.3.6] - 2026-08-27

### LLM

#### Fixed Problems

- Fixed the "non-streaming" switch reverting to "streaming" after it was saved and reopened (#69): The DTO of the configuration list endpoint was missing the `streaming` field and it never returned it, so the frontend read `undefined` and always fell back to the default of streaming; the actual write and the DB storage were fine, it simply could not be read back. The field was restored to the DTO (without `omitempty`, so that `false` also appears in the response).
- The test connection now verifies that the model really replies and it tests with the actual send/receive mode of the configuration (#65): Previously only the HTTP success was checked, so a request that went through but got no reply from the model (the thinking burned through the budget / the body was swallowed by a safety policy / the compatibility layer dropped the `content`) still reported "connection successful", which contradicted the "it does not answer" behaviour of a conversation; and the test always used streaming, so for a non-streaming configuration it was actually exercising a different path. An empty reply is now judged a failure directly, on a success the model reply is shown in the toast, and the current streaming switch is taken into the test, so that "the test passed" and "the conversation works" stay consistent.

### Agent

#### Changed Features

- `list_facts` was changed to a pagination + a keyword filtering, which avoids a single call blowing up the context when there are many facts (#74): It returns the latest 20 entries by default and it supports the `limit` (up to 100) / the `before` cursor / a `q` summary keyword, returning `{facts, total, has_more, next_before}`; an overlong single summary is truncated by the word count (the full text is still reachable through `node_detail`). The worker / planner prompts were updated to the pagination semantics. The old databases get a one-off migration that flushes the new parameter schema into the tool catalogue table (`SeedTool` inserts only the first time, otherwise the tool management page shows "no parameters").

### Tools

#### New Features

- The "Tool executions" page gained the tool call count statistics (#72): The "Statistics" button of the toolbar opens a dialog that shows the call count, the share and the failure count per tool (sorted by the count in descending order); it reuses the task / keyword filters of the list, it counts the entire result set rather than the current page, and it only fetches when the dialog is opened.

### Dependencies

#### Changed Features

- Upgraded norma v0.3.1 → v0.3.2: Fixed the reasoning/refusal that was silently dropped from the OpenAI-family responses (the Responses API gained the `reasoning_text`), the deduplication of the three reasoning field names, the bounded retry of the empty responses (zero content blocks), and the gateway 400 caused by the compaction boundary cutting a tool pairing (this also fixes the existing orphans that are already baked into the transcripts).

### Contributors

- [@Autumn-27](https://github.com/Autumn-27)

## [0.3.5] - 2026-08-25

### LLM

#### New Features

- Every LLM configuration supports switching between the streaming and the non-streaming (streaming by default): When it is on it uses the streaming SSE; when it is off it uses a true non-streaming (`stream:false`, returning the complete JSON in one go), which can work around the poor SSE implementations of some of the gateways (the empty frames, the dropped thinking frames), at the cost of losing the real-time progress and the live token count while running. The worker / planner / mainagent / chat / goals all read the value dynamically from the currently active configuration; the `llmpool` / `llmrec` and the three-layer Provider wrapper of the task runtime are all compatible with the non-streaming; `llm_profiles` gained a `streaming` column and the old databases are backfilled with `ALTER` (default `true`, so the old configurations are unaffected).
- Support for the LLM configurations in the OpenAI Responses API format: Every configuration gained a third format, `openai-responses` (it posts to `POST /v1/responses`), alongside the Chat Completions / Anthropic; the `BaseURL` is normalised and the default model is `gpt-5`; the `format` constraint of `llm_profiles` gained `openai-responses` and an idempotent migration backfills the old databases; the format dropdown of the frontend gained "OpenAI (Responses API)". The dependency norma was upgraded to v0.3.1 (including the `reasoning_content` pass-through fix).
- Recording of the raw HTTP text of the LLM requests/responses: The real wire body is captured at the HTTP transport layer, preserving the tool schemas, the `tool_use` blocks and the original SSE frames that the normalised view does not show; the multiple attempts of the internal norma retries are each kept; `llm_records` gained the `raw_request` / `raw_response` columns and the old databases are backfilled with `ALTER`; the detail panel of the recording page gained a "Raw" view toggle and the request/response copy buttons (compatible with the `execCommand` fallback in a non-secure context).

### Conversations

#### Changed Features

- The multi-select of the conversation list became a "Multi-select" mode toggle: The default list no longer keeps a checkbox on every row (which looks cleaner), and the header now has a "N total + Multi-select" button; clicking "Multi-select" enters the selection mode (the checkboxes, the select all, the bulk delete), "Done" exits it and clears the selection, and a bulk delete whose deletions all succeeded exits automatically (if some failed it stays in the selection mode to make the retrying easier); the renaming, the pinning and the deleting of a single entry still go through the ⋯ menu of its row.

### UI

#### Changed Features

- Improved the experience of the task management, of the conversation actions and of the traffic viewing (#57): The column sort preference of the task list is remembered persistently, the in-place rename is triggered directly by an icon (no longer through a menu), and the drawer (sheet) interaction and the details of the traffic viewing were optimised.

#### Fixed Problems

- The Worker asset tags now only show the domain and the IP address, and the case of an empty tag is handled correctly.

### Agent

#### New Features

- The planner gained a "quantitative acceptance check" when it judges the goals: When a goal contains a quantifiable acceptance criterion (an asset test coverage of X %, N flags obtained, a certain permission obtained), the measured values of the `graph_overview` (`coverage.pct`, the findings count, etc.) must be checked before the `prove_goal`; if the measurement falls short, the `prove_goal` is forbidden and an intent is dispatched instead to close the gap, and the goal may not be marked met early on the grounds that "the main part is done / it is largely achieved". This fixes the problem where a goal that required a 100% coverage was judged complete with only 40% measured.

#### Changed Features

- The criterion for "0 intents this round" of the planner prompt was rewritten: The original text described the 0 intents as "the most common and the most important principle", which made the planner give up too early when the goal was not met and there were still untested surfaces in the scope. It now says that the 0 intents should only be produced in two specific situations — ① every direction that came to mind is already covered by an open/running/recent_done intent; ② the next step depends on the output of a work that is currently running and that output has not appeared yet (the planner should wait for it to finish and plan again at the next wake-up after the graph is updated). A reverse constraint was added as well: When there really is a new direction that is not covered and that does not depend on a running work, or when the goal is not met and there are still untested surfaces, do not give up just because "0 intents is common".
- The "evidence threshold for the negative conclusions" of the worker prompt was strengthened: For a negative conclusion such as "not injectable / the port is closed / there is no login entry" that could make the planner abandon an entire direction, the prompt requires exhausting the reasonable techniques within that intent (changing the encoding / the parameters / the path / the method) before concluding; if the techniques have not all been tried or the evidence is weak the conclusion is always marked `confidence=inferred`, so that a careless `observed` negative does not weld the whole route shut (a wrong negative early in a task is especially able to throw the direction off and it is hard to self-heal from).
- The above planner / worker default prompt changes are appended as a new version and switched to by a one-off migration (`reseedPlannerPrompt` / `reseedWorkerPrompt`, each guarded by a settings flag); the old versions are kept in the version history, and the users who customised the prompt can restore it from the version records.

### Operations

#### New Features

- Added `reset-password.sh` to reset the password of the administrator (the username is fixed to `ARTEX-InsBhrs`): It supports both the local and the docker deployment, the connection information can be given explicitly or read automatically from `--dsn`/`$ARTEX_INSBHRS_PG_DSN`/`config.json`; in the database it generates a bcrypt hash with `pgcrypto` that is compatible with the backend login and it writes it back to `settings.auth.password_hash`, so no service restart is needed after the reset. The password is passed in through an environment variable, it does not enter the process argv, and it is escaped to prevent the injection.

### Contributors

- [@Autumn-27](https://github.com/Autumn-27)
- [@neouks](https://github.com/neouks)

## [0.3.4] - 2026-08-24

### UI

#### New Features

- After selecting multiple tasks in the task list, their categories can be changed in bulk; the target category supports "Uncategorized", so that a task can be moved out of its current category; the whole batch is written in a single transaction, and the only items that can fail are the tasks that were deleted after they were selected.

#### Changed Features

- The "Task category" of a new task changed from a dropdown to a searchable input box: Typing filters the existing categories, and a name that is not in the database is created and selected immediately on Enter (or by clicking "Create" in the dropdown); the selected item is shown as a removable tag. It is still limited to a single category.

### Conversations

#### Fixed Problems

- Fixed the case where a conversation had selected an LLM configuration but there was no globally active configuration, and sending a message was blocked with "LLM not configured, cannot chat". The check before sending only looked at the globally active configuration, while the actual execution prefers the configuration selected in the conversation; the two resolution logics were inconsistent. They are now unified into one (the conversation / agent binding takes precedence, the global one is the fallback).
- The hint shown when chatting is impossible is now differentiated by state: When there is no configuration at all it says "Add a configuration", and when there is one but it is not active it says "Activate one or specify one for this conversation"; it no longer always shows "Not configured", which makes it easier to pinpoint the problem.

### Agent

#### New Features

- For a task whose goals have all been achieved, the intents dispatched by the main agent via `add_intent` can be claimed and executed directly by a Worker, which stops as soon as it is done: The Planner does not run at that point (a task with no open goal does not enter the planning), which avoids it re-judging that the goals are achieved and cancelling the intent that was just dispatched; once the frontier has been drained the task returns to completed. Before dispatching an intent the main agent asks the user, based on the intent content, whether it should be registered as a formal goal; if it is registered the task resumes its regular autonomous planning.

#### Changed Features

- When the `step_ids` of `get_worker_trace` / `get_task_worker_trace` exceed the per-call limit (5), they no longer return an error directly; instead the full content of the first 5 steps is returned, and the result reports via `returned_step_ids` / `omitted_step_ids` / `notice` which ones were taken this time and which ones were not, along with the hint "if that is enough there is no need to fetch more". The duplicate and the invalid ids that were passed in are deduplicated and removed before the count.

#### Fixed Problems

- The task list is now sorted by the task id in descending order (the newest created first), replacing the previous sorting by the creation time. Several tasks created at the same moment have the same timestamp and an unstable order, which combined with the 10-second polling and the random iteration of the in-memory map made them swap positions in the list frequently.

### Assets

#### Fixed Problems

- Fixed the corporate ownership recomputation being brought down by a single row of dirty data: When `assets.ip` holds a hostname (written by an Agent or by the asset API), `a.ip::inet` raises `22P02`, which made the adding/modifying of the company asset scope and the deleting of a company fail and roll back. The safe conversion `try_inet()` is used instead, so that an illegal value is skipped instead of aborting the whole statement.
- An unparsable `ip` is no longer silently skipped: After saving a company scope it now explicitly reports how many assets have an `ip` that is not a valid IP address (including the specific ids and the values), reminding the user that those assets will not be attributed by the IP/CIDR rules; the same information is also written to the server log, covering the paths without a frontend response (the deleting of a company, the scopesentry sync, the Agent writes).
- The IP/CIDR matching of the task test scope was switched to `try_inet()` as well, replacing the previous regex guard that only checked the character set (the hostnames made up entirely of hex letters, such as `abc.def`, still slipped through and triggered the same error).

#### Changed Features

- The `ip` field of the `ip`, the `service` and the `endpoint` assets no longer accepts the hostnames: `insert_assets` and the asset API return an error per entry with the `index`, and they directly state how to fix it (use `type=subdomain` and fill in the `domain`, or resolve the A/AAAA record first), so that the Agent can correct it by itself and insert it again. The other assets of the same batch are unaffected and they are stored as usual.

### Contributors

- [@neouks](https://github.com/neouks)

## [0.3.3] - 2026-08-23

### Worker

#### New Features

- The running Workers support the pausing, the resuming and the cancelling of a single item; the pausing keeps the intents, the facts and the findings, while the cancelling transactionally cleans up the current intent and its direct outputs after the execution has exited.
- Added the `paused` intent state, an execution barrier and the named termination reasons, which prevent the late blackboard writes after a pause, a cancellation or the deletion of a task.
- Added an optional task concurrency limit; the creation, the resumption, the vulnerability digging and the queue backfill all go through the same persistent FIFO admission path.

#### Changed Features

- The default wall-clock duration of a single Worker run was changed from 600 seconds to 1200 seconds; a task that timed out restarts the timer at its next real execution when it is revived.
- The real execution state of the Worker, the Planner and the main agent now drives the task status badge uniformly, fixing the problem where it still showed "Idle" while a Worker was running.
- The Worker conversation keeps the per-item controls and the token summary of the current conversation, and the model name was moved to the right of the current conversation title.

#### Removed Features

- Removed the Worker multi-select, the select all and the bulk pause / continue interface, together with the Worker bulk control API and the mock contract.
- Removed the token badge and the tooltip from the rows of the Worker list; the underlying complete token ledger and the task aggregation interface are kept.

### LLM

#### New Features

- The tasks support an ordered LLM configuration chain; when a provider's quota is clearly identified as insufficient the next configuration is switched to automatically, and the current configuration, the exhaustion state and an error summary are persisted.
- The running and the paused tasks support editing the complete configuration chain, reordering it and manually switching the current configuration, taking effect from the next LLM call.
- The automatic switch, the manual switch and the exhaustion of the whole chain are written as structured system activities and they raise a deduplicable notification through the task activity stream.
- Added a task role model resolution endpoint that uniformly resolves the configuration and the model used by the next call of the Main Agent, the Planner and the Worker.
- Added an optional global LLM Pool, supporting the configuration of the call order, the fallback for a designated model, the health state, the cooldown recovery and a manual reset.
- Added an always-on LLM usage ledger that aggregates the input, the output and the cache tokens by task, by conversation, by model and by configuration.

#### Changed Features

- The goal decomposition, the Planner, the Worker and the main agent share the task-level LLM runtime (the resolution priority is described below).
- The failover only reacts to the explicit quota, balance or billing errors; the ordinary rate limits, the authentication, the network, the server-side and the context errors do not trigger a wrong switch.
- The LLM configuration page was changed into a list of configuration cards with a right-hand drawer for the editing, and it provides the Pool round-robin order, the priorities, the exclusions, the health state and the recovery actions.
- The "chain exhausted" message now wraps on the narrow screens; the current model changed from an icon of the conversation list to a text label next to the current conversation title with a complete tooltip.
- The order in which the roles of a task resolve their LLM was adjusted to "agent binding → task configuration chain → global": A role with an explicitly bound model always runs on that model, only an unbound role falls through to the task chain, and when the task chain is empty it falls through to the global one.
- An empty outbound proxy now means a direct connection and it no longer falls back to the `HTTP_PROXY`/`HTTPS_PROXY` environment variables (the explicit `ARTEX_INSBHRS_LLM_PROXY` is unaffected); the proxy input supports the `socks5://user:pass@host:port` with a username and a password.

#### Fixed Problems

- A transient streaming failure before the commit (while nothing has been produced yet) is safely retried with a backoff on the same provider, which significantly reduces the cases of "it ran one or two tools and then broke off, with no summary and a terminal state of `model_error`"; an exhausted quota, an overlong context and the deterministic 4xx errors are not retried and they are still handled by the failover and by the compaction recovery respectively.

#### Removed Features

- Removed the LLM icon-style marker of the conversation list, to avoid the confusion with the Worker status icons.

### UI

#### New Features

- The tasks support the creation, the renaming, the deletion and the filtering of the global categories; a new task can pick its category directly.
- Added the CRUD of the global task templates and a right-hand management drawer; a new task can load the preset description and goals, and the current content can be saved as a template as well.
- A new task can be linked to several source tasks and to several company asset scopes; the company scopes are entered through a single multi-line text box that automatically recognises the domains, the URLs, the IPs, the CIDRs, the ICP numbers and the company keywords.
- The task test assets support adding and removing them in real time, recording the source such as manual, company, inherited or found by an Agent; the current test assets and a summary of their sources are shown next to the Worker conversation title.
- The findings page is grouped by task and it offers an independent pagination inside each group, and it supports filling in a description for a finding and creating a high-priority digging intent.
- The conversations support the renaming, the pinning, the unpinning and the deleting; the task list supports pausing and continuing in bulk for the current page.
- The traffic details and the tool execution details were changed into right-hand drawers; the HTTP message now completes the `Host` and it highlights the request line, the status code, the headers, the JSON and the body of a markup language.
- The action column of the task list gained the "Details" and the "Pause/Resume" buttons; the send key of a conversation can be configured in the system settings (`Enter` / `Cmd+Enter` and so on), and the web search area gained a proxy input field.
- The badge on the right of the conversation title now shows the LLM configuration name, and the model ID moved into the hover tooltip; a task can be given an optional name, and the task list gained a name column and a search (falling back to the description when it is empty).
- The skills page gained the usage count, the last used time and the missing dependency statistics, which makes it easy to locate the skills that do not take effect or that are not installed.

#### Changed Features

- The task title became a focusable details link; the task assets, the company assets, the finding task groups and the findings inside a group use the real server-side pagination, a stable sort and the exact totals.
- Adding a company now uses a right-hand drawer, and the scope entry was unified into a multi-line text with a real-time recognition, a validation and a type preview.
- The main agent input box supports the auto-growing, the `Enter` to send and the `Shift+Enter` for a newline, and it avoids an accidental send while an IME composition is active.
- The agent preview, the task reports and the related details all use the shared Markdown rendering; the delete confirmation, the long errors and the mobile drawer widths were fixed consistently.
- The task template selection box displays and searches by the template name and it submits the template id; the original system font size was restored, and the application version is uniformly displayed as `0.3.3`.
- The task totals and the tokens of the current conversation only highlight the input, the cache read and the output values; the send button uses a simpler upward arrow icon.
- The test scope of the task overview shows the company name instead of the id.

#### Fixed Problems

- The ordinary text containing a dot is no longer misjudged as an ICP filing number.
- Fixed the collision between the variable catalogue and the global runtime variables (such as `{{.Now}}`), which made the Agent editor render duplicate keys in the variable list.

#### Removed Features

- Removed the standalone "Enter" button of the task cards; clicking the task title now consistently opens the details.
- Removed the "New task" button of the dashboard, the logo URL input of the "add company" form, and the finding count badges at the top of the findings page and inside the task groups.
- Reverted the style that increased the global font size by 10%, and removed the worker selection box, the model icon and the row-level token statistics from the conversation list.

### Agent

#### New Features

- A new task can be linked directly to several existing tasks and it read-only inherits in real time the goals, the facts, the findings, the completed intents, the asset scope and the blackboard context of its direct source tasks.
- The blackboard reading tools support querying the source task nodes, the facts, the findings and the execution traces on demand; the inherited nodes carry a source marker and all the write tools refuse to modify them.
- The company scope tools support the domains, the URLs, the IPs, the CIDRs, the ICP numbers and the company keywords; the keywords only serve as a scope hint for the agent and they do not take part in the automatic asset attribution.
- The vulnerability digging operation creates a high-priority manual Worker intent in the original task, with the asset anchors and a `derived_from` edge.
- The overview gained a "Goal management" card that supports viewing, adding, modifying and deleting the goals manually; adding or modifying one notifies the Planner and revives the task, while deleting one hard-deletes the goal node (cascading the deletion of the edges and of the anchors) without reviving the task.
- The main agent now obtains the `steer_work` tool by default, which can inject the correction instructions into a running Worker in real time without interrupting it and without losing its progress (it still verifies that the intent belongs to the current task).

#### Changed Features

- The intents of the source task do not enter the frontier of the new task; the new task keeps using its own exploration, execution queue, working directory and conversation history.
- Deleting a running intent no longer destroys the data: It is instead stopped at `stopped`, a deletion reason is required, the reason is attached to the intent as a fact and it is written into the payload, and the planner perceives it as a `cancelled` trigger (the content of the intent and the reason are kept).
- The main agent conversation is now driven by the server-side activity stream, and a failed send can restore the input; when a conversation is opened it automatically sticks to the bottom and it keeps the last reply visible after the details are lazily loaded.
- Pausing a task terminates the current Main Agent, the Planner and the Worker calls, but it does not prevent the user from starting a new main agent orchestration conversation during the pause.
- The cancellation, the closing and the interruption of a stream uniformly keep the real termination reason, the generated content, the number of the rounds run, the elapsed time, the tokens and the tool calls that were not returned.

#### Removed Features

- Removed the optimistic message echo of the main agent client, which avoids the duplicated messages and the streams bleeding across the conversations under a pause, a failure or a concurrent activity.

### Constraints

#### New Features

- The goal decomposition stage first extracts the operating constraints (allow/deny) and only then decomposes the goals, and the main agent can add more while it is running; the constraints are injected with the highest priority into the system prompts of the Planner and of the Worker, and the diversity and the broad exploration after the de-biasing explicitly obey the constraints.
- The overview gained a "Constraint management" card and the create/read/update/delete endpoints; the scope of the constraint injection can be switched on and off separately for the Planner and for the Worker (both on by default, read every round and effective immediately). The new table `task_constraints` uses `CREATE TABLE IF NOT EXISTS`, and it is created automatically in the old databases.

### Interception

#### New Features

- The command interception gained a model fallback approval in addition to the regex/string rules: When no rule matches, the model performs the `ALLOW`/`ASK`/`DENY` semantic decision; the fallback action on the failure and the action on an approval timeout are configurable; the interception page is split into two tabs, "Interception rules / Model configuration", and the model decisions are labelled with the `[Model]` prefix and the reason.

#### Fixed Problems

- Hardened the parsing of the arbiter output, so that a correct `DENY` decision is not mistaken for an approval.

### Traffic

#### Changed Features

- The traffic recording now writes the whole exchange to SQLite (the large bodies spill into a blob bucket deduplicated by hash), a trigram full-text index is built for the text bodies, and it supports the search of any substring as well as of the Chinese text; the deletion degenerated into a single SQL transaction, going from several hours to milliseconds and it no longer stalls the recording in the meantime. Added the streaming download of the large bodies and the full-text parameter of `traffic_search`; the old file-tree data needs no migration and it is still readable, searchable and deletable.

### Tasks and Assets

#### New Features

- The creation of a task gained an "asset coverage feature" switch (on by default): When it is off the coverage is neither computed nor displayed, the state graph only shows the assets, the `task_scope` is not accumulated automatically, and the related tools are removed from the Planner / from the main agent; the company association is not affected by this switch.
- `insert_assets` gained a `related` flag per asset (default `true`): It only takes effect when the coverage is enabled, and the `false` only puts the asset into the shared asset library without counting it towards the coverage of the current task (for example an incidental side site or an irrelevant asset).
- The company scopes and the task test assets uniformly support the text recognition of the domains, the URLs, the IPs, the CIDRs, the ICP numbers and the keywords; the domains/IPs can create or reuse a global asset, while the CIDRs/ICP numbers/keywords are kept as the context of the task scope.

### Build

- `build.sh --release` supports building the Linux amd64/arm64, the macOS amd64/arm64 and the Windows amd64 in one go, and it generates a zip release package containing the `skills/`, a configuration example and the README.
- The debug information is stripped with the Go linker and a zip release package is generated; the UPX became explicitly optional, which avoids the segmentation fault that its self-extracting ELF caused at the startup on some of the Linux environments.
- The Release Workflow runs a startup smoke test on the Linux amd64 binary and it ships the `SHA256SUMS` with the release package.

### Contributors

- [@neouks](https://github.com/neouks)

## [0.3.2] - 2026-08-20

### Added

- A new task can be linked to several existing tasks and it read-only inherits in real time the facts, the findings, the completed intents, the asset scope and the blackboard context of its direct source tasks; the new task still uses an independent execution queue, working directory and conversation history.
- The tasks support an ordered LLM configuration chain. When a provider's quota is clearly identified as insufficient the next configuration is switched to automatically, and the current configuration, the exhaustion state and the structured audit activities are persisted.
- The running and the paused tasks support editing the LLM configuration chain, reordering it and manually switching the current configuration; the automatic switch, the manual switch and the exhaustion of the whole chain are indicated on the task details page.
- The running Workers support the pausing, the resuming and the cancelling. The pausing keeps the blackboard data, and the cancelling transactionally cleans up the intent and its directly produced facts, findings and execution records after the Worker has stopped writing.
- The deletion of a task can optionally clean up the associated assets, the traffic, the findings and the files materialised by the task, and it adds a deletion barrier, a concurrency protection and auditable deletion statistics.
- Added an optional task concurrency limit; a new task that reaches the limit is queued in the FIFO order and it starts automatically once a run slot is released.
- Added the pagination of the task assets, the pagination of the company assets, the task category statistics and the mock contract for the paginated intents.
- Added the `build.sh` single-binary build script, which supports the static frontend export, the resource embedding, the cross-platform targets and the build version injection.

### Changed

- The task-level explicit LLM configuration chain coexists with the existing global LLM Pool; the explicit chain keeps the strict quota failover semantics, and without an explicit chain the agent binding and the global configuration rules apply as before.
- The main agent input box supports an auto-growing multi-line input, the `Enter` to send and the `Shift+Enter` for a newline, and it avoids an accidental send while an IME composition is active.
- The Planner, the Worker and the main agent share the task-level LLM runtime; the task chain uses the smallest context window among the candidate models as the safe compaction threshold.
- The task details page shows the running, the idle and the paused states according to the real LLM call state; the facts, the findings, the intents, the asset references and the graph nodes of the source tasks are uniformly tagged with their source and kept read-only.
- The agent preview, the task reports and the related detail views uniformly use the shared Markdown rendering component.
- The LLM model configuration uses a card and a drawer interaction, and the model list supports an independent scrolling inside the drawer.
- The pausing of a task no longer blocks the main agent conversation: The main agent orchestration conversation is independent of the task pause, and the new messages can still be sent while it is paused (the pause only terminates the round that is currently in progress).
- The default wall-clock duration of a single Worker run was changed from 600 seconds to 1200 seconds.

### Fixed

- Removed the optimistic echo of the main agent console and switched to a pure server-side data rendering, fixing the garbled messages and the bleeding of the other conversations' content in the scenarios such as a pause or a failed send.
- Opening a main agent conversation now scrolls to the bottom by default and displays the last reply completely: Once the full content of the last reply is lazily loaded and expanded it automatically sticks to the bottom and it is no longer pushed out of the screen.
- Fixed the main agent conversation still running after the task was paused, and the problem that the orchestrating agent did not stop the main agent in sync when it paused a task.
- Fixed the desynchronisation of the task status badge and of the state of the action buttons when a task was completed or when the Planner, the Worker or the main agent was actually running.
- Fixed the possible late blackboard writes or the leftover files between a Worker cancellation, a task deletion and a concurrent write.
- Fixed the broken Markdown preview, the overflow of the long text of the delete confirmation, the mobile width and the misalignment of some of the task details buttons.
- Added the named termination reasons to all the agent cancellation paths, and the activity details can show who cancelled it, the terminal state, the number of the rounds run, the elapsed time, the token usage and the tool calls that were not returned.
- Fixed the race where the parent context could preemptively overwrite the named `shutdown` reason when the backend shuts down, and the garbling caused by truncating the Chinese activity summaries by the byte.
- Fixed the cancellation events with a partial streaming output losing the real termination reason, while keeping the content generated before the cancellation.

### Contributors

- [@Autumn-27](https://github.com/Autumn-27)
- [@neouks](https://github.com/neouks)

[Unreleased]: https://github.com/Autumn-27/ARTEX/compare/v0.3.10...HEAD
[0.3.10]: https://github.com/Autumn-27/ARTEX/compare/v0.3.9...v0.3.10
[0.3.9]: https://github.com/Autumn-27/ARTEX/compare/v0.3.8...v0.3.9
[0.3.8]: https://github.com/Autumn-27/ARTEX/compare/v0.3.7...v0.3.8
[0.3.7]: https://github.com/Autumn-27/ARTEX/compare/v0.3.6...v0.3.7
[0.3.6]: https://github.com/Autumn-27/ARTEX/compare/v0.3.5...v0.3.6
[0.3.5]: https://github.com/Autumn-27/ARTEX/compare/v0.3.4...v0.3.5
[0.3.4]: https://github.com/Autumn-27/ARTEX/compare/v0.3.3...v0.3.4
[0.3.3]: https://github.com/Autumn-27/ARTEX/compare/v0.3.2...v0.3.3
[0.3.2]: https://github.com/Autumn-27/ARTEX/compare/v0.3.1...v0.3.2
