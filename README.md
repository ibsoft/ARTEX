# ARTEX-InsBhrs

ARTEX-InsBhrs is an autonomous penetration-testing console driven by your own LLM. You give it a goal and a clear scope, and it does the unglamorous work in between: planning, running real tools, collecting evidence, and writing up what it actually proved.

It’s built for people who want the speed of an agent but still want to see what happened. The web console shows the run live, the traffic is recorded, and findings are tied back to evidence instead of vague claims.

- **Console (UI + REST API + live events):** `http://localhost:8787`
- **Interface languages:** English by default, Greek available from the language selector (top bar, sign-in screen, or *System → Settings → Search & interface*)
- **Traffic recording proxy:** `127.0.0.1:8788`
- **Storage:** PostgreSQL for the control plane, SQLite + a blob tree for captured traffic
- **You’ll need an LLM:** `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`, or any OpenAI-compatible endpoint configured in the UI

> This repository is a fork of [Autumn-27/ARTEX](https://github.com/Autumn-27/ARTEX). It keeps the original commit history and upstream attribution. See [License & Disclaimer](#15-license--disclaimer).
>
> **Ελληνική έκδοση:** [README_EL.md](README_EL.md)

# ARTEX-InsBhrs — What it does

> This section explains how the platform behaves in practice. The rest of the document is the build, install, and operations guide.

**In plain terms:** ARTEX-InsBhrs is an LLM-driven penetration-testing platform. You describe the objective and the authorization boundary. ARTEX breaks that into work, runs real tooling against the target, verifies what it finds, and gives you a report you can inspect.

The engine is a closed loop between a planner and a pool of workers, grounded in two graphs: one for the investigation itself, and one for the assets being tested.

### 1. It turns an objective into sub-goals and a test scope

The `goals` role reads the engagement description and breaks it into **independent, verifiable sub-goals** — not just a list of attack steps. It also extracts operation constraints (`set_constraints`: what is allowed and what is off-limits) and the initial **test scope**, so later exploration stays inside the boundary you gave it.

### 2. It plans and explores in a closed loop

The system is **event-driven**. When the graph changes, the planner wakes up, reads the current state, and dispatches **0..N intents** into the frontier. A worker picks up **exactly one** intent, runs real tools, writes back what it learned, and stops. That write-back wakes the planner again.

The loop ends when the objective is *proven*, not when a timer runs out.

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

Each planner wake-up is a fresh session, so the planner keeps a **per-task planning todolist** that survives across wake-ups. That’s what lets it follow a multi-step chain in order (find an injection point, obtain credentials, move laterally, escalate privileges) instead of spraying parallel guesses and losing context.

### 3. It reasons over two graphs

| Graph | Scope | Nodes | What it tells you |
| --- | --- | --- | --- |
| **Exploration graph** | Per task | `goal`, `intent`, `fact`, `finding`, `hint` | *Which direction came from which facts, and what did it produce?* |
| **Asset graph** | Global, shared | `root_domain`, `subdomain`, `ip`, `service`, `app`, `endpoint` | *What are the targets, and who owns them?* |

The two graphs are connected by **anchors** (`exploration_anchors`). Every intent, fact, and finding is attached to the concrete assets it concerns. That makes coverage visible: you can see what was tested on an asset, and you can trace a finding back to the exploration path that produced it.

The asset hierarchy and deduplication keys are computed by the program; agents submit raw information.

### 4. It runs real tools, inside a real isolation boundary

Workers don’t simulate actions. They run **Bash**, **HTTP tools**, and the **Kali toolchain** against the target. In Docker mode, that happens inside a **non-root sandbox container** (optionally with gVisor kernel-level isolation), with cgroup memory/process caps and `no-new-privileges`.

The recording proxy **MITMs traffic with a CA**, so requests and responses are captured and attributable. The transparent gateway funnels the sandbox’s raw TCP/UDP/DNS traffic.

### 5. It proves what it found

A finding is not just a claim. It’s a **record with evidence**: command output and the exact traffic that supports it, bound to the finding with `bind_finding_traffic`. Evidence carries a **version**, so a report can’t quietly outlive the traffic it was based on.

A separate **retest** role can re-run verification from the finding detail page and save an independent conclusion. That means “is it fixed?” gets answered by a fresh check, not by optimism.

### 6. It merges the noise into one report

Before the report is written, the `report` role merges findings that share the **same asset and the same vulnerability class**. It keeps the strongest evidence and discards weaker duplicates, so the final report reads like a real deliverable instead of a pile of repeated scanner output.

### 7. It keeps you in the loop — and keeps working when you are not

The web console shows the full picture: the exploration graph, the asset graph, the coverage graph, captured traffic, logs, and the live state of every task and worker. You can create tasks, pause/resume them, add hints, and track progress in real time.

The chat mode (`/chat`) is for direct interaction. The task mode is autonomous: it keeps working after you leave and can ask for input when it truly needs it.

### The roles that do it

Every role is **configurable**: name, prompt, MCP servers, skills, and the LLM profile it uses. The built-in roles are:

| Role | Kind | What it does |
| --- | --- | --- |
| `goals` | stage | Breaks the objective into sub-goals and an initial test scope |
| `planner` | stage | Reads the state and dispatches 0..N intents |
| `worker` | stage | Claims one intent and executes it with real tools |
| `verifier` | stage | Independently confirms a candidate finding |
| `report` | stage | Merges duplicates and writes the report |
| `scoper` | stage | Filters and prioritizes in-scope assets |
| `chat` | chat | Conversational mode (`/chat`) for direct interaction |
| `assistant` | service | Read-only Q&A over the current task or traffic |
| `retest` | service | Re-checks a reported finding on demand |
| `title` | service | Names new task conversations |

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
15. [License & Disclaimer](#15-license--disclaimer)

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

Everything else — the sandbox image, the transparent gateway image, and the Kali-based toolchain — is pulled automatically.

### Local (non-Docker) deployment

| Requirement | Version | Notes |
| --- | --- | --- |
| Go | 1.26.10+ | `go.mod` pins the toolchain version |
| Node.js | 22+ | Only needed to build the frontend; not needed to run a release binary |
| PostgreSQL | 14+ | The control plane requires PostgreSQL, SQLite alone is not enough |
| `git`, `curl`, `unzip`/`tar` | — | For the install and update scripts |
| Target toolchain | — | `nmap`, `curl`, `python3`, etc. if you run tools on the host |

---

## 2. Quick start

```bash
git clone https://github.com/ibsoft/ARTEX.git ARTEX-InsBhrs
cd ARTEX-InsBhrs
./install.sh --docker --yes
```

Open **http://localhost:8787**. On the first visit you’ll be redirected to `/setup` to set the administrator password.

`install.sh` generates `POSTGRES_PASSWORD`, `ARTEX_INSBHRS_GATEWAY_TOKEN`, and `ARTEX_INSBHRS_DOCKER_PROXY_TOKEN` for you, and fills in `ARTEX_INSBHRS_HOST_DATA_DIR`.

---

## 3. Installation

There are five ways to install ARTEX. For most people, **Option 1** is the right one. The others are useful if you want to do it by hand, run from binaries, or build from source.

### 3.1 Option 1 — One-click install script

```bash
git clone https://github.com/ibsoft/ARTEX.git ARTEX-InsBhrs
cd ARTEX-InsBhrs
./install.sh
```

The script detects Docker (and on Linux may offer to install it), then asks how you want to deploy:

- **① Docker deployment** (recommended) — brings up `docker-compose.yml`: `postgres` + `docker-socket-proxy` + `postgres-roles` + `artex-insbhrs-perms` + `artex-insbhrs` + `artex-insbhrs-gateway`, plus the `artex-insbhrs-internal` and `artex-insbhrs-sandbox` networks. Sandbox task containers are spawned dynamically as non-root containers on the sandbox bridge.
- **② Local build** — pick a database (connect to an existing one, or start one with Docker), generate `config.json`, compile the single binary with the embedded frontend, and start it.

#### Install script options

| Option | Description |
| --- | --- |
| `--docker` | Deploy with Docker Compose (skip the interactive question) |
| `--local` | Build and run locally with Go (skip the interactive question) |
| `--tag <TAG>` | Target image tag, e.g. `v0.3.34` or `latest` |
| `--skip-pull` | Do not pull images (use locally built ones) |
| `-y`, `--yes` | Non-interactive mode; use the default answers |
| `-h`, `--help` | Show help |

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
| `postgres-roles` | `postgres:16-alpine` | Creates the non-superuser app account and moves table ownership to it |
| `docker-socket-proxy` | `tecnativa/docker-socket-proxy` | Socket proxy that only exposes the read-only endpoints the platform needs |
| `artex-insbhrs-perms` | control-plane image | One-shot service that fixes ownership of the mounted data directory |
| `artex-insbhrs` | `ibsoft/artex-insbhrs:<tag>` | The console, the API, and the recording proxy |
| `artex-insbhrs-gateway` | `ibsoft/artex-insbhrs-gateway:<tag>` | TUN/netstack transparent gateway for raw sandbox traffic |

Networks: `artex-insbhrs-internal` (the fixed-name internal network that always sorts first, so Docker publishes `8787`/`8788` on the control plane and not on the sandbox bridge) and `artex-insbhrs-sandbox` (the sandbox bridge). Volume: `pgdata`.

Published ports: `8787:8787` (console + API) and `8788:8788` (recording proxy).

> **The images have to exist under your own Docker Hub namespace.** The defaults point at `ibsoft/…` (the namespace this repository is published from). If the images are not published there yet, either publish them under those names or override the three variables in `.env`. The control plane, gateway, and sandbox are separate image repositories.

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
| `ARTEX_INSBHRS_SANDBOX_USER` | `1000:1000` | UID:GID of the sandbox containers; should match `ARTEX_INSBHRS_RUN_AS` |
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

- The `artex-insbhrs` container defaults to **4 GiB of memory and 512 processes/threads**, with container swap disabled. PostgreSQL is not bound by these limits.
- On a 4 GiB / 8 GiB VPS, lower `ARTEX_INSBHRS_MEMORY_LIMIT` to leave room for the host and the database. After editing `.env`, apply with `docker compose up -d artex-insbhrs` — a hot binary update alone does not change container limits.
- Foreground/background Bash, custom commands, and Python scripts default to **2048 MiB** and a **120 second** timeout. An explicit `timeout_ms` is capped at 600 seconds. Adjust with `ARTEX_INSBHRS_TOOL_MEMORY_LIMIT_MB` and `ARTEX_INSBHRS_TOOL_TIMEOUT_S`.
- Enforcement uses a delegatable Linux **cgroup v2**. Where the cgroup is not writable (ordinary Docker), a process-tree RSS + swap sampling acts as a fallback. Sampling is not a hard cap, so some spikes are only caught by the container limit. Windows does not support per-command memory sampling.
- The startup log and `GET /api/system/metrics` report the tool limits and enforcement mode.

### 3.3 Option 3 — Prebuilt binaries

Download the archive for your platform from [Releases](https://github.com/ibsoft/ARTEX/releases), verify it against `SHA256SUMS`, and unpack it. You get `artex-insbhrs` + `start.sh` (`start.bat` on Windows) + `skills/` + `config.example.json`.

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

> **Use `start.sh` / `start.bat`, not the binary directly.** The supervisor script checks the exit code: `0` = clean stop, `75` = restart requested (one-click update or rollback) → restart immediately, anything else = crash → restart with 1→2→4…60 second backoff. The [one-click in-app update](#6-upgrading) depends on this: the updated binary is swapped in and then started again by the supervisor.
>
> Background daemon: `nohup ./start.sh >artex-insbhrs.log 2>&1 &`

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

If you don’t need the embedded UI (for example during frontend development), skip steps 1–2 and build without the tag:

```bash
CGO_ENABLED=0 go build -o artex-insbhrs ./cmd/artex-insbhrs
```

The build needs a PostgreSQL DSN. Export `ARTEX_INSBHRS_PG_DSN` or provide `config.json` (see [Configuration](#5-configuration)).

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

With `ARTEX_INSBHRS_SANDBOX_MODE=local` the tools run directly on the host instead of inside a sandbox container. That’s convenient, but it removes the isolation boundary — use it only on a disposable machine.

### 3.6 Windows

```bat
git clone https://github.com/ibsoft/ARTEX.git ARTEX-InsBhrs
cd ARTEX-InsBhrs
start.bat
```

`start.bat` is the Windows supervisor counterpart of `start.sh`; it takes the same arguments and passes them through to `artex-insbhrs`. Docker deployment (WSL2) is the recommended route on Windows.

### 3.7 Resetting the administrator password

The login user name is always `ARTEX-InsBhrs` (the case matters). The password is stored as a bcrypt hash under the `auth.password_hash` setting.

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

`build.sh` builds the frontend, embeds it, cross-compiles the binary, and packages release archives.

```bash
./build.sh                          # build for the current OS/ARCH
./build.sh --target linux/amd64     # build for one target
./build.sh --release                # build and package every supported target
./build.sh --help
```

| Option | Description |
| --- | --- |
| `--release` | Build amd64/arm64 targets for Linux, macOS, and Windows and create zip archives |
| `--target OS/ARCH` | Build a single target, e.g. `windows/amd64` |
| `--upx` | Require UPX binary compression (may be incompatible with some Linux kernels or virtualization environments) |

```bash
# Every supported target
./build.sh --release
# Output: dist/artex-insbhrs-<version>-linux-amd64.zip, …-darwin-arm64.zip, …-windows-amd64.zip

# A custom target set
./build.sh --release --target linux/amd64,linux/arm64

# A single target with UPX compression
./build.sh --target linux/amd64 --upx
```

### 4.2 Building the frontend

```bash
cd web
npm ci
npm run build:static          # static export into web/out
```

`npm run dev` starts the development server at `http://localhost:3000` and proxies `/api` to `http://localhost:8787`. The backend host is configurable with `ARTEX_INSBHRS_API` (`.env.development`).

### 4.3 Reproducible builds

A fixed `SOURCE_DATE_EPOCH` is used so the embedded build metadata and the archive timestamps are deterministic. On hosts where `git` or `python3` is missing, you can set it explicitly:

```bash
SOURCE_DATE_EPOCH=1714521600 ./build.sh --release
# Override it explicitly (letters, digits, dot, underscore and hyphen only)
ARTEX_INSBHRS_BUILD_ID=20260430-r1 ./build.sh --release
```

### 4.4 Go toolchain

`go.mod` pins `go` and `toolchain` to the same version (currently 1.26.10). Keep them in sync when you upgrade — a higher `toolchain` than `go` makes every `go` command try to download that toolchain.

### 4.5 The sandbox image and its toolchain

The sandbox is the Kali-based image that task containers run: a non-root `artex` user, the full Kali toolset (`kali-linux-headless`), the common PT tools, and a persistent browser for Playwright.

| Dockerfile | Purpose |
| --- | --- |
| `Dockerfile.sandbox` | The sandbox task image |
| `Dockerfile.gateway` | The transparent gateway image (Go, distroless) |
| `Dockerfile` | The control-plane image (the console / API) |

```bash
# The sandbox (the default tag is "latest")
docker build -f Dockerfile.sandbox -t ibsoft/artex-insbhrs-sandbox:latest .

# Pin a version (recommended for a release)
docker build -f Dockerfile.sandbox \
  -t ibsoft/artex-insbhrs-sandbox:0.3.32 \
  -t ibsoft/artex-insbhrs-sandbox:latest .

docker push ibsoft/artex-insbhrs-sandbox:0.3.32
docker push ibsoft/artex-insbhrs-sandbox:latest
```

Pin the image a deployment uses in `.env`:

```env
ARTEX_INSBHRS_SANDBOX_IMAGE=ibsoft/artex-insbhrs-sandbox:0.3.32
```

#### Adding a tool

The sandbox runs as non-root, so it cannot `apt install` at task time. Bake tools into the image.

1. APT package (Kali/Debian): add it to the `apt-get install` list in `Dockerfile.sandbox` and rebuild.
2. A standalone binary: download it into `/usr/local/bin` during the build, `chmod 755`, and drop the unpacked tree to keep the image small.
3. A Python tool: install it with `pip3 install --break-system-packages ...` (PEP 668 blocks a plain `pip3 install` on Kali).
4. A Go tool: `go install ...@latest` in a `golang:1.22-bookworm` builder stage, then `COPY --from` the binary into `/usr/local/bin`.
5. The agent-facing contract is the command name. Declare `requires_binaries` in the skill frontmatter so a missing binary fails early instead of at 40 minutes into a task.
6. Rebuild, push, then recreate the control plane so it picks up the new tag:

```bash
docker build -f Dockerfile.sandbox -t ibsoft/artex-insbhrs-sandbox:<new-tag> .
docker push ibsoft/artex-insbhrs-sandbox:<new-tag>
# then set ARTEX_INSBHRS_SANDBOX_IMAGE in .env and:
docker compose up -d --force-recreate artex-insbhrs
```

### 4.6 Release and tag scheme

| Kind | Tag / image | Example | Notes |
| --- | --- | --- | --- |
| Release (formal) | `vX.Y.Z` (X.Y.Z > 0) | `v0.3.44` | Immutable. The in-app / CLI updater only ever picks this kind. |
| Release-candidate | `vX.Y.Z-rc.N` | `v0.3.44-rc.1` | Immutable, pre-release. Never auto-selected by the updater. |
| `main` (moving) | `:main` (+ `:sha-<commit>`) | `:main` | Tracks the `main` branch. Overwritten on every push — never deploy as "latest stable". |
| Dev (moving) | `:dev` (+ `:sha-<commit>`) | `:dev` | Tracks the `dev` branch. Overwritten on every push. |

Publish a release (three moving parts, in this order):

```bash
# 1. The changelog entry: a new "## [0.3.44] - <date>" section in CHANGELOG.md
# 2. The commit and the tag
git tag -a v0.3.44 -m "v0.3.44"
git push origin v0.3.44
# 3. The archives and the checksum file (the version comes from the tag)
./build.sh --release
#    → dist/artex-insbhrs-0.3.44-<os>-<arch>.zip and dist/SHA256SUMS
# 4. The three images
docker build -f Dockerfile         -t ibsoft/artex-insbhrs:0.3.44         -t ibsoft/artex-insbhrs:latest .
docker build -f Dockerfile.gateway -t ibsoft/artex-insbhrs-gateway:0.3.44 -t ibsoft/artex-insbhrs-gateway:latest .
docker build -f Dockerfile.sandbox -t ibsoft/artex-insbhrs-sandbox:0.3.44 -t ibsoft/artex-insbhrs-sandbox:latest .
# push the six tags ...
# 5. The release assets
gh release create v0.3.44 --title "v0.3.44" --notes-file <notes> \
  dist/artex-insbhrs-0.3.44-*.zip dist/SHA256SUMS
```

The asset names must match `artex-insbhrs-<version>-<os>-<arch>.zip` (what `build.sh --release` produces) or the in-app updater will not find them. The 0.x line keeps the normal `v0.3.Z` tags; `v1.0.0` is reserved for the deliberate "1.0" promotion.

---

## 5. Configuration

### 5.1 `config.json`

Copy `config.example.json` to `config.json` in the project root, or point `ARTEX_INSBHRS_CONFIG` at another path. The file only carries the database connection and the skills directory — everything else is an environment variable or a setting in the UI.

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

Or use a single DSN:

```json
{
  "database": {
    "dsn": "postgres://user:pass@db.example.com:5432/artex-insbhrs?sslmode=require"
  }
}
```

Priority: `ARTEX_INSBHRS_PG_DSN` environment variable → `database` entry in `config.json`. Individual fields are ignored when `dsn` is not empty.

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
| `ARTEX_INSBHRS_SANDBOX_TRANSPARENT` | Route raw sandbox traffic through the gateway |
| `ARTEX_INSBHRS_SANDBOX_MEMORY_MB` / `_CPUS` / `_PIDS_LIMIT` / `_SHM_MB` | Per-sandbox-container limits |
| `ARTEX_INSBHRS_SANDBOX_AUTO_STOP` / `_SESSION_IDLE_MIN` | Idle shutdown policy |
| `ARTEX_INSBHRS_MEMORY_LIMIT` / `_PIDS_LIMIT` | Control-plane container limits |
| `ARTEX_INSBHRS_TOOL_MEMORY_LIMIT_MB` / `_TOOL_TIMEOUT_S` / `_TOOL_PIDS_LIMIT` | Per-command tool limits |
| `ARTEX_INSBHRS_TOOL_CGROUP_PARENT` | Parent cgroup for delegated tool sub-groups |
| `ARTEX_INSBHRS_GATEWAY_TOKEN` | Shared secret with the transparent gateway |
| `ARTEX_INSBHRS_DOCKER_PROXY_TOKEN` | Shared secret with the socket proxy |
| `ARTEX_INSBHRS_PROXY_BLOCK_PRIVATE` | Block private ranges in the recording proxy |
| `ARTEX_INSBHRS_PROXY_PROTECT_IPS` | LAN addresses whose proxy ports are rejected |
| `ARTEX_INSBHRS_HTTP_USER_AGENT` | Fixed HTTP User-Agent |
| `ARTEX_INSBHRS_LLM_PROVIDER` / `_MODEL` / `_BASE_URL` / `_PROXY` | LLM defaults |
| `ARTEX_INSBHRS_TAG` / `_RELEASE` / `_BUILD_VERSION` / `_BUILD_ID` | Release and build metadata |
| `ARTEX_INSBHRS_SKIP_PULL` / `_SKIP_FRONTEND` / `_SKIP_NPM_CI` / `_SKIP_GIT_PULL` | Build and deploy switches |
| `ARTEX_INSBHRS_NONINTERACTIVE` | Never prompt (used by scripts' `-y` flag) |
| `ARTEX_INSBHRS_LANG` | `en` or `zh` — language of shell script output |
| `ARTEX_INSBHRS_API` | `http://localhost:8787` — Go backend the **development** frontend proxies `/api` to |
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
| **LLM** | Providers, models, API keys, retry/backoff policy |
| **Agents** | Built-in and custom agents, their prompts, tools and triggers |
| **Sandbox** | Isolation mode, image, runtime, per-container limits |
| **Proxy** | Egress proxy pool, rotation strategy, health checks |
| **Network** | Recording proxy, SSRF protection, egress blacklist |
| **Version & Updates** | Update channel, one-click update, rollback snapshots |
| **Task Intelligence** | Credential and sensitive-data collection for agents |

The number of concurrent work agents per task is set under **System Settings** (default `3`).

---
