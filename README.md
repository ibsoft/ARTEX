# ARTEX-InsBhrs

**An LLM-driven autonomous penetration-testing console.** ARTEX-InsBhrs plans an
engagement, explores the target, verifies what it finds and writes the report —
driven by your own LLM endpoint, running inside an isolated sandbox, with the
whole run inspectable from the web console.

- **Console**: `http://localhost:8787` (the UI, the REST API and the live event
  stream are all served from this single port).
- **Interface languages**: English by default, Greek as the second locale —
  switch it with the language selector in the top bar, on the sign-in screen,
  or under *System → Settings → Search & interface*.
- **Traffic recording proxy**: `127.0.0.1:8788`.
- **Storage**: PostgreSQL for the control plane, SQLite + a blob tree for the
  captured traffic, PostgreSQL for the target-side data.
- **Requires an LLM**: `ANTHROPIC_API_KEY`, `OPENAI_API_KEY` or `GEMINI_API_KEY`
  (or any OpenAI-compatible endpoint configured in the UI).

> This repository is a fork of [Autumn-27/ARTEX](https://github.com/Autumn-27/ARTEX)
> and keeps the original commit history and the upstream attribution. See
> [License & Disclaimer](#15-license--disclaimer).
>
> **Ελληνική έκδοση:** [README_EL.md](README_EL.md)

# ARTEX-InsBhrs — What it does

> This section describes what the platform actually does. The rest of the
> document is the build and installation guide.

**ARTEX-InsBhrs is an LLM-driven autonomous penetration-testing platform.** You
give it an objective and an authorization boundary; it plans the engagement,
drives real tools against the target, proves what it found, and hands you a
verified report — while you watch every step or step away entirely.

The core of it is a **closed loop between a planner and a pool of workers**,
grounded in **two graphs** that record what the targets are and how thoroughly
they have been tested.

### 1. It turns an objective into sub-goals and a test scope

The `goals` role reads the engagement description and decomposes it into
several **independent, verifiable sub-goals** — not attack steps. It also
extracts the *operation constraints* (`set_constraints`: what may and must not
be touched) and the initial **test scope**, so the later exploration cannot
wander outside the authorized boundary.

### 2. It plans and explores in a closed loop

The engine is **event-driven**. A change in the graph wakes the planner; the
planner reads the current state and dispatches **0..N intents** into the
frontier; a worker claims **exactly one** intent, executes it with real tools,
writes back what it learned, and stops. The write-back wakes the planner again.
The loop ends when the objective is *proven*, not when the budget runs out.

```mermaid
sequenceDiagram
  autonumber
  participant EV as Graph change (debounced)
  participant P as Planner
  participant FR as Frontier (intent queue)
  participant W as Worker
  participant PX as Recording proxy
  participant DB as Both graphs + activity log

  EV-->>P: Wake up
  P->>DB: Read the state (overview, coverage, scope)
  P->>FR: Dispatch 0..N intents
  Note over P,FR: Most wake-ups dispatch 0 — no new direction means the end
  W->>FR: Claim one intent
  W->>DB: Load the raw assets of the intent as its starting point
  W->>PX: Run real tools (Bash / HTTP / Kali)
  PX-->>W: Responses, fully captured and CA-verified
  W->>DB: Write back fact / asset / finding + one activity per step
  DB-->>EV: The graph changed
  EV-->>P: Wake up again (closed loop)
```

Because the planner is woken repeatedly but **each wake-up is a fresh session**,
it keeps a **planning todolist per task** that survives across wake-ups. That
is what lets it walk a *multi-step* exploitation chain in the right order —
finding an injection point, obtaining credentials, moving laterally, escalating
privileges — instead of expanding the whole chain in parallel and getting lost.

### 3. It reasons over two graphs

| Graph | Scope | Nodes | What it answers |
| --- | --- | --- | --- |
| **Exploration graph** | Per task | `goal`, `intent`, `fact`, `finding`, `hint` | *Which direction came from which facts, and what did it produce?* |
| **Asset graph** | Global, shared | `root_domain`, `subdomain`, `ip`, `service`, `app`, `endpoint` | *What are the targets, and who owns them?* |

The two are linked by **anchors** (`exploration_anchors`): every intent, fact
and finding is attached to the concrete assets it concerns. That is what makes
the **asset test coverage** and the **coverage graph** possible — you can look
at the assets an exploration direction attacks, and look up from an asset which
intents tested it and what came out of it. The asset hierarchy and the
deduplication keys are computed by the program; the agents only submit raw
information.

### 4. It runs real tools, inside a real isolation boundary

Workers do not simulate anything. They run **Bash**, **HTTP tools** and the
**Kali toolchain** against the target — and they run them inside a **non-root
sandbox container** (optionally with gVisor kernel-level isolation), with
cgroup memory and process caps and `no-new-privileges`. The recording proxy
**MITMs the traffic with a CA**, so every request and response is captured and
attributable; the transparent gateway additionally funnels the sandbox's raw
TCP/UDP/DNS.

### 5. It proves what it found

A finding is not a claim, it is a **record with evidence**: the command output
and the exact traffic that supports it, bound to the finding with
`bind_finding_traffic`. The evidence carries a **version**, so a report can
never silently outlive the traffic it was based on.

A separate **retest** role re-runs the verification from the finding detail
page and saves an independent conclusion, so "is it really fixed?" is answered
by a fresh check rather than by hope.

### 6. It merges the noise into one report

The Reporter decides — with the help of the AI, using the target, the interface
parameters, the privilege boundary, the root cause and the verification
evidence — whether several records describe **the same actual flaw**. The same
name or the same class is never enough on its own. The original reports are
**never overwritten**; a merge can be undone, and a folder dissolves when it
drops below two members.

### 7. It keeps you in the loop — and keeps working when you are not

- The **approval gate** intercepts dangerous calls and asks for a human
  decision, with the full call detail one click away.
- You can **steer a running worker** (`steer_work`: "stop going in that
  direction, focus on this one") or stop it (`kill_work`), and you can drop a
  **strategic hint** that the planner reads on its next round.
- **Schedules** run the platform unattended on a timetable.
- **Notifications** go out over six channel types (DingTalk, Feishu, WeCom,
  Telegram, e-mail, webhook) when a finding is confirmed or a status changes.
- An **MCP endpoint** lets external agents list the tasks, read the findings
  and spawn or control work of their own.

### The roles that do it

| Role | What it owns |
| --- | --- |
| `goals` | Decomposes the objective into sub-goals; extracts the constraints and the scope |
| `planner` | The only producer of intents; reads the state, decides what is still unexplored |
| `worker` | Claims one intent, executes it with real tools, writes the results back, stops |
| `mainagent` | The human interface: turns the operator's intent into a hint or a high-priority intent |
| `auto` | Platform operations: manages tasks and assets, creates and edits skills, tools and MCP servers |
| `asset_mapper` | Read-only: maps the relations between public, boundary and internal assets from real data |
| `pentest` | The solo agent: reconnaissance → attack surface → exploitation → verification → wrap-up, by itself |
| `reporter` | Merges duplicate findings and authors the detailed Markdown report |
| `retester` | Re-verifies a finding from the finding detail page and saves an independent conclusion |

---

## Table of contents

1. [Requirements](#1-requirements)
2. [Quick start](#2-quick-start)
3. [Installation](#3-installation)
4. [Building](#4-building)
5. [Configuration](#5-configuration)
6. [Upgrading](#6-upgrading)
7. [Backup & restore](#7-backup--restore)
8. [Running as a service](#8-running-as-a-service)
9. [Reverse proxy (HTTPS)](#9-reverse-proxy-https)
10. [HTTP Basic Auth](#10-http-basic-auth)
11. [MCP server](#11-mcp-server)
12. [Development](#12-development)
13. [Troubleshooting](#13-troubleshooting)
14. [Security notes](#14-security-notes)
15. [License & disclaimer](#15-license--disclaimer)

---

## 1. Requirements

### Docker deployment (recommended)

| Requirement | Version | Notes |
| --- | --- | --- |
| Docker Engine | 24+ | With the Compose v2 plugin (`docker compose version`) |
| Docker Compose | v2 | `docker-compose.yml` uses the v2 schema |
| Host memory | 4 GiB+ | The control plane alone defaults to a 4 GiB cap |
| Host ports | `8787`, `8788` | UI/API and the traffic recording proxy |
| PostgreSQL | 16 | Started automatically by Compose |
| `x86_64` or `arm64` | — | Linux, macOS (Docker Desktop) and Windows (WSL2) |

Everything else — the sandbox image, the transparent gateway image and the
Kali-based toolchain — is pulled automatically.

### Local (non-Docker) deployment

| Requirement | Version | Notes |
| --- | --- | --- |
| Go | 1.26.10+ | `go.mod` pins the toolchain version |
| Node.js | 22+ | Only needed to build the frontend; not needed to run a release binary |
| PostgreSQL | 14+ | The control plane requires PostgreSQL, SQLite alone is not enough |
| `git`, `curl`, `unzip`/`tar` | — | For the install and update scripts |
| A supported target toolchain | — | `nmap`, `curl`, `python3`, … for the agents to drive |

---

## 2. Quick start

```bash
git clone https://github.com/ibsoft/ARTEX.git ARTEX-InsBhrs
cd ARTEX-InsBhrs
./install.sh --docker --yes
```

Open **http://localhost:8787**. The first visit redirects to `/setup`, where
you set the administrator password.

`install.sh` generates `POSTGRES_PASSWORD`, `ARTEX_INSBHRS_GATEWAY_TOKEN` and
`ARTEX_INSBHRS_DOCKER_PROXY_TOKEN` for you and fills in
`ARTEX_INSBHRS_HOST_DATA_DIR`.

---

## 3. Installation

Five options are available. **Option 1 (the install script) is the recommended
path for most people**; option 2 is the same thing done by hand; options 3–5
are for air-gapped hosts, CI and people who want to own the build.

### 3.1 Option 1 — One-click install script

```bash
git clone https://github.com/ibsoft/ARTEX.git ARTEX-InsBhrs
cd ARTEX-InsBhrs
./install.sh
```

The script detects Docker (and offers to install it on Linux), then asks which
deployment mode to use:

- **① Docker deployment** (recommended) — brings up `docker-compose.yml`:
  `postgres` + `docker-socket-proxy` + `postgres-roles` + `artex-insbhrs-perms` +
  `artex-insbhrs` + `artex-insbhrs-gateway`, plus the `artex-insbhrs-internal`
  and `artex-insbhrs-sandbox` networks. Sandbox task containers are spawned
  dynamically as non-root containers on the sandbox bridge.
- **② Local build** — pick the database (connect to an existing one, or start
  one with Docker), generate `config.json`, compile the single binary with the
  embedded frontend and start it.

#### Install script options

| Option | Description |
| --- | --- |
| `--docker` | Deploy with Docker Compose (skip the interactive question) |
| `--local` | Build and run locally with Go (skip the interactive question) |
| `--tag <TAG>` | Target image tag, e.g. `v0.3.34` or `latest` |
| `--skip-pull` | Do not pull images (use locally built ones) |
| `-y`, `--yes` | Non-interactive mode; use the default answers |
| `-h`, `--help` | Show the help |

```bash
./install.sh --docker --yes                              # fully non-interactive
./install.sh --docker --tag v0.3.34 --yes                # pinned image tag
./install.sh --local                                      # build from source
ARTEX_INSBHRS_SKIP_PULL=1 ./install.sh --docker --yes    # use local images
```

### 3.2 Option 2 — Docker Compose (manual)

```bash
git clone https://github.com/ibsoft/ARTEX.git ARTEX-InsBhrs
cd ARTEX-InsBhrs
cp .env.example .env
$EDITOR .env          # set POSTGRES_PASSWORD, ARTEX_INSBHRS_HOST_DATA_DIR, ARTEX_INSBHRS_GATEWAY_TOKEN
docker compose up -d
docker compose logs -f artex-insbhrs
# → http://localhost:8787
```

#### Compose services

| Service | Image | Role |
| --- | --- | --- |
| `postgres` | `postgres:16-alpine` | Control-plane database, published on `5432` |
| `postgres-roles` | `postgres:16-alpine` | Creates the non-superuser app account and moves the table ownership to it |
| `docker-socket-proxy` | `tecnativa/docker-socket-proxy` | Socket proxy that only exposes the read-only endpoints the platform needs |
| `artex-insbhrs-perms` | control-plane image | One-shot service that fixes the ownership of the mounted data directory |
| `artex-insbhrs` | `ibsoft/artex-insbhrs:<tag>` | The console, the API and the recording proxy |
| `artex-insbhrs-gateway` | `ibsoft/artex-insbhrs-gateway:<tag>` | TUN/netstack transparent gateway for the raw sandbox traffic |

Networks: `artex-insbhrs-internal` (the fixed-name internal network that always
sorts first, so Docker publishes `8787`/`8788` on the control plane and not on
the sandbox bridge) and `artex-insbhrs-sandbox` (the sandbox bridge).
Volumes: `pgdata` (the PostgreSQL data directory).

Published ports: `8787:8787` (console + API) and `8788:8788` (recording proxy).

> **The images have to exist under your own Docker Hub namespace.** The defaults
> above point at `ibsoft/…` — the namespace this repository is published from.
> Until the images are pushed (the release pipeline does that, using the
> `ARTEX_INSBHRS_DOCKER_IMAGE` Actions variable as `<dockerhub-user>/<image>`),
> either publish them under those names or override the three variables in
> `.env` with the namespace you actually use. The three image names are
> independent: the control plane, the gateway and the sandbox are separate
> repositories.

#### Common Compose commands

```bash
docker compose up -d                       # start
docker compose logs -f artex-insbhrs       # follow the logs
docker compose restart artex-insbhrs       # restart the control plane
docker compose down                         # stop (keeps the pgdata volume)
docker compose down -v                      # stop and delete the database volume
docker compose pull && docker compose up -d # pull new images and recreate
```

#### `.env` reference

`ARTEX_INSBHRS_*` names are the current names of the platform settings; see
[Configuration](#5-configuration) for the full list.

| Variable | Default | Description |
| --- | --- | --- |
| `ARTEX_INSBHRS_IMAGE` | `ibsoft/artex-insbhrs` | Control-plane image |
| `ARTEX_INSBHRS_TAG` | `latest` | Tag of the control-plane image |
| `ARTEX_INSBHRS_GATEWAY_IMAGE` | `ibsoft/artex-insbhrs-gateway` | Transparent gateway image |
| `ARTEX_INSBHRS_SANDBOX_IMAGE` | `ibsoft/artex-insbhrs-sandbox:latest` | Sandbox task image |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | `artex-insbhrs` / — / `artex-insbhrs` | Superuser of the PostgreSQL instance |
| `ARTEX_INSBHRS_PG_APP_USER` | `artex_insbhrs_app` | Non-superuser account the control plane connects with; **must differ from `POSTGRES_USER`** |
| `ARTEX_INSBHRS_PG_APP_PASSWORD` | *(generated)* | Password of the application account |
| `ARTEX_INSBHRS_RUN_AS` | `1000:1000` | Runtime UID:GID of the control-plane container |
| `ARTEX_INSBHRS_SANDBOX_USER` | `1000:1000` | UID:GID of the sandbox containers; must match `ARTEX_INSBHRS_RUN_AS` |
| `ARTEX_INSBHRS_HOST_DATA_DIR` | — | **Required**: absolute host path of the `./data` directory |
| `ARTEX_INSBHRS_GATEWAY_TOKEN` | *(generated)* | Shared secret between the control plane and the gateway |
| `ARTEX_INSBHRS_DOCKER_PROXY_TOKEN` | *(generated)* | Shared secret between the control plane and the socket proxy |
| `ARTEX_INSBHRS_MEMORY_LIMIT` | `4g` | `mem_limit` **and** `memswap_limit` of the control plane |
| `ARTEX_INSBHRS_PIDS_LIMIT` | `512` | Process/thread cap of the control plane |
| `ARTEX_INSBHRS_TOOL_MEMORY_LIMIT_MB` | `2048` | Memory cap of a single Bash/command/script tool (`0` disables it) |
| `ARTEX_INSBHRS_TOOL_TIMEOUT_S` | `120` | Default timeout of a Bash/command/script tool |
| `ARTEX_INSBHRS_TOOL_PIDS_LIMIT` | `256` | Process cap of a single command (`0` disables it) |
| `ARTEX_INSBHRS_SANDBOX_MODE` | `docker` | `docker` or `local` (for hosts without Docker) |
| `ARTEX_INSBHRS_SANDBOX_NETWORK` | `artex-insbhrs-sandbox` | Sandbox bridge; must sort **after** `artex-insbhrs-internal` |
| `ARTEX_INSBHRS_SANDBOX_RUNTIME` | *(empty)* | Empty = `runc`; set `runsc` for gVisor kernel-level isolation |
| `ARTEX_INSBHRS_SANDBOX_MEMORY_MB` | `2048` | Memory cap per sandbox container |
| `ARTEX_INSBHRS_SANDBOX_CPUS` | `2` | CPU cap per sandbox container |
| `ARTEX_INSBHRS_SANDBOX_PIDS_LIMIT` | `256` | Process cap per sandbox container |
| `ARTEX_INSBHRS_SANDBOX_SHM_MB` | `512` | `/dev/shm` size per sandbox container |
| `ARTEX_INSBHRS_SANDBOX_AUTO_STOP` | `true` | Stop idle sandbox containers automatically |
| `ARTEX_INSBHRS_SANDBOX_SESSION_IDLE_MIN` | `20` | Minutes of inactivity before a sandbox container is stopped |
| `ARTEX_INSBHRS_SANDBOX_ALLOW_NET_RAW` | `true` | Allow `nmap`/`nping`/`ping` inside the sandbox to do SYN/UDP/ICMP probes |
| `ARTEX_INSBHRS_SANDBOX_TRANSPARENT` | `true` | Funnel all raw TCP/UDP/DNS of the sandbox through the gateway |
| `ARTEX_INSBHRS_SANDBOX_DNS` | *(empty)* | Override the sandbox DNS; empty uses the bridge gateway IP |
| `ARTEX_INSBHRS_PROXY_BLOCK_PRIVATE` | `false` | Also block private ranges in the recording proxy (keep `false` for internal testing) |
| `ARTEX_INSBHRS_PROXY_PROTECT_IPS` | *(empty)* | Host LAN IPs whose `8787`/`8788` are rejected by the proxy |
| `ARTEX_INSBHRS_HTTP_USER_AGENT` | *(empty)* | Fixed HTTP User-Agent; empty picks a random browser sample |
| `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` / `GEMINI_API_KEY` | *(empty)* | LLM credentials; can also be set in the UI |
| `ARTEX_INSBHRS_LLM_PROVIDER` / `_MODEL` / `_BASE_URL` / `_PROXY` | *(empty)* | Optional LLM defaults |

#### Memory and process protection

- The `artex-insbhrs` container defaults to **4 GiB of memory and 512
  processes/threads**, with container swap disabled; PostgreSQL is not bound by
  these limits. On a 4 GiB / 8 GiB VPS, lower `ARTEX_INSBHRS_MEMORY_LIMIT` to
  leave headroom for the host and the database. After editing `.env` run
  `docker compose up -d artex-insbhrs` — a hot binary update alone does not
  change the container limits.
- Foreground/background Bash, custom commands and Python scripts default to
  **2048 MiB** and a **120 second** timeout. An explicit `timeout_ms` is capped
  at 600 seconds. Adjust them with `ARTEX_INSBHRS_TOOL_MEMORY_LIMIT_MB` and
  `ARTEX_INSBHRS_TOOL_TIMEOUT_S`.
- Enforcement uses a delegatable Linux **cgroup v2**; where the cgroup is not
  writable (ordinary Docker), a process-tree RSS + swap sampling acts as a
  fallback. The sampling is not a hard cap, so some spikes are only caught by
  the container limit. Windows does not support per-command memory sampling.
- The startup log and the `limits` field of `GET /api/system/metrics` report
  the tool limits and the enforcement mode.

### 3.3 Option 3 — Prebuilt binaries

Download the archive for your platform from the
[Releases](https://github.com/ibsoft/ARTEX/releases) page, verify it against
`SHA256SUMS`, and unpack it. You get `artex-insbhrs` + `start.sh`
(`start.bat` on Windows) + `skills/` + `config.example.json`.

| Platform | Asset |
| --- | --- |
| Linux x86_64 | `linux-amd64` |
| Linux ARM64 (incl. ARM64 Kali) | `linux-arm64` |
| macOS x86_64 | `darwin-amd64` |
| macOS Apple Silicon | `darwin-arm64` |
| Windows x86_64 | `windows-amd64` |

```bash
unzip artex-insbhrs-<version>-linux-amd64.zip
cd artex-insbhrs-<version>-linux-amd64
cp config.example.json config.json    # fill in the database connection
./start.sh                            # → http://localhost:8787
```

> **Use `start.sh` / `start.bat`, not the binary directly.** The supervisor
> script inspects the exit code after the program exits and decides whether to
> start it again: `0` = the user stopped it, `75` = the program asked for a
> restart (the UI triggered a one-click update or rollback) → restart
> immediately, anything else = a crash → restart after a 1→2→4…60 second
> backoff. The [one-click in-app update](#6-upgrading) depends on it: the
> updated binary is swapped in and then started again by the supervisor.
> Verification and swapping live in Go (the `selfupdate` package) and happen at
> startup, so the script itself never has to touch a binary.
>
> Background daemon: `nohup ./start.sh >artex-insbhrs.log 2>&1 &`.

### 3.4 Option 4 — Build a single binary from source

```bash
# 1) Export the static frontend
cd web && npm ci && npm run build:static && cd ..

# 2) Create the embed directory and copy the exported assets into it
mkdir -p server/webui/dist
cp -r web/out/. server/webui/dist

# 3) Build the binary (only -tags embedui embeds the frontend)
CGO_ENABLED=0 go build -tags embedui -o artex-insbhrs ./cmd/artex-insbhrs

# 4) Run it
./start.sh
```

If you do not need the embedded UI (for example during frontend development)
you can skip steps 1–2 and build without the tag:

```bash
CGO_ENABLED=0 go build -o artex-insbhrs ./cmd/artex-insbhrs
```

The build needs a PostgreSQL DSN; either export `ARTEX_INSBHRS_PG_DSN` or
provide `config.json` (see [Configuration](#5-configuration)).

### 3.5 Option 5 — Local deployment without Docker

```bash
# 1) PostgreSQL
docker run -d --name artex-insbhrs-pg -p 5432:5432 \
  -e POSTGRES_USER=artex-insbhrs -e POSTGRES_PASSWORD=yourpass \
  -e POSTGRES_DB=artex-insbhrs postgres:16-alpine

# 2) Configuration
cp config.example.json config.json
$EDITOR config.json      # set the database host/port/user/password/dbname

# 3) Build and start
CGO_ENABLED=0 go build -tags embedui -o artex-insbhrs ./cmd/artex-insbhrs
./start.sh
```

With `ARTEX_INSBHRS_SANDBOX_MODE=local` the tools run directly on the host
instead of inside a sandbox container. That is convenient but it gives up the
isolation boundary — use it only on a disposable machine.

### 3.6 Windows

```bat
git clone https://github.com/ibsoft/ARTEX.git ARTEX-InsBhrs
cd ARTEX-InsBhrs
start.bat
```

`start.bat` is the supervisor counterpart of `start.sh`; it takes the same
arguments and passes them through to `artex-insbhrs`. The Docker deployment is
the recommended one on Windows (WSL2).

### 3.7 Resetting the administrator password

The login user name is always `artex-insbhrs`; the password is stored as a
bcrypt hash under the `auth.password_hash` setting.

```bash
./reset-password.sh                       # local psql, interactive
./reset-password.sh -p 'NewPass!'         # with an explicit new password
./reset-password.sh --dsn postgres://u:p@h:5432/artex-insbhrs
./reset-password.sh -H 127.0.0.1 -P 5433 -U artex-insbhrs -W pass -d artex-insbhrs
./reset-password.sh -m docker             # run psql inside the postgres container
./reset-password.sh -m docker -c pg-container --exec docker
```

| Flag | Description |
| --- | --- |
| `-m`, `--mode` | `local` (default) or `docker` |
| `-H`, `--host` | Database host |
| `-P`, `--port` | Database port |
| `-U`, `--user` | Database user |
| `-W`, `--db-password` | Database password |
| `-d`, `--dbname` | Database name |
| `-c`, `--container` | Container name (docker mode) |
| `--exec` | `docker` or `podman` |
| `--dsn` | Full DSN (overrides the individual fields) |
| `-p`, `--new-password` | The new password |
| `-y`, `--yes` | Non-interactive |

---

## 4. Building

### 4.1 `build.sh` — the release builder

`build.sh` builds the frontend, embeds it, cross-compiles the binary and
packages the release archives.

```bash
./build.sh                          # build for the current OS/ARCH
./build.sh --target linux/amd64     # build for one target
./build.sh --release                # build and package every supported target
./build.sh --help
```

| Option | Description |
| --- | --- |
| `--release` | Build the amd64/arm64 targets for Linux, macOS and Windows and create the zip archives |
| `--target OS/ARCH` | Build a single target, e.g. `windows/amd64` |
| `--upx` | Require UPX binary compression (may be incompatible with some Linux kernels or virtualization environments) |
| `--no-compress` | Skip UPX; use Go linker stripping and zip compression only |
| `--help` | Show the help |

| Environment variable | Default | Description |
| --- | --- | --- |
| `ARTEX_INSBHRS_TARGET_OS` | current | Target OS in single-target mode |
| `ARTEX_INSBHRS_TARGET_ARCH` | current | Target architecture in single-target mode |
| `ARTEX_INSBHRS_TARGETS` | `linux/amd64,linux/arm64,darwin/amd64,darwin/arm64,windows/amd64` | Comma-separated target list in multi-target mode |
| `ARTEX_INSBHRS_BUILD_VERSION` | `v0.3.3` | Version embedded in the binary and in the archive name |
| `ARTEX_INSBHRS_OUTPUT` | — | Explicit binary path in single-target mode |
| `ARTEX_INSBHRS_OUTPUT_DIR` | `dist` | Directory for the default binary paths |
| `ARTEX_INSBHRS_PACKAGE` | `0` | `1` creates a zip archive per target |
| `ARTEX_INSBHRS_PACKAGE_DIR` | `dist` | Directory for the release archives |
| `ARTEX_INSBHRS_COMPRESS` | `off` | UPX mode: `off`, `auto` or `required` |
| `ARTEX_INSBHRS_UPX_ARGS` | `--best --lzma` | Arguments passed to UPX |
| `ARTEX_INSBHRS_SKIP_FRONTEND` | `0` | Reuse `server/webui/dist` (for CI artifact builds) |
| `ARTEX_INSBHRS_SKIP_NPM_CI` | `0` | Skip `npm ci` while rebuilding the frontend |
| `ARTEX_INSBHRS_GOSUMDB` | `sum.golang.org` | Go checksum database |

```bash
# Every supported target
./build.sh --release
# Output: dist/artex-insbhrs-<version>-linux-amd64.zip, …-darwin-arm64.zip, …-windows-amd64.zip

# A custom target set
ARTEX_INSBHRS_TARGETS=linux/amd64,windows/amd64 ./build.sh --release

# A single target with UPX compression
./build.sh --target linux/amd64 --upx
```

### 4.2 Building the frontend

```bash
cd web
npm ci
npm run build:static     # static export into web/out
```

| Script | Description |
| --- | --- |
| `npm run dev` | Development server with hot reload, proxying `/api` to the Go backend on `:8787` |
| `npm run build` | Standard Next.js build |
| `npm run build:static` | Static export (`NEXT_EXPORT=1`) into `web/out` — this is what the embedded binary ships |
| `npm run lint` / `npm run check` | Biome lint / check |
| `npm run test:i18n` | The i18n test suites |

### 4.3 Reproducible builds

Next.js generates a random `BUILD_ID` on every build and writes it into
`index.html`, the RSC payload and 300+ other artifacts, so two builds of the
same source produce different binaries. The default `BUILD_ID` is the short hash
of the current commit: rebuilding the same commit is byte-for-byte identical
and two different commits never share an artifact directory.

```bash
# Override it explicitly (letters, digits, dot, underscore and hyphen only)
ARTEX_INSBHRS_BUILD_ID=my-build-1 npm run build:static
```

A source archive without a `.git` falls back to `artex-insbhrs`.

### 4.4 Go toolchain

```bash
go build ./...          # compile every package
go vet ./...            # static checks
go test ./...           # the full test suite
```

`go test ./server/...` needs a reachable PostgreSQL instance; without
`ARTEX_INSBHRS_PG_DSN` those tests fail with
`no database configuration found` — that is an environment limitation, not a
code failure.

### 4.5 The sandbox image and its toolchain

The worker sandbox image (`Dockerfile.sandbox`) carries the toolchain the
skills call by name, so an agent can run the documented command instead of
finding that the binary is missing.

```bash
docker build -f Dockerfile.sandbox -t ibsoft/artex-insbhrs-sandbox:latest .
```

| File | What it does |
| --- | --- |
| `Dockerfile.sandbox` | The image: the base packages, the pip and the gem dependencies, the browser and the toolchain |
| `scripts/sandbox-toolchain.sh` | Installs and pins the release binaries, the Go tools and the source-tree tools; writes the resolved versions to `/opt/artex-tools/VERSIONS.txt` |
| `scripts/verify-sandbox-tools.sh` | Runs every tool inside the image and reports the ones that are missing |

Inside the image:

| Path | Contents |
| --- | --- |
| `/opt/artex-tools/VERSIONS.txt` | The resolved version of every installed tool |
| `/opt/artex-tools/MISSING.txt` | The tools that could not be installed (empty when everything worked) |
| `/opt/artex-tools/UNAVAILABLE.txt` | The tools that cannot be obtained from a build host, with the reason |
| `/opt/artex-tools/SKILLS.txt` | The version of the skill set the toolchain was verified against |
| `/opt/nuclei-templates` | The pinned offline nuclei template set (`NUCLEI_TEMPLATES_DIR`) |

A download that fails does not break the build: the tool is recorded in
`MISSING.txt` and the build continues.

| Build argument / variable | Default | Description |
| --- | --- | --- |
| `SANDBOX_TOOLCHAIN_STRICT` | `0` | `1` turns a missing tool into a build failure |
| `SANDBOX_TOOLCHAIN_GHIDRA` | `0` | `1` bakes the Ghidra headless analyzer into the image (about 400 MB) |

#### Adding a tool

1. Add the pinned release asset to `RELEASE_TOOLS` in
   `scripts/sandbox-toolchain.sh`. The format is `repo|tag|asset|binary`:

   ```bash
   owner/repo|v1.2.3|asset_linux_amd64.zip|binary-name
   ```

   A Go tool that publishes no release binary goes into `GO_TOOLS` as
   `module@version|binary-name`; a tool that comes from a source tree is
   installed in the block below `# --- the tools that are installed from a
   source tree ---`. In every case the binary has to end up in
   `/usr/local/bin`, because that is the `PATH` of the non-root sandbox user.
2. Add the tool and its check to `scripts/verify-sandbox-tools.sh`. The check
   is the argument the tool prints its version with:

   ```bash
   binary-name|--version
   ```

3. Rebuild the image and run the verification:

   ```bash
   docker build -f Dockerfile.sandbox -t artex-sandbox:check .
   docker run --rm -v "$PWD/scripts/verify-sandbox-tools.sh:/verify.sh:ro" \
     artex-sandbox:check bash /verify.sh
   ```

4. Call the tool by the same name in the skill that uses it, so the agent does
   not have to guess the binary name.

### 4.6 Release and tag scheme

| Name | Scheme | Example | Purpose |
| --- | --- | --- | --- |
| Release tag | `v0.3.x` | `v0.3.44` | A published release. The archives and the three images carry this tag. |
| Development branch | `v_3.0.x` | `v_3.0.52` | The line the next release is cut from. |

The release archives are named `artex-insbhrs-<version>-<os>-<arch>.zip` —
**without** the `v` of the tag (`artex-insbhrs-0.3.44-linux-amd64.zip`). The
three images are `ibsoft/artex-insbhrs`, `ibsoft/artex-insbhrs-gateway` and
`ibsoft/artex-insbhrs-sandbox`, tagged with the release tag (`v0.3.44`).

```bash
# 1. The changelog entry: a new "## [0.3.44] - <date>" section in CHANGELOG.md

# 2. The commit and the tag
git commit -am "release: v0.3.44"
git tag -a v0.3.44 -m "v0.3.44"
git push origin v_3.0.52 v0.3.44

# 3. The archives and the checksum file (the version comes from the tag)
ARTEX_INSBHRS_BUILD_VERSION=0.3.44 ./build.sh --release
#    → dist/artex-insbhrs-0.3.44-<os>-<arch>.zip and dist/SHA256SUMS

# 4. The three images
docker build -t ibsoft/artex-insbhrs:v0.3.44 .
docker build -f Dockerfile.gateway -t ibsoft/artex-insbhrs-gateway:v0.3.44 .
docker build -f Dockerfile.sandbox -t ibsoft/artex-insbhrs-sandbox:v0.3.44 .
docker push ibsoft/artex-insbhrs:v0.3.44
docker push ibsoft/artex-insbhrs-gateway:v0.3.44
docker push ibsoft/artex-insbhrs-sandbox:v0.3.44

# 5. The release assets
gh release create v0.3.44 dist/artex-insbhrs-0.3.44-*.zip dist/SHA256SUMS
```

> The in-app update looks the asset up under exactly the name
> `artex-insbhrs-<version>-<os>-<arch>.zip`, and the archive of the release
> must carry the `skills/` directory — the sandbox image is not enough on its
> own.

---

## 5. Configuration

### 5.1 `config.json`

Copy `config.example.json` to `config.json` in the project root, or point
`ARTEX_INSBHRS_CONFIG` at another path. The file only carries the database
connection and the skills directory — everything else is an environment
variable or a setting in the UI.

```json
{
  "database": {
    "host": "127.0.0.1",
    "port": 5432,
    "user": "artex-insbhrs",
    "password": "yourpass",
    "dbname": "artex-insbhrs",
    "sslmode": "disable"
  },
  "skill_dir": "/opt/artex-insbhrs/skills"
}
```

Or use a single DSN instead of the individual fields:

```json
{
  "database": {
    "dsn": "postgres://user:pass@db.example.com:5432/artex-insbhrs?sslmode=require"
  }
}
```

Priority: `ARTEX_INSBHRS_PG_DSN` environment variable → the `database` entry of
`config.json`. The individual fields are ignored when `dsn` is not empty.

### 5.2 Environment variables

| Variable | Description |
| --- | --- |
| `ARTEX_INSBHRS_CONFIG` | Path of the configuration file (default `config.json`) |
| `ARTEX_INSBHRS_PG_DSN` | PostgreSQL DSN; overrides `config.json` |
| `ARTEX_INSBHRS_SKILL_DIR` | Root of the skills; overrides `config.json` |
| `ARTEX_INSBHRS_HOST_DATA_DIR` | Absolute host path of the data directory (Docker) |
| `ARTEX_INSBHRS_SANDBOX_MODE` | `docker` or `local` |
| `ARTEX_INSBHRS_SANDBOX_NETWORK` / `_IMAGE` / `_RUNTIME` / `_DNS` | Sandbox bridge, image, runtime and DNS |
| `ARTEX_INSBHRS_SANDBOX_USER` | UID:GID of the sandbox containers |
| `ARTEX_INSBHRS_SANDBOX_ALLOW_NET_RAW` | Allow raw SYN/UDP/ICMP probes inside the sandbox |
| `ARTEX_INSBHRS_SANDBOX_TRANSPARENT` | Route the raw sandbox traffic through the gateway |
| `ARTEX_INSBHRS_SANDBOX_MEMORY_MB` / `_CPUS` / `_PIDS_LIMIT` / `_SHM_MB` | Per-sandbox-container limits |
| `ARTEX_INSBHRS_SANDBOX_AUTO_STOP` / `_SESSION_IDLE_MIN` | Idle shutdown policy |
| `ARTEX_INSBHRS_MEMORY_LIMIT` / `_PIDS_LIMIT` | Control-plane container limits |
| `ARTEX_INSBHRS_TOOL_MEMORY_LIMIT_MB` / `_TOOL_TIMEOUT_S` / `_TOOL_PIDS_LIMIT` | Per-command tool limits |
| `ARTEX_INSBHRS_TOOL_CGROUP_PARENT` | Parent cgroup for the delegated tool sub-groups |
| `ARTEX_INSBHRS_GATEWAY_TOKEN` | Shared secret with the transparent gateway |
| `ARTEX_INSBHRS_DOCKER_PROXY_TOKEN` | Shared secret with the socket proxy |
| `ARTEX_INSBHRS_PROXY_BLOCK_PRIVATE` | Block private ranges in the recording proxy |
| `ARTEX_INSBHRS_PROXY_PROTECT_IPS` | LAN addresses whose proxy ports are rejected |
| `ARTEX_INSBHRS_HTTP_USER_AGENT` | Fixed HTTP User-Agent |
| `ARTEX_INSBHRS_LLM_PROVIDER` / `_MODEL` / `_BASE_URL` / `_PROXY` | LLM defaults |
| `ARTEX_INSBHRS_TAG` / `_RELEASE` / `_BUILD_VERSION` / `_BUILD_ID` | Release and build metadata |
| `ARTEX_INSBHRS_SKIP_PULL` / `_SKIP_FRONTEND` / `_SKIP_NPM_CI` / `_SKIP_GIT_PULL` | Build and deploy switches |
| `ARTEX_INSBHRS_NONINTERACTIVE` | Never prompt (used by the scripts' `-y` flag) |
| `ARTEX_INSBHRS_LANG` | `en` or `zh` — the language of the shell script output |
| `ARTEX_INSBHRS_API` | `http://localhost:8787` — the Go backend the **development** frontend proxies `/api` to |
| `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` / `GEMINI_API_KEY` | LLM credentials |
| `NEXT_PUBLIC_SSE_BASE` | Build-time only: a different origin for the event stream |

### 5.3 Command-line flags

`start.sh` forwards its arguments verbatim to the binary.

| Flag | Default | Description |
| --- | --- | --- |
| `-addr` | `:8787` | HTTP listen address of the UI, the API and the event stream |
| `-data` | `data/` next to the executable | Data directory for the SQLite stores |
| `-proxy` | `127.0.0.1:8788` | Traffic recording proxy address; empty disables it |

```bash
./start.sh -addr :9000 -proxy :9001
```

### 5.4 Settings in the UI

| Page | What it configures |
| --- | --- |
| **System & Account** | Administrator account, MCP server, HTTP Basic Auth |
| **LLM** | Providers, models, API keys, the retry and backoff policy |
| **Agents** | Built-in and custom agents, their prompts, tools and triggers |
| **Sandbox** | Isolation mode, image, runtime, per-container limits |
| **Proxy** | Egress proxy pool, rotation strategy, health checks |
| **Network** | The recording proxy, the SSRF protection, the egress blacklist |
| **Version & Updates** | The update channel, the one-click update, the rollback snapshots |
| **Task Intelligence** | Credential and sensitive-data collection for the agents |

The number of concurrent work agents per task is set under **System Settings**
(default `3`).

---

## 6. Upgrading

### 6.1 Option 1 — One-click in-app update

The **Version & Updates** page checks the release feed, downloads the platform
package, verifies `SHA256SUMS`, smoke-tests the new binary with `-h`, stages
`artex-insbhrs.new` and asks the supervisor to restart. The UI waits for the
new version and refreshes itself.

- **Safe on failure**: a checksum or smoke-test failure discards the staged
  file and keeps running the current version.
- **Automatic rollback**: if the new binary crashes 3 times in a row at
  startup, the previous binary (`artex-insbhrs.old`) is restored automatically.
- **Rollback button**: the previous binary is kept and can be restored from the
  UI. Database schema changes are **not** rolled back.
- **Docker**: the in-app update only replaces the control-plane binary; it does
  not update the gateway or sandbox images. Recreating the containers restores
  the image version — use `./update.sh` for a full-stack upgrade.

> **The update channel is a build-time constant, not a setting.** The release
> source is `selfupdate/github.go`:
>
> ```go
> // Repo is the release source. It is hard-coded instead of being a setting
> // because a configurable update source is a remote code execution channel for
> // anyone who can change the configuration, and a penetration testing
> // platform must not offer that hole.
> const Repo = "ibsoft/ARTEX"
> ```
>
> The updater downloads `<asset-name>` from that repository's latest formal
> release, where the asset name is `artex-insbhrs-<version>-<os>-<arch>.zip`
> (the same name `build.sh --release` produces). Publish the archives under
> exactly those names, or the in-app update cannot find an asset. A build whose
> `ARTEX_INSBHRS_BUILD_VERSION` is not a published formal release disables the
> one-click update entirely and only the manual paths below work.

### 6.2 Option 2 — `update.sh`

```bash
./update.sh                          # interactive menu
./update.sh --upgrade                # upgrade the Docker deployment (creates a rollback snapshot)
./update.sh --rollback               # roll back to the latest snapshot
./update.sh --rollback <SNAPSHOT_ID>  # roll back to a specific snapshot
./update.sh --list-snapshots         # list the available snapshots
./update.sh --local                  # rebuild and update locally with Go
```

| Option | Description |
| --- | --- |
| `--tag <TAG>` | Target image tag, e.g. `v0.3.34` or `latest` |
| `--restore-db` | With `--rollback`, also restore the snapshot's PostgreSQL dump |
| `--no-db-backup` | Skip the `pg_dump` when creating a snapshot |
| `--skip-pull` | Skip pulling the Docker images |
| `--skip-git-pull` | Skip the `git pull` |
| `-y`, `--yes` | Non-interactive mode |
| `-h`, `--help` | Show the help |

The upgrade creates a snapshot (the running image IDs, the tags and a
`pg_dump` of the database) before it changes anything, so a rollback can
restore the exact previous state.

### 6.3 Option 3 — Docker Compose (manual)

```bash
docker compose pull
docker compose up -d --remove-orphans
```

The schema is applied idempotently on every startup (`ADD COLUMN` /
`CREATE INDEX IF NOT EXISTS`), so **no manual migration is needed**; the
`pgdata` volume, `./data` and `./skills` are preserved across the upgrade.
Backing up `./data` and PostgreSQL before upgrading is still recommended.

### 6.4 Option 4 — Prebuilt binaries

```bash
# Download and verify the new archive against SHA256SUMS first
unzip artex-insbhrs-<new-version>-linux-amd64.zip
cp -r <extracted-dir>/skills ./ && cp <extracted-dir>/artex-insbhrs ./
./start.sh
```

Keep `config.json` and `data/`; the database is migrated automatically on the
next start.

### 6.5 Option 5 — From source

```bash
git pull --ff-only
cd web && npm ci && npm run build:static && cd ..
mkdir -p server/webui/dist && cp -r web/out/. server/webui/dist
CGO_ENABLED=0 go build -tags embedui -o artex-insbhrs ./cmd/artex-insbhrs
./start.sh
```

### 6.6 Migrating an existing Docker deployment

```yaml
# docker-compose.override.yml
services:
  artex-insbhrs:
    image: <your-registry>/artex-insbhrs:<tag>
  artex-insbhrs-gateway:
    image: <your-registry>/artex-insbhrs-gateway:<tag>
```

```bash
docker compose up -d --force-recreate
```

The `pgdata` volume and the `./data` directory are reused, so the tasks and
findings survive the migration.

---

## 7. Backup & restore

### 7.1 From the UI

**System Settings → Backup** creates a download of the database, the skills and
the configuration, and restores a previously downloaded archive. The archive
carries a `manifest.json` with a format version and the checksum of every
entry; an unsupported version is rejected with a clear message.

### 7.2 From the shell

```bash
# Snapshot the database and the data directory
docker compose exec postgres pg_dump -U artex-insbhrs artex-insbhrs > backup.sql
tar czf data-backup.tar.gz data/ skills/

# Restore
docker compose exec -T postgres psql -U artex-insbhrs -d artex-insbhrs < backup.sql
tar xzf data-backup.tar.gz
docker compose restart artex-insbhrs
```

> **Back up the PostgreSQL volume and `./data` before every upgrade.** The
> schema is migrated forward automatically, but the one-click rollback does not
> revert the schema.

---

## 8. Running as a service

### 8.1 systemd (local deployment)

```ini
# /etc/systemd/system/artex-insbhrs.service
[Unit]
Description=ARTEX-InsBhrs
After=network-online.target postgresql.service
Wants=network-online.target

[Service]
Type=simple
User=artex-insbhrs
WorkingDirectory=/opt/artex-insbhrs
ExecStart=/opt/artex-insbhrs/start.sh
Environment=ARTEX_INSBHRS_PG_DSN=postgres://artex-insbhrs:yourpass@127.0.0.1:5432/artex-insbhrs?sslmode=disable
Restart=always
RestartSec=5
NoNewPrivileges=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now artex-insbhrs
sudo journalctl -u artex-insbhrs -f
```

### 8.2 Docker

`docker-compose.yml` already declares `restart: unless-stopped`; the services
come back automatically after a reboot.

---

## 9. Reverse proxy (HTTPS)

The UI and the API/SSE are served from the same port (default `:8787`) and the
live activity stream uses the **same origin**, so **`NEXT_PUBLIC_SSE_BASE` does
not need to be configured** — expose only port 443 publicly and keep 8787 on
the internal network.

Because SSE is a long-lived connection with continuous pushes, the reverse
proxy **must disable buffering**; otherwise the browser connects but never
receives the events.

```nginx
server {
    listen 443 ssl;
    server_name your.domain.com;
    # ssl_certificate / ssl_certificate_key ...

    location / {
        proxy_pass http://127.0.0.1:8787;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;

        # Essential for SSE: no buffering, long timeout, HTTP/1.1
        proxy_buffering off;
        proxy_cache off;
        proxy_read_timeout 3600s;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
    }

    # One-click backup / restore: allow large streaming uploads and downloads
    location /api/system/backup/ {
        proxy_pass http://127.0.0.1:8787;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;

        client_max_body_size 0;
        proxy_request_buffering off;
        proxy_buffering off;
        proxy_cache off;
        proxy_read_timeout 3600s;
        proxy_send_timeout 3600s;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
    }
}
```

> `NEXT_PUBLIC_SSE_BASE` is only needed when the event stream must use a
> different origin than the pages. It is frozen into the static bundle at build
> time and has **no effect at container runtime**.

---

## 10. HTTP Basic Auth

Under **System Settings → HTTP Basic Auth**, enter a dedicated user name and
password, enable **Enable access protection** and save. It is **disabled by
default** and takes effect immediately, without a restart.

- The password must be 8–72 bytes; the user name must not contain a colon.
- Visitors first complete the browser's native prompt and only then reach the
  ARTEX-InsBhrs login page. Web pages, static assets and the APIs are all
  protected — except `/mcp`, which bypasses Basic Auth entirely (see
  [MCP server](#11-mcp-server)).
- `GET /api/health` also requires Basic Auth and returns `401` when it is not
  authenticated; after passing it only returns `{"ok":true}`, exposing neither
  the application name nor the version. The version is served by
  `/api/version`, which requires the administrator JWT.
- The verification cookie is HttpOnly, valid for 12 hours and compatible with
  the existing JWT and SSE. Saving the configuration invalidates the
  verification cookies of the other browsers.
- The realm of an unauthenticated request is `Restricted`.
- Only the bcrypt hash is stored and the interface never echoes the password
  back. Leaving the password empty when saving means "do not modify".
- Use HTTPS for any public deployment.

If you forget the password, disable the protection directly in the database
and restart:

```sql
UPDATE settings
SET value = jsonb_set(value::jsonb, '{enabled}', 'false'::jsonb)::text,
    updated_at = now()
WHERE key = 'auth.http_basic';
```

---

## 11. MCP server

ARTEX-InsBhrs can expose an MCP endpoint so that external agents (personal
assistants, bots, …) can inspect the tasks and findings, create tasks and pause
or resume them.

> The **System → MCP** page manages the *external* MCP servers that the
> platform's own agents call. This section describes the endpoint ARTEX-InsBhrs
> *exposes*.

### Enabling and connecting

1. Enable the switch under **System Settings → System & Account → MCP Server**.
   It is off by default; while it is off `/mcp` returns 404.
2. Click **new token** and select the permission scopes. The token is shown once.
3. Configure it in your agent:

| Field | Value |
| --- | --- |
| URL | `https://<your-address>/mcp` |
| Transport | Streamable HTTP (stateless, `application/json` only — no SSE, no stdio) |
| Auth | Header `Authorization: Bearer artex_insbhrs_mcp_...` |

```bash
curl -s https://artex-insbhrs.example.com/mcp \
  -H 'Authorization: Bearer artex_insbhrs_mcp_xxx' -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

### Permission scopes

| Scope | Tools | Description |
| --- | --- | --- |
| `read` | `list_tasks` | List the tasks, filterable by `company_id`, `category_id`, `status` |
| `read` | `get_task` | The status, runtime, completed goals and findings of one task |
| `read` | `get_task_graph` | The overview of the exploration graph of the task |
| `read` | `list_task_findings` | The confirmed findings of the task |
| `read` | `list_companies` / `list_task_categories` / `list_llm_profiles` | The companies, categories and model configurations available when creating a task |
| `task:create` | `spawn_task` | Create and start a task |
| `task:control` | `pause_task` / `resume_task` / `add_task_hint` | Pause, resume or hint a task |

Never exposed: creating or modifying custom tools, MCP servers and skills,
reading or writing workspace files, the LLM keys and the system settings.

### Source allowlist and audit

The **source allowlist** of the MCP Server card accepts one IP or CIDR per
line; leaving it empty means the source is not restricted. The allowlist is
checked *before* the token. Behind a reverse proxy, enter the proxy address in
**trusted proxies** so that the real source is taken from `X-Forwarded-For`.

Every call is recorded — the token, the tool, the arguments, the outcome, the
source and the time, including the calls rejected for lack of permissions —
under **Call Audit** in the settings page (the most recent 20,000 entries).

---

## 12. Development

### 12.1 Local run

```bash
# Terminal 1 — the backend
CGO_ENABLED=0 go run ./cmd/artex-insbhrs -addr :8787 -proxy 127.0.0.1:8788

# Terminal 2 — the frontend with hot reload
cd web && npm ci && npm run dev
```

The development server proxies `/api` to `127.0.0.1:8787`.

### 12.2 Tests

```bash
go test ./...                       # the Go suites
cd web && npm run test:i18n         # the i18n suites
cd web && npx tsc --noEmit --incremental false
cd web && npm run build:static      # the production static export
```

The `server` package tests need a reachable PostgreSQL instance
(`ARTEX_INSBHRS_PG_DSN`); without one they fail with
`no database configuration found`, which is an environment limitation.

### 12.3 Layout

| Directory | Contents |
| --- | --- |
| `agent/` | The agent runtime: the tools, the prompts, the planner and the workers |
| `server/` | The HTTP API, the event stream, the MCP endpoint and the deployment logic |
| `db/` | The PostgreSQL schema and the data access layer |
| `intercept/` | The interception and the approval workflow |
| `notify/` | The notification channels and the message rendering |
| `traffic/` | The recording proxy, the traffic store and the evidence handling |
| `internal/` | The sandbox, the docker proxy, the tool guard and the web fetch helpers |
| `web/` | The Next.js console |
| `skills/` | The bundled skills, one directory per skill with a `SKILL.md` |
| `scripts/` | The deployment helpers used by `install.sh` and `update.sh`, plus the sandbox toolchain (`sandbox-toolchain.sh`, `verify-sandbox-tools.sh`) |

### 12.4 The skills

The `skills/` directory holds the bundled skills, one directory per skill, with
a `SKILL.md` and the optional reference files.

- The **frontmatter** of a `SKILL.md` carries the `name` (required), the
  `description` (required) and the optional `license`, `when_to_use`, `mcps`
  and **`compatibility`**.
- The **`compatibility`** field states the environment the workflow needs. The
  sandbox container is Linux, so a skill that calls `Rubeus.exe`,
  `SharpHound.exe`, `Certify.exe`, `pe-sieve64.exe`, `winPEASx64.exe`,
  `PowerUp.ps1`, `Seatbelt.exe`, `PrintSpoofer.exe`, `accesschk.exe` or the
  WeChat client is marked `Windows-only host` or `Mixed` — in the *Mixed* case
  the part that runs in the sandbox is named. The console shows the field on
  the skill page.
- The **version** of the set is in `skills/VERSION`; the sandbox image records
  it in `/opt/artex-tools/VERSIONS.txt`, so a mismatch between the mounted
  skills and the toolchain of the image is visible.
- The **instructions** are English. The AI output, the prompts and the raw
  tool output stay verbatim; only the fixed interface text is translated.

---

## 13. Troubleshooting

| Symptom | Cause and fix |
| --- | --- |
| `8787` is unreachable after `docker compose up -d` | The container is waiting for PostgreSQL. Check `docker compose logs postgres` and confirm `POSTGRES_PASSWORD` is set in `.env`. |
| The console opens but every task fails immediately | No LLM credentials. Set `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` / `GEMINI_API_KEY`, or configure the provider in **System → LLM**. |
| `ARTEX_INSBHRS_HOST_DATA_DIR` errors | It must be an absolute path on the host, pointing at the `data` directory of the checkout. |
| The sandbox containers cannot reach the network | The transparent gateway is not running. Check `docker compose logs artex-insbhrs-gateway` and that `ARTEX_INSBHRS_GATEWAY_TOKEN` matches on both sides. |
| `403` from the recording proxy | The SSRF protection blocked the target. Keep `ARTEX_INSBHRS_PROXY_BLOCK_PRIVATE=false` for internal-network testing. |
| The browser connects but the activity stream never updates | The reverse proxy is buffering. Set `proxy_buffering off;` — see [Reverse proxy](#9-reverse-proxy-https). |
| The upgrade does not start the new binary | The supervisor script is required. Run `start.sh` / `start.bat`, not the binary directly. |
| The one-click update cannot find a release | The release source is the `Repo` constant in `selfupdate/github.go`, and the asset name must match what the publisher uploaded (`artex-insbhrs-<version>-<os>-<arch>.zip`). A build that is not a published formal release disables the one-click update. |
| A tool is missing inside the sandbox | Check `/opt/artex-tools/MISSING.txt` and `/opt/artex-tools/UNAVAILABLE.txt` in the image. A tool that is not listed there was never requested — add it with [Adding a tool](#45-the-sandbox-image-and-its-toolchain). |
| The skills do not load in the console | The frontmatter of the `SKILL.md` is invalid YAML. The parser then drops the name and the description of the skill silently. |
| `no database configuration found` in the tests | `ARTEX_INSBHRS_PG_DSN` is not set. Point it at a PostgreSQL instance or skip the `server` package. |
| The port is already in use | Change `-addr` (and `-proxy` accordingly) or the published ports in `docker-compose.yml`. |

---

## 14. Security notes

- **Use HTTPS** for any deployment that is reachable from the internet: the
  administrator password, the LLM keys and the MCP tokens travel in clear text
  over plain HTTP.
- The **MCP endpoint bypasses the HTTP Basic Auth** and only accepts access
  tokens. Restrict it with the source allowlist, and give `task:create` tokens
  only to agents you trust — creating a task performs real testing.
- The content returned by `/mcp` comes from the tested target. It is untrusted
  input for the calling agent and may contain a prompt injection.
- The recording proxy blocks loopback, cloud metadata and the platform's own
  addresses by default; `ARTEX_INSBHRS_PROXY_BLOCK_PRIVATE=true` extends that to
  the other private ranges.
- The sandbox containers run as a non-root user with a restricted cgroup,
  no-new-privileges and a stripped SUID/SGID set. `ARTEX_INSBHRS_SANDBOX_ALLOW_NET_RAW`
  controls the raw-socket capability.
- The JWT signing key is generated at runtime in the project root and is
  never committed.

---

## 15. License & disclaimer

### Open-source license

This project is a fork of [Autumn-27/ARTEX](https://github.com/Autumn-27/ARTEX),
keeps the original commit history and the upstream copyright attribution, and is
maintained by [ChainReactors](https://www.chainreactors.ai). For personal
learning and educational research it is licensed under the **GNU Affero General
Public License v3.0 (AGPL-3.0)**; see the [LICENSE](LICENSE) file in the
repository root for the full terms.

Anyone is free to use, modify and distribute the project, but **derivative
works must also be open-sourced under AGPL-3.0**. In particular, **if you
modify it and make it available to users over a network (for example by
deploying it as an online service), you must also publish the corresponding
complete source code to those users**.

**Commercial use and partnerships**: to use it in a commercial or closed-source
environment without being bound by the AGPL-3.0 obligations, contact
[business@chainreactors.ai](mailto:business@chainreactors.ai) for a commercial
license.

**Contribution notice**: by submitting a pull request you agree that your
contributions may be used under both AGPL-3.0 and the commercial license.

> ⚠️ **Important notice**: the open-source license itself does not restrict the
> field of use. The "usage restrictions" and the "disclaimer" below are
> additional agreements and a formal declaration from the authors to the users;
> you must comply with them strictly.
>
> **ARTEX-InsBhrs is only for personal learning, code research and local
> technical verification, and must not be used to launch real tests against any
> online system or website.**

### Permitted use

- Only for **reading, learning and researching the source code**, and for
  verifying technical principles in a **locally isolated environment**;
- Suitable for personal learning, academic research, code review and other
  non-offensive uses.

### Prohibited conduct

- **It is strictly forbidden to use this tool to scan, probe, exploit or attack
  any website, online service or networked system** (regardless of whether
  authorization was obtained or whether it is your own asset);
- It is strictly forbidden to use it for any real penetration testing,
  adversarial exercise or production environment;
- It is strictly forbidden to use it for illegal intrusion, data theft,
  ransomware, denial of service or any destructive or criminal activity;
- It is strictly forbidden to use it in violation of the laws and regulations of
  the country/region you are in.

### Legal compliance

The user has to comply on their own with all the laws and regulations of their
country/region regarding cybersecurity, data protection and computer crime (in
Mainland China this includes, but is not limited to, the Cybersecurity Law, the
Data Security Law, the Personal Information Protection Law and the relevant
judicial interpretations). **All legal responsibilities and consequences arising
from the use of this tool rest with the user alone.**

### Disclaimer

This project is provided "AS IS", without any express or implied warranty. The
authors and the contributors are not liable for any direct or indirect loss,
data loss, system damage or legal dispute caused by the use of this tool
(regardless of whether the way of using it is proper or not). **Downloading,
installing or using this project means that you have read, understood and
agreed to all of the terms above.**
