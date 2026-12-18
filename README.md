<div align="center">

# ARTEX-InsBhrs

AI Autonomous Penetration Testing System (Go Backend + Next.js Frontend)

**English** | [Simplified Chinese](README_EN.md)

<p>
  <a href="https://www.chainreactors.ai" target="_blank" rel="noopener noreferrer">
    <img src="screenshots/chainreactors.png" alt="ChainReactors" height="45" />
  </a>
</p>

</div>

---

> **ChainReactors Open Source Guardian Program**: Free CYBER AI security testing credits worth ¥30,000/month (3 months complimentary) for open-source infrastructure projects, with hands-on remediation assistance from our security team — zero-barrier support for the open-source community.
> Link: [chainreactors.ai/guardian](https://www.chainreactors.ai/guardian/)

## Screenshots

> See the [Live Demo](https://artex-insbhrs-demo-ruoji6.vercel.app/) for the full interactive experience.

| Dashboard (Overview / Token Usage / Activity Stream) | Task List |
| :---: | :---: |
| ![Dashboard](screenshots/dashboard.png) | ![Tasks](screenshots/tasks.png) |

| Task Execution (Sessions / Tool Calls) | Exploration Graph |
| :---: | :---: |
| ![Execution](screenshots/sessions.png) | ![Exploration Graph](screenshots/graph.png) |

| Findings | Assets |
| :---: | :---: |
| ![Findings](screenshots/findings.png) | ![Assets](screenshots/assets.png) |

| Asset Coverage Graph (Force-Directed · Tested Highlight · Collapse/Expand) |
| :---: |
| ![Asset Coverage Graph](screenshots/assets_test.png) |

| Traffic Recording | Human-in-the-Loop Chat |
| :---: | :---: |
| ![Traffic](screenshots/traffic.png) | ![Chat](screenshots/chat.png) |

| Agent Management | LLM Configuration |
| :---: | :---: |
| ![Agents](screenshots/agents.png) | ![LLM](screenshots/llm.png) |

| Intercept Approvals | Backend Logs |
| :---: | :---: |
| ![Intercept](screenshots/intercept.png) | ![Logs](screenshots/logs.png) |


---

## Approval Record Details

Global **Approval Records**, per-task **Intercept Approvals**, and inline approval cards in chat all support expanding the full call details. The layout draws inspiration from [AegisHook's CallDetail component](https://github.com/RuoJi6/AegisHook/blob/main/web/src/components/CallDetail.vue) while adopting ARTEX-InsBhrs's own components and theme.


## Asset Sync (ScopeSentry)

Import asset inventories directly from [ScopeSentry](https://github.com/Autumn-27/ScopeSentry) to avoid duplicate reconnaissance:

- Enter your ScopeSentry address and API Key on the **Asset Sync** page to connect the data source;
- Select the targets and asset types (domain / subdomain / IP / port / site / endpoint…) by **project** or by **task**;
- Import in one click and merge them into the company asset scopes, feeding them straight into ARTEX-InsBhrs's asset graph for the agents to explore.

---

## Deploying Your Own Online Demo (Auto-Updated on Releases)

The demo runs only the `web/` frontend, built with `NEXT_PUBLIC_MOCK=1`—no Go, PostgreSQL or model keys are needed. The interface uses mock data and performs no real scanning.

Release pipeline: the official release packages, `SHA256SUMS` and Docker images are all published successfully → the `demo` job in `release.yml` calls `demo.yml` → checks out the commit of that version tag → builds the mock frontend → deploys it to the fixed Vercel production domain. Ordinary pushes to `main`, tag-only pushes, failed releases, drafts and pre-releases never update the demo. Maintainers still have to keep the demo fixtures in `web/src/lib/mock/` up to date for the features of new versions.

### Initial Vercel Setup

1. Create an empty project in your own Vercel account and give it a name (for example `artex-insbhrs-demo-ruoji6`). Leave **Git disconnected** so that not every commit triggers a deployment. `web/vercel.json` also disables automatic Git deployments.
2. Under **Settings → Build and Deployment**, select **Next.js** and Node.js **22.x**; the install command may be overridden with `npm ci`, the build command is `npm run build`, and the Output Directory stays at its default. **Leave the Root Directory empty**: this workflow calls the Vercel CLI from the checked-out `web/` directory, so it must not nest `web` a second time.
3. Under the project's **Environment Variables**, add `NEXT_PUBLIC_MOCK=1`, at least for **Production**. Do not set `NEXT_EXPORT=1`, and do not fill in any database connection or model keys.
4. Copy the **Project ID** from the project's **Settings → General**, and the **Team ID** from the team's **Settings → General** (the latter maps to `VERCEL_ORG_ID`). Make sure the production domain you intend to use is listed under **Domains**.
5. Create a deployment token in Vercel **Account Settings → Tokens**, scoped to the team that owns the project and with an appropriate expiry. Store it directly in the GitHub repository under **Settings → Secrets and variables → Actions → Secrets** with the name `VERCEL_TOKEN`. Never write the token into the repository, the README or a chat; update this Secret when it expires.

Add the following under **Variables** on the same GitHub settings page:

| Variable | Value |
| --- | --- |
| `VERCEL_ORG_ID` | Vercel Team ID |
| `VERCEL_PROJECT_ID` | Vercel Project ID |
| `DEMO_URL` | Fixed public production URL including `https://`, e.g. `https://artex-insbhrs-demo-ruoji6.vercel.app` |

### First Deployment & Retries

After merging the configuration into the default branch, open **Actions → deploy-demo → Run workflow**, select the branch `main`, and leave `tag` empty or enter the current latest official release (for example `v0.3.21`). The workflow only accepts published official releases that contain the packages for all five platforms together with the checksum file, and it can also deploy historical official releases that predate this workflow. There is no need to publish a new Release or to move an existing tag.

The workflow sets the framework of this dedicated demo project to Next.js, Node to 22.x, the root directory to empty, the install command to `npm ci`, the build command to `npm run build`, and makes sure the Production environment has `NEXT_PUBLIC_MOCK=1`; it then binds the domain named by `DEMO_URL`. Use a separate project; subsequent deployments keep maintaining these settings.

After a successful deployment, visit the production domain and check the `tag`, `commit` and `mock: true` entries in `/demo-version.json`. Once it is confirmed to be reachable, change the old demo links at the top of the README and in the screenshot section to your own production domain.

From then on, publishing a higher version through the normal process updates the demo automatically. If the demo deployment fails, the already published packages and images remain valid and the old demo usually keeps serving traffic; after fixing the settings, re-run `deploy-demo` on its own instead of republishing the whole Release. When two versions are published at the same time, the deployments run serially and check `latest` before the build and before going live, so that an outdated build cannot overwrite a newer one.

The release workflow calls the deployment job directly because a Release created with `GITHUB_TOKEN` does not trigger another `release: published` workflow. `demo.yml` also listens for releases published manually through the web UI and deploys them after the same checks for stability, completeness and `latest`; a manual retry runs `deploy-demo`.

---

## Installation

> Requires **PostgreSQL**; autonomous exploration requires an **LLM** (`ANTHROPIC_API_KEY` or `OPENAI_API_KEY`, which can also be configured in the UI).

### Option 1: One-Click Install Script (Recommended)

```bash
git clone https://github.com/RuoJi6/ARTEX.git
cd ARTEX-InsBhrs
./install.sh
```

The script offers two deployment modes, Docker deployment and a local build:

- **① Docker Deployment (Recommended)**: Uses `docker-compose.yml` (`postgres` + `docker-socket-proxy` + `artex-insbhrs` + `artex-insbhrs-gateway`, a TUN/netstack transparent gateway, + dynamically spawned non-root `artex-insbhrs-sandbox` containers). The script automatically fills in `ARTEX_INSBHRS_HOST_DATA_DIR`, `ARTEX_INSBHRS_GATEWAY_TOKEN` and a random `POSTGRES_PASSWORD`.
- **② Local Build**: Choose the database (connect to an existing one / start one with Docker) → generate `config.json` → compile the single binary with the embedded frontend → start.

Non-interactive installation is also supported:
```bash
./install.sh --docker --yes
```

Once it is installed, open **http://localhost:8787** (the first visit to `/setup` sets the administrator password).

### Option 2: Docker Compose (Manual)

```bash
git clone https://github.com/RuoJi6/ARTEX.git
cd ARTEX-InsBhrs
cp .env.example .env          # Set POSTGRES_PASSWORD, ARTEX_INSBHRS_HOST_DATA_DIR, ARTEX_INSBHRS_GATEWAY_TOKEN
docker compose up -d          # Starts postgres + docker-socket-proxy + artex-insbhrs + artex-insbhrs-gateway
# → http://localhost:8787
```

All images support `linux/amd64` and `linux/arm64`: `ruoji6/artex-insbhrs:<tag>` + `ruoji6/artex-insbhrs-gateway:<tag>` + `ruoji6/artex-insbhrs-sandbox:<tag>` (default `latest`).
#### Memory & Process Protection

- **Compose Container**: `artex-insbhrs` defaults to **4 GiB of memory and 512 processes/threads**, with container swap disabled; PostgreSQL is not bound by these two limits. Adjust them through `ARTEX_INSBHRS_MEMORY_LIMIT` and `ARTEX_INSBHRS_PIDS_LIMIT` in `.env`. On a low-memory VPS, lower the memory limit to leave headroom for the host, the database and the other services. After editing the Compose file or `.env`, run `docker compose up -d artex-insbhrs` to recreate the container; a hot binary update alone does not change the container limits.
- **Per-Command Tool Limits**: Foreground/background Bash, custom commands and Python scripts default to **2048 MiB** of memory and a **120 second** timeout. An explicit `timeout_ms` is capped at 600 seconds (or at the operator's default if that was raised). Adjust them via `ARTEX_INSBHRS_TOOL_MEMORY_LIMIT_MB` and `ARTEX_INSBHRS_TOOL_TIMEOUT_S`; setting the memory limit to `0` disables the per-command memory protection. A foreground command that times out is terminated and is no longer moved into the background automatically. Exceeding the memory limit returns an explicit error; explicit background tasks can be inspected with `TaskOutput` to find out why.
- **Enforcement**: A delegatable Linux cgroup v2 enforces the kernel memory limit and also applies `ARTEX_INSBHRS_TOOL_PIDS_LIMIT` when the PID controller is enabled (default 256, `0` disables it). By default the sub-groups are only created inside the service's own cgroup; a local deployment can point `ARTEX_INSBHRS_TOOL_CGROUP_PARENT` at an admin-delegated parent group that contains the service, and the container/service limits should be set on that group or one of its parents. In ordinary Docker the cgroup is often not writable, and no privileges are required: on Linux the process-tree RSS plus swapped-memory sampling acts as a fallback, on macOS the RSS sampling is used. The sampling is not a hard cap, so some spikes may only be caught by the container limit; Windows does not support per-command memory sampling. The SDK's `Monitor` and the interactive PTYs are not subject to the per-command limits, but they remain bound by the container limits in Compose.
- **Inspecting the Limits**: The startup log and the `limits` field of the authenticated `GET /api/system/metrics` show the tool limits and the enforcement mode; on Linux the memory and PID caps are reported as well when the container cgroup is readable.

Remote MCP servers can use `http` (Streamable HTTP) or `sse` (legacy SSE) in the system settings.
Legacy SSE services usually use `GET /sse` to establish the event stream and then receive the JSON-RPC requests at the
`/message?sessionId=...` path returned by the service; when configuring it, enter `/sse` as the URL and fill in the
request header as `Authorization=Bearer <token>`.

### Option 3: Prebuilt Binaries (Releases)

Download the zip for your platform from the [Releases](https://github.com/RuoJi6/ARTEX/releases) of this repository; extracting it gives `artex-insbhrs` + `start.sh` (`start.bat` on Windows) + `skills/` + `config.example.json`. For Linux ARM64 (including ARM64 Kali) choose `linux-arm64`, for x86_64 choose `linux-amd64`:

```bash
cp config.example.json config.json   # Fill in the database connection
./start.sh                           # → http://localhost:8787
```

> Start it with `start.sh` / `start.bat` instead of running `./artex-insbhrs` directly. It is a supervisor script: after the program exits it decides based on the exit code whether to start it again, and **the [one-click in-app update](#option-1-one-click-in-app-update-recommended) relies on it to swap the binary**. When you run `./artex-insbhrs` directly, the updated binary is never started again.
> Background daemon: `nohup ./start.sh >artex-insbhrs.log 2>&1 &`.

### Option 4: Build a Single Binary from Source

```bash
# 1) Export the static frontend (BUILD_ID defaults to the short hash of the current commit; ARTEX_INSBHRS_BUILD_ID can override it with letters, digits, dot, underscore and hyphen only)
cd web && npm ci && npm run build:static && cd ..
# 2) Create the embed directory
mkdir -p server/webui/dist
# 3) Copy the exported assets into the embed directory
cp -r web/out/. server/webui/dist
# 4) Build the binary (only -tags embedui embeds the frontend)
CGO_ENABLED=0 go build -tags embedui -o artex-insbhrs ./cmd/artex-insbhrs
./start.sh
```

### Option 5: Build Cross-Platform Release Archives

`build.sh` first builds and embeds the frontend, then strips the debug information with the Go linker and compresses the release files into zip archives. Release mode generates the zip packages for Linux amd64/arm64, macOS amd64/arm64 and Windows amd64 by default:

```bash
./build.sh --release
# Output: dist/artex-insbhrs-0.3.3-*.zip
```

UPX self-extracting binaries may be incompatible with some Linux kernels, virtualization environments or security policies, so they are disabled by default. You can customize the targets with `ARTEX_INSBHRS_TARGETS`; if you have confirmed that the target runtime is compatible, pass `--upx` explicitly to shrink the binary further:

```bash
ARTEX_INSBHRS_TARGETS=linux/amd64,windows/amd64 ./build.sh --release
./build.sh --target linux/amd64 --upx
```

---

## One-Click Backup & Migration

Under the **Backup & Migration** card in **System Settings → System & Account**:

- **Download Backup**: Produces a single `artex-insbhrs-backup-<timestamp>.tar.zst` that the browser writes straight to disk. Before exporting, you have to pause or wait for all running/queued tasks to finish, so that files written during the export cannot make the data inconsistent. It contains all PostgreSQL business tables (streamed out in shards inside a single snapshot transaction, so the tables stay consistent), the data directory (task workspaces, sessions, evidence, task archive packages, the MITM CA certificate, the traffic and its SQLite index snapshots) and the `skills/` directory. It does not contain the system runtime logs (`server_logs`) or `jwt.key`.
- **Restore from Backup**: Install and start ARTEX-InsBhrs normally on the new machine, log in and upload the backup file. The server unpacks it completely and validates it against the current database structure, and only then restarts; during the restart the data is replaced before any component opens it: the database is replaced inside a single transaction (on failure the original data stays untouched and the restore package is moved to `data/.restore-failed` for inspection), and the data directory is replaced item by item; if the file replacement fails, the process exits with a non-zero status and the supervisor script retries until everything has been replaced, and only then does the business engine start. The card shows the result of the last restore.
- A restore **overwrites all data on the current instance** and stops the currently running tasks; tasks that were unfinished in the backup stay paused after the restore and have to be resumed manually, so the new machine never fires requests at the targets on its own. The login password, Basic Auth, the LLM and all other settings migrate with the database; after the restore, log in with the password of the original instance.
- Skills with the same name that already exist on the new machine keep their local version (so that an old backup cannot overwrite a newer built-in skill); all the other skills are installed from the backup.
- A restore is only possible onto the **same or a newer version** of ARTEX-InsBhrs; it is refused when the backup contains tables or columns the current version does not know. Old paths (such as the absolute paths of task archive packages) are rewritten to the new data directory automatically.
- The restore relies on `start.sh` / `start.bat` (the image ENTRYPOINT under Docker) to restart the program, exactly like the in-app one-click update.
- During the restore, reserve additional temporary space of roughly one **uncompressed backup package** on the disk that holds the data directory (the extracted database text and the files). If there is an Nginx reverse proxy in front, widen `client_max_body_size` for `/api/system/backup/` and disable `proxy_request_buffering` as shown in the reverse proxy example below.

## Upgrading

> An upgrade only replaces the program and leaves the data alone: the Postgres data volume `pgdata`, `./data` (`jwt.key` / SQLite, etc.) and `./skills` are all preserved. **No manual database migration is needed**—`artex-insbhrs` idempotently re-runs `schema.sql` (`ADD COLUMN` / `CREATE INDEX IF NOT EXISTS`) on every startup, so "restarting is migrating". Backing up `./data` and the database before the upgrade is still recommended.

### Option 1: One-Click In-App Update (Recommended)

In the **Version and Updates** card of the **System Settings** page (sidebar "System Settings" → `/system/settings`) you can check for and install a new version directly, without logging into the server.

The builds of this repository always check the latest official GitHub Release of `RuoJi6/ARTEX` for updates, skipping drafts and pre-releases. The older official binaries still point at the original author's repository, so the first switch requires manually installing a build from this repository; afterwards, publishing a higher three-part version is enough to upgrade through the page. Pushing only to `main` or pushing a Git tag without publishing a Release does not produce a version that can be installed online.

After clicking **Update**: download the release package for the current platform → compare it against the Release's `SHA256SUMS` → smoke-test the new binary with `-h` → stage it as `artex-insbhrs.new` → the program exits and `start.sh` / `start.bat` starts it again and completes the swap. The page automatically waits for the new version to be online and then refreshes.

- **A failure never leaves a broken program behind**: if the checksum or the smoke test does not pass, the staged file is discarded and the current version keeps running; if the swapped-in new version fails to start three times in a row, it automatically rolls back to `artex-insbhrs.old` (the failing one is kept as `artex-insbhrs.failed` for inspection).
- **You can roll back at any time**: the previous version is kept as `artex-insbhrs.old` and the card offers a "roll back to the previous version". Note that the database structure is not rolled back.
- **An update interrupts the running tasks**—updating means restarting, so do it while the system is idle.
- **Development builds do not offer updates**: it is disabled when the version is `dev` or when `git describe` yields a suffix, so that an official release cannot overwrite a locally debugged binary.
- **Under Docker only the program is replaced, not the image**: the toolchain inside the image (playwright / nmap, etc.) is not upgraded with it, and recreating the container with `docker compose up -d` falls back to the version baked into the image. To upgrade the image as well, use `docker compose pull artex-insbhrs && docker compose up -d artex-insbhrs`.
- **Update Proxy (optional)** uses the same "address input field + save" mechanism as the other proxy settings. Fill in a dedicated update proxy and save it, for example `http://127.0.0.1:7897`; `http://`, `https://`, `socks5://`, `socks5h://` and username/password authentication are supported. Clearing the field and saving means a direct connection, unaffected by the global proxy or the `HTTP_PROXY` / `HTTPS_PROXY` environment variables. After saving, the check runs again automatically, and the version check, the checksum and download and the release package download all use the same egress path. Updates are only downloaded from GitHub domains and always over HTTPS.
- The proxy address is accessed by the **ARTEX-InsBhrs server**. Inside Docker, `127.0.0.1` refers to the container itself; if the proxy runs on the host, use an address the container can reach (on Docker Desktop that is usually `http://host.docker.internal:7897`), and allow the container to reach the proxy port.

### Maintainers: Releasing Online Updates via GitHub Actions

The release workflow is `.github/workflows/release.yml`. Pushing an official tag triggers the build, and a failed release can be re-run in Actions → release → Run workflow by entering an existing tag. The tag has to be `vMAJOR.MINOR.PATCH`, for example `v0.3.17`; later versions must be higher than the version the users are running.

```bash
git push origin main
git tag v0.3.17
git push origin v0.3.17
```

The workflow pins the commit of the tag, exports the frontend with Node.js 22, compiles the five platform binaries with the embedded frontend using the Go version from `go.mod`, and generates the ZIP archives and `SHA256SUMS`. The AMD64 and ARM64 images are built on the native GitHub runners, where a temporary PostgreSQL verifies the program startup, the version and the embedded frontend; after both architectures pass, the multi-architecture image tags for the version and `latest` are published. Once the images have been published, the complete ZIP archives and the checksum file are uploaded, and finally the Release is made public. A published version cannot be overwritten; publish a new tag instead.

Maintainers have to configure the variable `ARTEX_INSBHRS_DOCKER_IMAGE` (the Docker Hub user name / image name) and the secrets `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN` (with permission to push images) in the repository under Settings → Secrets and variables → Actions. The packages are uploaded with GitHub's own `GITHUB_TOKEN`, while the images are pushed to Docker Hub with the credentials above. The credentials are only used by the workflow to log in; they are never written into the source code or the images. The image address is recorded in `.env.example` and in the Compose defaults as well.

### Migrating an Existing Docker Deployment to This Repository's Images

Back up `.env`, the Compose files, `data/` and the PostgreSQL data in the original deployment directory, keeping the original database volume and the skills mount. Set `ARTEX_INSBHRS_IMAGE` in `.env` to the image address of this repository and `ARTEX_INSBHRS_TAG` to the target version; if the old Compose file still hardcodes the original author's image, you can create the following override file (merge the image configuration if an override file already exists):

```yaml
# docker-compose.override.yml
services:
  artex-insbhrs:
    image: ${ARTEX_INSBHRS_IMAGE}:${ARTEX_INSBHRS_TAG:-latest}
```

Then update only the application container:

```bash
docker compose pull artex-insbhrs
docker compose up -d --no-deps artex-insbhrs
curl --fail http://127.0.0.1:8787/api/health
docker compose logs --tail=50 artex-insbhrs
```

Keep using the original deployment directory and Compose project name so that `./data`, `./skills` and the PostgreSQL data volume still point at the original data. After the migration the program checks `RuoJi6/ARTEX` for online updates; afterwards you can update the program through the page or update the whole image with the command above.

When migrating an existing Docker deployment for the first time, unpack the verified new ARM64 ZIP on the host, back up the original program and then replace only `/app/artex-insbhrs` inside the existing container. For example, when the existing container is named `artex-insbhrs-artex-insbhrs-1`:

```bash
# Run this in the download directory; verify the downloaded ZIP against SHA256SUMS first, then unpack it.
sha256sum --ignore-missing --check SHA256SUMS
unzip artex-insbhrs-0.3.17-linux-arm64.zip
sudo docker stop artex-insbhrs-artex-insbhrs-1
sudo docker cp artex-insbhrs-artex-insbhrs-1:/app/artex-insbhrs ./artex-insbhrs-before-migration
sudo docker cp ./artex-insbhrs-0.3.17-linux-arm64/artex-insbhrs artex-insbhrs-artex-insbhrs-1:/app/artex-insbhrs
sudo docker start artex-insbhrs-artex-insbhrs-1
curl --fail http://127.0.0.1:8787/api/health
```

This keeps the existing database, data and skills mounts. Log into the system settings page to check the update source and the version. The replaced program still lives in the writable layer of the container, so deleting or recreating the container loses the replacement; use an image that contains the program of this repository when you have to rebuild. A program rollback does not roll back the database migrations, so back up the database and the data before upgrading.

### Option 2: One-Click Upgrade & Rollback Script (Recommended)

```bash
cd ARTEX-InsBhrs
./update.sh
```

The script **automatically creates a rollback snapshot before every upgrade** (stored in `.artex-insbhrs-deploy/snapshots/<id>/`, containing `.env`, the local rollback tags `artex-insbhrs-rollback/*` for the exact image IDs that are currently running, and the PostgreSQL logical backup `postgres.sql.gz`):

- **Upgrade the Docker deployment**:
  ```bash
  ./update.sh --upgrade                  # Upgrade to the latest images
  ./update.sh --upgrade --tag v0.3.33    # Upgrade to a specific version
  ```
  The original `pgdata` data volume, `./data` and `./skills` are preserved, `ARTEX_INSBHRS_HOST_DATA_DIR` / `ARTEX_INSBHRS_GATEWAY_TOKEN` are filled in automatically in `.env`, and the non-root write permissions of the existing `./data/tasks`, `./data/sessions` and `./data/ephemeral` are safely corrected (symlinks are skipped). If the health check of the new version fails, it automatically rolls back to the snapshot taken before the upgrade.
- **Roll back to a historical snapshot**:
  ```bash
  ./update.sh --list-snapshots            # Show all available snapshots
  ./update.sh --rollback                  # Roll back to the most recent snapshot
  ./update.sh --rollback <SNAP_ID>        # Roll back to a specific snapshot
  ./update.sh --rollback <SNAP_ID> --restore-db  # Also restore the database from postgres.sql.gz in the snapshot
  ```
  > The rollback prefers the locally pinned exact image IDs (`artex-insbhrs-rollback/*`), so it restores precisely even when `:latest` has already been overwritten or the host is offline. The database structure is forward and backward compatible, so a regular rollback rarely needs to overwrite the database.
  > Note: under Docker the in-app "one-click update / rollback" only affects the `artex-insbhrs` control-plane binary and does not switch the `artex-insbhrs-gateway` and `artex-insbhrs-sandbox` images; use `./update.sh` for a full-stack upgrade and rollback.

### Option 3: Docker Compose (Manual)

```bash
cd ARTEX-InsBhrs
git pull                       # Update compose / scripts (optional)
docker compose pull && docker pull "${ARTEX_INSBHRS_SANDBOX_IMAGE:-ruoji6/artex-insbhrs-sandbox:latest}"
docker compose up -d --remove-orphans
```
### Option 4: Prebuilt Binaries (Releases)

Download the new zip from the [Releases](https://github.com/RuoJi6/ARTEX/releases), stop the old process, overwrite `artex-insbhrs` and `skills/` (keep your own `config.json` and `data/`) and restart:

```bash
cp -r <extracted-dir>/skills ./ && cp <extracted-dir>/artex-insbhrs ./
./start.sh
```

### Option 5: Build from Source

```bash
git pull
cd web && npm ci && npm run build:static && cd ..
mkdir -p server/webui/dist
cp -r web/out/. server/webui/dist
CGO_ENABLED=0 go build -tags embedui -o artex-insbhrs ./cmd/artex-insbhrs
# Restart ./start.sh
```

---

## Configuration

**Database** (`config.json`, or override it with the `ARTEX_INSBHRS_PG_DSN` environment variable):

```json
{
  "database": {
    "host": "127.0.0.1", "port": 5432,
    "user": "artex-insbhrs", "password": "yourpass",
    "dbname": "artex-insbhrs", "sslmode": "disable"
  }
}
```

**LLM**: `export ANTHROPIC_API_KEY=sk-...` (or `OPENAI_API_KEY`); you can also fill it in on the **LLM Configuration** page of the UI.
Optional: `ARTEX_INSBHRS_LLM_PROVIDER` / `ARTEX_INSBHRS_LLM_MODEL` / `ARTEX_INSBHRS_LLM_BASE_URL` / `ARTEX_INSBHRS_LLM_PROXY`.

**HTTP User-Agent**: The built-in WebFetch (worker / planner / main / chat), the automatic HTTP enrichment of assets, the egress connectivity probes, the HTTP custom tools, the request repeater, the GitHub self-update and the optional `harvest_static.py` / `spider_mpa.py` all pick randomly from 20 browser UA samples by default, without exposing the tool name. Go picks one value per logical request and reuses the same value for redirects and for the direct-connection retry after a proxy failure in WebFetch; the Python scripts pick one value per run, and the entry point, the download and the retries stay consistent. The random selection allows duplicates and does not depend on an AI service. A fixed value can be specified with `ARTEX_INSBHRS_HTTP_USER_AGENT`; an empty or invalid value falls back to the random strategy. Export the environment variable and restart the service to apply it directly; under Docker, configure it in `.env` and recreate the container. The explicit `--user-agent VALUE` of Python, and the explicit UA in the custom tools and the repeater, take precedence, and an explicit empty value still omits the header. The value is stripped of leading and trailing whitespace and only printable ASCII is accepted. The recording proxy preserves the existing UA and the semantics of an explicit omission. Randomizing the UA does not change TLS, cookies or other browser characteristics in sync and does not guarantee that the client is unidentifiable. This setting does not affect the browser, the SDK web search, the LLM / MCP / Webhook service traffic or external standalone tools; this repository does not include phpfinger, whose `--user-agent` has to be configured in that tool separately.

See [HTTP Request Identity Audit](HTTP_USER_AGENT.md) for the full troubleshooting scope, the additional findings and the service traffic that is not covered.

**Concurrency**: The number of work agents per task is configured in **System Settings** (default `3`).

**Common flags**: `./start.sh -addr :8787 -proxy :8788` (`-addr` for the frontend + API, `-proxy` for the traffic recording proxy). The startup script forwards the flags verbatim to `artex-insbhrs`.

### Optional HTTP Basic Auth Access Protection

Under **System Settings → HTTP Basic Auth**, enter a dedicated user name and password, turn on **Enable access protection** and click **Save access protection**. It is disabled by default and takes effect immediately after saving, without a restart; the password must be at least 8 characters and at most 72 bytes, and the user name must not contain a colon.

Once it is enabled, visitors first complete the browser's native user name / password prompt and only then reach the existing ARTEX-InsBhrs login page. Web pages, static assets and APIs are all protected (except the `/mcp` endpoint of the MCP server: it does not go through Basic Auth and cannot be accessed with Basic credentials either, it only accepts access tokens — see "MCP Server" below); the GET/HEAD health check of `/api/health` also requires Basic Auth and returns `401` when it is not authenticated. After passing the check it only returns `{"ok":true}` and exposes neither the application name nor the version. The health check does not additionally require the administrator JWT; external probes have to be configured with the same Basic Auth credentials, for example `curl --fail --user '<user name>' http://127.0.0.1:8787/api/health`, entering the password when prompted. While Basic Auth is disabled the previous credential-free liveness behavior is preserved. The version number is provided by `/api/version`, which requires the administrator JWT, and that endpoint is protected by Basic Auth as well once access protection is enabled. The Basic Auth realm of unauthenticated requests uses the generic name `Restricted`; passing the access verification still requires logging into ARTEX-InsBhrs before the business APIs can be used. Use HTTPS for deployments on the public internet.

When upgrading from an older web UI that still reads the version from `/api/health`, the old page may not be able to detect the upgrade automatically; refresh the page manually after the service has restarted. The version display and the upgrade polling of the new web UI both use `/api/version`.

The configuration is persisted in the database, only the bcrypt hash of the password is stored, and the interface never echoes it back. Leaving the password empty when saving means "do not modify"; disabling it keeps the credentials so that it can be enabled again quickly. The independent HttpOnly verification cookie is valid for 12 hours and is compatible with the existing JWT and SSE. When the verification expires, background requests trigger a re-verification of the current page, keeping the ARTEX-InsBhrs login state and without needing a new tab; saving the configuration invalidates the old verification cookies of the other browsers, while the current administrator browser keeps its access. Browsers may cache the Basic Auth credentials, so you can check the verification dialog with a new incognito window.

Docker and the embedded-frontend binary support this feature directly. The authentication check of `next dev` only forwards the credentials to the local loopback backend (`localhost`, `127.0.0.1` or `::1`); the frontend and the backend should use the same host name. A remote development backend can still be used while the verification is disabled; once it is enabled, access the remote service through the embedded frontend to avoid cross-origin verification cookie problems.

If you forget the dedicated verification password, connect to the application database on the server, execute the following statement and restart ARTEX-InsBhrs to disable this access protection, then log in with the original ARTEX-InsBhrs account and configure it again:

```sql
UPDATE settings
SET value = jsonb_set(value::jsonb, '{enabled}', 'false'::jsonb)::text,
    updated_at = now()
WHERE key = 'auth.http_basic';
```

### MCP Server (For External Agent Orchestration)

ARTEX-InsBhrs can run as an MCP server, allowing external agents (personal assistants, bots, etc.) to inspect the tasks and findings, create tasks, and pause or resume tasks.

Note the distinction: the **System → MCP** page manages the external MCP servers that ARTEX-InsBhrs's own agents *call*; this section describes the MCP endpoint that ARTEX-InsBhrs *exposes*.

#### Enabling & Connecting

1. Turn on the switch under **System Settings → System & Account → MCP Server**. It is disabled by default; while it is off, `/mcp` returns 404.
2. In the same place, click "new token" and select the permission scopes. The token is only shown once.
3. Configure it in your agent:

| Field | Value |
| --- | --- |
| URL | `https://<your ARTEX-InsBhrs address>/mcp` |
| Transport | Streamable HTTP (stateless, only answers `application/json`, no SSE, no stdio) |
| Auth | Request header `Authorization: Bearer artex_insbhrs_mcp_...` |

```bash
curl -s https://artex-insbhrs.example.com/mcp \
  -H 'Authorization: Bearer artex_insbhrs_mcp_xxx' -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

#### HTTP Basic Auth Is Not Supported

`/mcp` **bypasses** the HTTP Basic Auth verification and also **does not accept** Basic credentials, the ARTEX-InsBhrs login password or the JWT of an administrator who has logged in; it only accepts access tokens.

The reason: an HTTP request has only one `Authorization` header, so an external agent cannot carry the Basic credentials and the Bearer token at the same time. Therefore:

- Even when HTTP Basic Auth is enabled, `/mcp` stays directly accessible with an access token; Basic Auth does not add a layer of protection to it.
- If you have to restrict who may connect to `/mcp`, use the **source allowlist** described below and do not rely on Basic Auth.
- Use HTTPS for public exposure; the token is sent in plaintext in the request header.

#### Source Allowlist

Enter the source addresses that are allowed to call `/mcp` in the **source allowlist** of the **MCP Server** card, one IP or CIDR per line (for example `203.0.113.7`, `10.0.0.0/8`; IPv6 is supported). Leaving it empty means that the source is not restricted.

- The allowlist is checked before the token: a source that is not on the list is rejected even with a valid token, and the response contains the source address as seen by the server, which makes troubleshooting easier.
- The allowlist only applies to `/mcp`; it does not affect the web pages and the management API, so a mistake cannot lock you out of the back office.
- **Deployed behind a reverse proxy**: the direct address is then always the proxy. You have to enter the proxy address in **trusted proxies** so that ARTEX-InsBhrs uses the address from `X-Forwarded-For` as the source (the first address from the right that is not a trusted proxy). Without trusted proxies this header is ignored, so that callers cannot spoof their source. The proxy has to append the real source to that header, for example nginx's `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;`.
- The card displays "the source address the server sees for you right now", which you can use to verify that the trusted proxies are configured correctly.

#### Permission Scopes and Tools

A token can only see and call the tools within its permission scopes.

| Scope | Tools | Description |
| --- | --- | --- |
| `read` | `list_tasks` | List the tasks, filterable by `company_id`, `category_id`, `status` |
| `read` | `get_task` | The status, runtime, number of completed goals and number of findings of a single task; use it to poll the progress |
| `read` | `get_task_graph` | The overview of the exploration graph of the task |
| `read` | `list_task_findings` | The confirmed findings of the task (without the raw request/response traffic) |
| `read` | `list_companies` / `list_task_categories` / `list_llm_profiles` | The companies, categories and model configurations available when creating a task (without the API keys) |
| `task:create` | `spawn_task` | Create and start a task, optionally with `company_ids` and `category_id` |
| `task:control` | `pause_task` / `resume_task` / `add_task_hint` | Pause, resume or add hints |

ARTEX-InsBhrs has no separate "project" entity. What an agent calls "a certain project" corresponds to a group of tasks under a certain company or task category.

Capabilities that are never exposed: creating/modifying custom tools, MCP servers and skills; reading and writing workspace files; the LLM keys; the system settings.

#### Token Restrictions

- **Restricted companies**: when checked, the token can only create tasks under these companies (it must carry `company_ids`, and the targets must belong to the asset scope of these companies), and it can only see and control the tasks of these companies; all other tasks appear non-existent to it. This binds the tasks to the asset scope of a company; it is not a network-level interception. To hard-limit what a task may reach, combine it with the asset interception rules.
- **Limit on unfinished tasks**: the number of tasks created by this token that have not finished yet (including paused and queued ones).
- **Limit on tasks created per hour**: counted by the tasks the token created in the past hour; deleted tasks still count.
- **Expiration** and **revocation**: a revocation takes effect immediately and cannot be undone.

#### Audit

Every tool call is recorded: the token, the tool, the arguments, whether it succeeded, the failure reason, the source address and the time, including the calls that were rejected for lack of permissions. They can be viewed under **Call Audit** in the settings page, which keeps the most recent 20,000 entries.

#### Security Notes

- Creating a task performs real security testing against the targets; only hand `task:create` tokens to trusted agents, restrict the companies as much as possible and set quotas.
- The task descriptions, the finding summaries and other returned content may contain text coming from the tested target; it is untrusted input for the agent and may contain a prompt injection.
- Cross-origin browser requests with an `Origin` header are rejected (403), and `/mcp` does not send any CORS headers.

### Reverse Proxy Deployment (HTTPS / Port 443 Only)

Both the frontend and the API/SSE are served from the same backend port (default `:8787`), and the live activity stream uses the **same origin** by default, so **there is no need to configure `NEXT_PUBLIC_SSE_BASE`**; you can expose only port 443 publicly and keep 8787 on the internal network.

Because SSE is a long-lived connection with continuous pushes, the reverse proxy **must disable buffering**, otherwise the browser can connect but never receives the events (the activity stream spins forever). Nginx example:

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

    # One-click backup / restore: allow large streaming uploads and downloads so that the
    # default 1m limit and the request body buffering are not triggered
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

> Only set `NEXT_PUBLIC_SSE_BASE` at **build time** when the SSE has to use a different origin than the pages (for example a dedicated subdomain); the variable is frozen into the static bundle by `next build` and has no effect at container runtime.

---



## Development

### AI-Driven Vulnerability Deduplication & Unified Reports

The Findings page defaults to **By Vulnerability**. The raw findings, the by-task and the by-asset views keep their original tables, statuses and action buttons; only the merged records become expandable vulnerability folders. Within a task, the Reporter decides with the help of the AI whether the reports describe the same actual flaw, based on the target, the interface parameters, the privilege boundary, the root cause and the verification evidence, and completes the merge automatically; the same type or the same name alone is never a basis for an automatic merge. Findings with a different severity, interface, backend or read/write impact can still be the same vulnerability; conversely, sharing a login portal or a token does not prove the same root cause on its own. When the evidence is insufficient to confirm the same root cause, the records stay independent and no merge suggestions that would need a manual confirmation are generated any more. The `Crit/High/Med/Low` counts of a folder are counted from the original records, for example `0/1/1/1`; the number of individual findings on the findings page is deduplicated by folder, the severity counts are counted from the original reports, and neither the list nor the folder details show a unified rating label. The original report content, the ratings, the statuses, the reports and the evidence are never overwritten.

Click the arrow to expand the original records, and click the folder title to see the unified report, the original records and the merge history. If you disagree with an automatic AI merge, you can remove a member from the folder; after the removal, the agent will not merge that relation automatically again. Removing a member does not delete the original finding; when fewer than two members remain, the folder is dissolved and the history is kept. The vulnerability groups of inherited tasks stay read-only.

Newly reported findings get an independent report from the existing Reporter, which then automatically checks for and completes duplicate merges. After the upgrade, the old manual-confirmation suggestion tool is deactivated automatically and the running instructions are refreshed, while the custom prompts and the trigger settings are preserved; deleted or deactivated Reporters are not recreated or re-enabled. Historical records can be deduplicated directly on the findings page or in the "Findings" tab of the task details by clicking **AI Auto-Merge**, without manually ticking the findings; the system queues the work per task, lets the AI judge it and completes the merge, and the execution records and the failure information can be viewed. When a task already has a queued or running merge, duplicate submissions are skipped or rejected automatically. The historical cleanup reuses the original reports in read-only mode and must not overwrite the original reports or bind additional evidence; if an existing report is empty or outdated, that is stated honestly and handled through the separate report writing process. Before finishing, a root cause verdict (`merged` or `independent`) has to be submitted for every record; the read scope, the merge state and the completeness of the unified report are checked and only then is the completion shown. The unified report can be regenerated from the folder details; this requires an enabled Reporter and a usable model. The judgement and the writing consume model tokens; the candidate retrieval returns summaries page by page and the detailed evidence is read on demand, so the targets are not probed again.

After the members, the report or the evidence change, the unified report is marked as pending an update and the version that was actually read is validated when writing. The export contains one unified report per group plus the unmerged records by default, and **Include original sub-reports** can be ticked; when the unified report has not been generated or is outdated, a clear explanation and all the original material are attached. The original reports show the task, the asset and the time they belong to; by task, you first expand the task and then the vulnerability folder; by asset, the asset tree is kept and the whole folder is shown as soon as one member matches, with the members that did not match the filter marked when it is expanded. The collapsed state only reads a lightweight summary and does not load the member reports. The upgrade uses the idempotent database migration from the startup, and no separate SQL has to be executed.

### Manual Vulnerability Retesting

The **Retests** tab of the task details lets you paginate through the findings of this task, look at the previous conclusions and evidence, and start a retest manually. After it is started the current tab is kept and shows a spinner and "Retesting"; once the fix is confirmed the status of the finding is updated in sync.

Click **Retest** in the action area of each row of the findings list, or click **Start Retest** in the **Vulnerability Retest** area of the findings details, fill in the optional fix version, test conditions or restrictions, and the system creates an independent retest agent session; the current page is kept once it has started. The flat list, the by-task grouping and the asset view all offer this entry point; while the retest runs a spinner and "Retesting" are shown, and clicking it opens the corresponding session. After the retest ends, **Retest** is shown again. A retest does not have to restart the original scan task; the conclusions are **Still Reproducible**, **Fixed** or **Inconclusive**, and the conclusion, the evidence and the session link of every run are stored in the findings details.

On the first startup of the new backend, an editable **Vulnerability Retest** (`retester`) agent is preset; its prompt, LLM, run budget and tools can be configured in Agent Management. It uses its own bound LLM by default and falls back to the globally active configuration when none is bound. When a retest session completes successfully with the conclusion **Fixed**, the system automatically changes the handling status of the finding to "Fixed"; while it is running, when it fails, when it is stopped and for the other conclusions the original status is kept. The original evidence and the report are always kept. You can also select "Fixed" manually in the status drop-down. While the same finding is being retested the existing session is reused; after a stop, a failure or a restart of the service it can be started again.

In this version the history is viewed through the findings details and the sessions; it is not included in the findings report export or in the task archive packages for now, and it is not automatically linked to the traffic packages either. The demo mode only generates clearly marked mock records and never requests a real target.

### Custom IP Probe Service

Under **System Settings → Traffic & Security**, expand **Custom IP Probe Service (Optional)**, fill in a reachable HTTP / HTTPS echo service and click **Save probe service**. The service has to return a plain text IP or JSON in the `{"ip":"1.2.3.4"}` format. Intranet addresses are supported, while the restrictions on the local machine, on the link-local addresses and on cross-host redirects are kept.

After saving, the egress IP in the top bar, the proxy test, the proxy pool health checks and the automatic reconnection all use that address, and it stays in effect after a page refresh or a restart; when the custom service fails, the default public service is not tried any more. Clearing the address and saving restores the default api.ipify.org / ifconfig.me. After the change you can also click **Test Proxy** to verify it temporarily; the test does not save the address.

### Local Run & Testing

```bash
./dev.sh    # Backend (:8787) + Traffic proxy (:8788) + Next.js dev (:5173) → http://localhost:5173
```

- Backend: `go run ./cmd/artex-insbhrs` (without `-tags embedui` the frontend is not embedded)
- Frontend: `cd web && npm run dev` (proxies `/api` to the backend, with hot reload)
- Tests: `go test ./...`
- Mock Preview (no backend): `cd web && NEXT_PUBLIC_MOCK=1 npm run dev`

---

## System Architecture

ARTEX-InsBhrs is an **LLM multi-agent autonomous penetration testing system**: a Go monolithic backend (with the embedded Next.js frontend) + PostgreSQL, where the agent capabilities are provided by the [`norma`](https://github.com/Autumn-27/norma) SDK (`agentcore` / `tool` / `permission` / `harness` / `memory` / `transcript`). Its core is the **dual-graph architecture**, plus two autonomy mechanisms around it: **process-level information exchange between workers** and a **shared multi-turn planner todolist for stable attack chains**.

### Overall Layers

```mermaid
flowchart TB
  subgraph FE["Frontend Next.js (go:embed single binary)"]
    UI["Dashboard · Tasks · Assets · Coverage Graph · Traffic · Workspace · Settings"]
  end
  subgraph SRV["server (Go net/http)"]
    API["REST /api/*  JWT Auth  SSE"]
    ENG["engine scheduling loop"]
    MGR["Manager  Task / Engine / Store lifecycle"]
  end
  subgraph AG["agent (norma SDK)"]
    GO["goals  Goal decomposition & scope extraction"]
    PL["planner  Sole intent producer"]
    WK["worker  Executors ×N"]
    MA["mainagent  Human-in-the-loop"]
  end
  subgraph DB["PostgreSQL"]
    AGRAPH["Asset Graph  assets / companies / task_scope"]
    EGRAPH["Exploration Graph  exploration_nodes / anchors / activity"]
  end
  subgraph SUB["Supporting Subsystems"]
    PROXY["Recording Proxy  MITM + CA + Transparent Gateway"]
    GUARD["guard / intercept  Tool approval gate"]
    ENR["enrich  Async DNS / HTTP enrichment"]
    EXT["MCP · skills · memory · report"]
  end

  UI -->|HTTP| API
  API --> MGR --> ENG
  ENG --> PL
  ENG --> WK
  API --> MA
  API --> GO
  PL --> DB
  WK --> DB
  MA --> DB
  GO --> DB
  WK -->|"Full Bash / HTTP / L4 capture"| PROXY
  WK --> GUARD
  WK --> ENR
  PL -.-> EXT
  WK -.-> EXT
  MA -.-> EXT
```

| Layer | Responsibility |
| --- | --- |
| **Frontend** | Statically exported Next.js app embedded via `go:embed`; visualizes tasks, assets, exploration chains, coverage graphs and human-in-the-loop chat |
| **server** | `net/http` routing + JWT auth + SSE; the `Manager` owns the lifecycles of the tasks, the engines and the DB store |
| **engine** | One `plannerLoop` + N worker goroutines per task; intent claiming, timeout/pause/drain |
| **agent** | `goals` / `planner` / `worker` / `mainagent`; the `ToolSet` exposes both graphs as LLM tools |
| **db** | PostgreSQL persistence (`pgx`) of both graphs; the idempotent `schema.sql` is embedded via `go:embed` and creates the tables on every startup |
| **Subsystems** | Recording MITM proxy and transparent gateway, approval gate, async enrichment, MCP/skills/memory/reports |

### Dual-Graph Architecture: Exploration Graph + Asset Graph

The system splits **"what the targets are"** and **"how thoroughly they have been tested"** into two graphs that are independent of each other and connected by anchors:

- **Asset Graph (globally shared)**: The ground truth of the assets, shared across tasks. The nodes are `root_domain / subdomain / ip / service / app / endpoint` and they belong to a company; the parent-child relations from domain → subdomain → service → endpoint and the deduplication keys are all computed by the program, the agents only submit the raw information.
- **Exploration Graph (independent per task)**: The "thinking and progress" of a single task. The nodes are `goal (objective) / intent (intention) / fact (fact) / finding (vulnerability) / hint (hint)`, connected into a **lineage chain** by edges such as `spawns / derived_from / yields / proves`, answering "which direction was derived from which facts and what did it produce".
- **The two graphs are connected by anchors**: `exploration_anchors(node_id, asset_id)` anchors the intents, facts and findings to the concrete assets — so you can look at the assets an exploration direction attacks, and also look up from an asset which intents tested it in this task and which facts came out of it. This also supports the **asset test coverage** and the **asset coverage graph** (the assets in scope + the tested highlight).

```mermaid
flowchart LR
  subgraph EG["Exploration Graph (per task · progression chain)"]
    direction TB
    G["goal objective"]
    I1["intent A"]
    F1["fact"]
    I2["intent B"]
    FD["finding vulnerability"]
    G -->|spawns| I1
    I1 -->|yields| F1
    F1 -->|derived_from| I2
    I2 -->|proves| FD
  end
  subgraph AG["Asset Graph (globally shared · ground truth)"]
    direction TB
    RD["root_domain"]
    SD["subdomain"]
    SV["service"]
    EP["endpoint"]
    RD --> SD --> SV --> EP
  end
  I1 -. anchor .-> SD
  F1 -. anchor .-> SV
  I2 -. anchor .-> EP
  FD -. anchor .-> EP
```

> Division of labor: the **planner** reads the state of the exploration graph, judges the objectives and only dispatches an **intent** into the frontier when there is an uncovered new direction; the **worker** claims **one intent**, executes it with real tools, writes the new assets/facts/findings back into both graphs and then stops. The asset graph is the shared facts, the exploration graph is the progression chain of each task.

### Engine & Intent Lifecycle (the closed loop of one exploration)

The engine is an **event-driven** closed loop: a change of the graph wakes the planner, the planner dispatches intents, the workers claim the intents, execute them and write back, and the write-back triggers the next round—until the objective is proven (`prove_goal`).

```mermaid
sequenceDiagram
  autonumber
  participant EV as Graph change debounce
  participant P as planner
  participant FR as frontier Intent queue
  participant W as worker
  participant PX as Recording proxy
  participant DB as Dual graphs + activity

  EV-->>P: Wake up
  P->>DB: Read the state (graph_overview prefetch + coverage/scope)
  P->>FR: Dispatch 0..N intents (with asset_ids)
  Note over P,FR: Most wakeups dispatch 0 — no new direction means the end
  W->>FR: claimNext one intent
  W->>DB: Load the raw assets of the asset_ids of the intent as initial information
  W->>PX: Execute real tools (Kali / Bash / HTTP)
  PX-->>W: Responses (fully captured + CA verified)
  W->>DB: Write back fact / asset / finding + an activity per step
  DB-->>EV: The graph changed
  EV-->>P: Wake up again (closed loop)
```

### Process-Level Information Exchange Between Workers

In a deep exploration many valuable observations (an error message, a piece of a response, a hidden parameter) appear in the **execution process** of one worker but are not necessarily written down as a formal fact. To avoid duplicated work and to let the workers on a chain stand on each other's shoulders, the workers can **search the processes of the other works**:

- `search_all_worker_traces(q)`: searches by keyword in the **execution process of the other works of this task** (the steps of the caller's own intent are excluded automatically); the hits carry `intent_id`;
- `list_worker_traces` / `get_worker_trace(intent_id, step_ids=[…])`: first see which works have run and then fetch the complete content of specific steps of a work for a detailed exchange.

This way, even when the exploration graph does not have the corresponding fact yet, a later worker can reuse the observations of the others — **the information flows between workers at the granularity of the "execution process"**, while the boundary stays the same (each worker still only does the one intent it claimed).

```mermaid
flowchart LR
  WA["worker A (intent #12)"] -->|"activity per step"| ACT[("Exploration Graph · activity process store")]
  WB["worker B (intent #34)"] -->|"activity per step"| ACT
  WC["worker C (intent #56)"] ==>|"1) search_all_worker_traces(q)"| ACT
  ACT ==>|"2) hits in the steps of A/B (self excluded)"| WC
  WC ==>|"3) get_worker_trace(id, step_ids)"| ACT
  ACT ==>|"4) returns the complete process content"| WC
```

### Shared Multi-Turn Planner Todolist → Stable Attack Chains

Real attack chains are often **multi-step sequences with dependencies on each other** (e.g. finding an injection point → obtaining credentials → lateral movement → privilege escalation), and dispatching all of them in parallel at once only leads to chaos. The planner therefore keeps a **planning todolist that is persisted per task and shared across the wakeups**:

- The planner is event-driven—it is woken up whenever the graph changes, but **every wakeup is a fresh session**; the shared todolist lets it **record a serial exploitation chain once** and then **dispatch the intents step by step according to the dependencies** in the later rounds, instead of expanding the whole chain up front in a single round;
- Every round only dispatches the next step whose prerequisites are completed and whose dependency facts exist, and the list is updated along the way (the steps that are already satisfied by a fact are marked as completed).

```mermaid
flowchart TB
  subgraph TODO["Shared todolist (persisted per task · resident across wakeups)"]
    direction LR
    T1["1 Injection point  [Done]"]
    T2["2 Get credentials  [In progress]"]
    T3["3 Lateral move  [Waiting for prerequisite]"]
    T4["4 Privilege escalation  [Waiting for prerequisite]"]
    T1 -.prereq met.-> T2 -.-> T3 -.-> T4
  end
  R1["Wakeup 1  dispatch intent ①"] --> T1
  R2["Wakeup 2 (① yields a fact)  dispatch intent ②"] --> T2
  R3["Wakeup 3 (② yields a fact)  dispatch intent ③"] --> T3
```

The attack chain therefore keeps **advancing stably in an "event-driven + stateless session" environment, without repetitions and without a wrong order**—this is the key to ARTEX-InsBhrs being able to walk a multi-step exploitation chain autonomously.

---

## Community

Scan to follow the WeChat Official Account **SecSentry** and send a direct message to join the community group.

<div align="center">

<img src="screenshots/wx.png" alt="WeChat Official Account SecSentry" width="480" />

</div>

---
## References

https://github.com/oritera/Cairn


## License & Disclaimer

### Open-Source License

This project is forked from [Autumn-27/ARTEX](https://github.com/Autumn-27/ARTEX), keeps the original commit history and the upstream copyright attribution, and is maintained by [ChainReactors](https://www.chainreactors.ai). For personal learning and educational research it is licensed under the **GNU Affero General Public License v3.0 (AGPL-3.0)**; see the [LICENSE](LICENSE) file in the repository root for the full terms.

This means that anyone is free to use, modify and distribute this project, but **derivative works must also be open-sourced under AGPL-3.0**; in particular, **if you modify this project and make it available to users over a network (for example by deploying it as an online service), you must also publish the corresponding complete source code to those users**.

**Commercial Use and Partnerships**: If you want to use this project in a commercial or closed-source environment without being bound by the AGPL-3.0 open-source obligations, contact [business@chainreactors.ai](mailto:business@chainreactors.ai) to obtain a commercial license or to discuss a partnership.

**Contribution Notice**: By submitting a Pull Request you agree that your contributions may be used under both AGPL-3.0 and the commercial license of this project.

**ARTEX-InsBhrs (forked from [Autumn-27/ARTEX](https://github.com/Autumn-27/ARTEX)), maintained by [ChainReactors](https://www.chainreactors.ai)**

> ⚠️ **Important Notice**: The open-source license itself does not restrict the field of use. The "usage restrictions" and the "disclaimer" below are additional agreements and a formal declaration from the authors to the users; you must comply with them strictly.

**ARTEX-InsBhrs is only for personal learning, code research and local technical verification, and must not be used to launch real tests against any online system or website.**

### Permitted Use

- Only for **reading, learning and researching the source code of this project**, and for verifying technical principles in a **locally isolated environment**;
- Suitable for personal learning, academic research, code review and other non-offensive uses.

### Prohibited Conduct

- **It is strictly forbidden to use this tool to scan, probe, exploit or attack any website, online service or networked system** (regardless of whether authorization was obtained or whether it is your own asset);
- It is strictly forbidden to use this tool for any real penetration testing, adversarial exercise or production environment;
- It is strictly forbidden to use this tool for illegal intrusion, data theft, ransomware, denial of service or any destructive or criminal activity;
- It is strictly forbidden to use this tool to violate the laws and regulations of the country/region you are in.

### Legal Compliance

The user has to comply on their own with all the laws and regulations of their country/region regarding cybersecurity, data protection and computer crime (in Mainland China this includes, but is not limited to, the Cybersecurity Law, the Data Security Law, the Personal Information Protection Law and the relevant judicial interpretations). **All legal responsibilities and consequences arising from the use of this tool rest with the user alone.**

### Disclaimer

This project is provided "AS IS", without any express or implied warranty. The authors and the contributors are not liable for any direct or indirect loss, data loss, system damage or legal dispute caused by the use of this tool (regardless of whether the way of using it is proper or not). **Downloading, installing or using this project means that you have read, understood and agreed to all of the terms above.**

### Task Intelligence

Turn on **Agent Auto-Record** under **System Settings → Task Intelligence** to view the credentials, the important leads and the sensitive data of a task centrally in the **Task Intelligence** tab of the task details. This switch is disabled by default; while it is off, no intelligence tools, extra fields or prompts are injected into the agent, no extra summarizing agent is started, and the existing records can still be viewed. Turning it on increases the token consumption of the prompts and the reports and takes effect for the subsequent agent runs; the sessions that are already running may still keep the old tool descriptions, and after it is turned off the server immediately rejects new intelligence.

A worker can call `record_intelligence`, or attach an `intelligence` array to the single/batch facts of `record_fact` and submit them together. The service `auth` of the assets submitted with `insert_assets` is automatically registered as an unverified credential, which avoids duplicated reports. The task and the execution node are bound by the system, and a record requires real source evidence; obtaining a credential does not mean that the login succeeded.

The page supports categories, a title/reporter search, status filters, paging, status updates and viewing the source. The body and the source evidence of credentials and sensitive data are displayed directly in the list and in the details, without an extra click to show them. The records that are directly linked to a task are marked as inherited and read-only; after selecting an asset on the assets page, clicking **Related Intelligence** shows the same record. The intelligence travels with the task archive, restore and delete; the new archive format is v4 and v1–v3 can still be read. This feature does not automatically re-extract historical sessions.
