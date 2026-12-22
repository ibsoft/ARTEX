# Local installation on Linux (without Docker)

This guide installs and runs ARTEX-InsBhrs directly on a Linux host — for example **Kali Linux** — with no Docker, no sandbox container and no transparent gateway. The control plane runs as a normal process and the bundled skills execute real tools directly on the host.

For the containerized deployment (recommended for isolation), see [README.md](../README.md) §2–3. A Greek-language overview is available in [README_EL.md](../README_EL.md).

> **Isolation warning:** local mode removes the sandbox boundary, the gateway, the transparent proxy and per-task container resource limits. Tool commands run with the privileges of the service user that started `artex-insbhrs` (the automated installer creates a dedicated non-root `artex-insbhrs` system user). Prefer a dedicated or disposable VM/session for engagement work.

---

## 0. Automated unattended installation (`setup.sh --local`)

For a fully unattended install (no prompts), run from the repository on Kali/Debian/Ubuntu with systemd:

```bash
sudo bash setup.sh --local
```

It performs all of the following and is safe to re-run:

- installs apt dependencies and available Kali security tools (`nmap`, `sqlmap`, `nuclei`, `netexec`, `ffuf`, ...);
- installs Go 1.26.10 and Node.js 22 if the system versions are older;
- starts PostgreSQL and idempotently creates the database role/database;
- builds the web frontend and the embedded single binary;
- creates two isolated Python venvs under `/opt/artex-insbhrs` (`venv` for the main toolchain, `venv-bbot` for bbot, which pins older dependencies);
- writes `/opt/artex-insbhrs/config.json`, `/etc/artex-insbhrs/artex.env`, and the systemd unit `artex-insbhrs.service`;
- starts the service, waits for `/api/health`, and initializes the admin password;
- writes root-only credentials to `/etc/artex-insbhrs/credentials` (mode 600).

Useful options (all optional; defaults are used otherwise):

```bash
sudo bash setup.sh --local \
  --install-dir /opt/artex-insbhrs \
  --admin-pass 'your-admin-password' \
  --db-pass 'your-db-password'
```

Other options: `--source-dir`, `--service-user`, `--db-host`, `--db-port`, `--db-name`, `--db-user`, `--port`. Run `bash setup.sh --help` for the full list. If `--admin-pass`/`--db-pass` are omitted, strong random passwords are generated and saved in `/etc/artex-insbhrs/credentials`. Re-running preserves an already initialized admin password and existing data; use the manual steps below if you prefer to control each step yourself.

---

## 1. Requirements

| Requirement | Version | Notes |
| --- | --- | --- |
| Linux | x86_64 or arm64 | Tested with Debian / Kali Linux |
| Go | 1.26.10+ | `go.mod` pins the toolchain version |
| Node.js | 22+ | Only needed to build the embedded frontend; not needed to run a release binary |
| PostgreSQL | 14+ | Required — SQLite alone is not enough |
| `git`, `curl`, `unzip` / `tar` | — | For the install and update scripts |
| Target toolchain | — | `nmap`, `curl`, `python3`, and the tools used by `./skills` |

Host ports: `8787` (console/API) and `8788` (traffic recording proxy). In pure local mode the transparent gateway is unavailable, so raw TCP/UDP/DNS egress is not funneled through a gateway.

---

## 2. Install prerequisites (Kali Linux / Debian)

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y postgresql git curl wget unzip tar \
                   build-essential libpq-dev nodejs npm

# Check the Go version required by go.mod (1.26.10+)
go version
```

If `go version` is older than `1.26.10`, install the official toolchain into `/usr/local/go`:

```bash
wget https://go.dev/dl/go1.26.10.linux-amd64.tar.gz
sudo rm -rf /usr/local/go
sudo tar -C /usr/local -xzf go1.26.10.linux-amd64.tar.gz
echo 'export PATH=/usr/local/go/bin:$PATH' | sudo tee /etc/profile.d/go.sh
. /etc/profile.d/go.sh
go version
```

Kali's `apt` Node.js package may also be older than 22. If `node --version` is below 22, install Node 22 from NodeSource or the official Node tarball before building the frontend.

---

## 3. Set up PostgreSQL natively

> README §3.5 ("Option 5") starts PostgreSQL with `docker run`. On a host without Docker, follow these apt steps instead.

```bash
sudo systemctl enable --now postgresql

sudo -u postgres psql -c 'CREATE USER "artex-insbhrs" WITH PASSWORD "change-me";'
sudo -u postgres psql -c 'CREATE DATABASE "artex-insbhrs" OWNER "artex-insbhrs";'
```

Use a strong password in place of `change-me`. PostgreSQL 14+ listens on `127.0.0.1:5432` by default.

---

## 4. Install and start ARTEX (as your non-root user)

### 4.1 Installer (recommended)

```bash
git clone https://github.com/ibsoft/ARTEX.git ARTEX
cd ARTEX
./install.sh --local
```

When prompted:

1. Select **1) Connect to an existing PostgreSQL** (option 2 requires Docker).
2. Enter host `127.0.0.1`, port `5432`, user `artex-insbhrs`, password `change-me`, database `artex-insbhrs`, sslmode `disable`.

The installer generates `config.json`, builds the static frontend (if `npm` is present) and the embedded single binary `artex-insbhrs`, and starts `./start.sh`.

### 4.2 Manual build (alternative)

```bash
cd web && npm ci && npm run build:static && cd ..
mkdir -p server/webui/dist
cp -r web/out/. server/webui/dist

CGO_ENABLED=0 go build -tags embedui -o artex-insbhrs ./cmd/artex-insbhrs

cp config.example.json config.json
# Edit config.json:
#   database.port     = 5432        (the example file uses 5433)
#   database.password = change-me
```

Only `-tags embedui` embeds the web UI into the binary. Without `npm`, omit steps 1–2 and build with `CGO_ENABLED=0 go build -o artex-insbhrs ./cmd/artex-insbhrs`, then run the frontend dev server separately (`npm run dev` in `web/`).

### 4.3 Run it

```bash
export ARTEX_INSBHRS_SANDBOX_MODE=local
./start.sh
```

Or as a background daemon:

```bash
nohup ./start.sh >artex-insbhrs.log 2>&1 &
```

Use `./start.sh` (not the binary directly): it is the supervisor script that handles clean shutdown and the exit-code `75` restart used by one-click updates. At startup the log should show:

```
[sandbox] mode=local (set ARTEX_INSBHRS_SANDBOX_MODE=docker to enable container isolation)
```

Local mode is also the default when `ARTEX_INSBHRS_SANDBOX_MODE` is unset; setting it explicitly makes the intent clear.

### 4.4 Paths and environment

| Setting | Default | Notes |
| --- | --- | --- |
| `config.json` | `./config.json` next to the binary | Override with `ARTEX_INSBHRS_CONFIG`; only database + `skill_dir` live here |
| Database | `config.json` database block | `ARTEX_INSBHRS_PG_DSN` takes priority over `config.json` |
| Data directory | `./data/` next to the binary | Override with the `-data <dir>` flag |
| Skills directory | `./skills/` next to the binary | Override with `ARTEX_INSBHRS_SKILL_DIR` or `skill_dir` in `config.json` |
| Listen address | `:8787` | Override with `-addr :9000` |
| Recording proxy | `127.0.0.1:8788` | Override with `-proxy`; pass an empty string to disable |
| Sandbox mode | `local` | Set `ARTEX_INSBHRS_SANDBOX_MODE=local` explicitly |
| Tool limits | 2048 MiB / 120 s | `ARTEX_INSBHRS_TOOL_MEMORY_LIMIT_MB`, `ARTEX_INSBHRS_TOOL_TIMEOUT_S`, `ARTEX_INSBHRS_TOOL_PIDS_LIMIT` |
| LLM defaults | *(empty)* | `ARTEX_INSBHRS_LLM_PROVIDER`, `_MODEL`, `_BASE_URL`, `_PROXY`; otherwise configure in the UI |

---

## 5. Tools on the host (instead of the sandbox image)

The Docker image (`Dockerfile.sandbox` + `scripts/sandbox-toolchain.sh`) bundles the tools referenced by `./skills`. On a native Kali install you supply those tools on the host instead.

Kali already ships most of them. Install the standard metapackage or a targeted set:

```bash
# Full Kali headless toolset (large)
sudo apt install -y kali-linux-headless

# Or install only what you need, for example:
sudo apt install -y nmap masscan sqlmap hashcat hydra john medusa \
                   impacket-scripts enum4linux responder nikto wpscan \
                   sslscan testssl.sh whatweb dirsearch feroxbuster \
                   smbclient ldap-utils rpcbind nfs-common netcat-openbsd
```

Check the tools your skills actually call:

```bash
for t in nmap sqlmap nuclei httpx ffuf impacket-secretsdump certipy \
         netexec nxc bloodhound-python bloodyAD mitm6 coercer \
         gowitness dalfox wpscan hashcat hydra responder; do
  command -v "$t" >/dev/null 2>&1 || echo "MISSING: $t"
done
```

### Important: do not run `scripts/sandbox-toolchain.sh` wholesale on Kali

That script is written for a clean Debian Bookworm container. It pins `impacket==0.12.0`, `certipy-ad==5.0.3` and `setuptools<81`, and writes into `/usr/local/bin`, `/opt`, `/usr/local/share` and isolated venvs. Running it as `root` on Kali can conflict with Kali's apt-managed Python packages and overwrite existing `/opt` directories.

Instead:

- Install CLI tools with Kali `apt`.
- Install Python-only tools in an isolated venv or with `pipx`, e.g.:
  ```bash
  sudo apt install -y pipx
  pipx install netexec
  pipx install certipy-ad
  pipx install bloodhound
  ```
- Cherry-pick individual single-file helpers from the URLs in `scripts/sandbox-toolchain.sh` (e.g. `printerbug.py`, `pywhisker.py`, `jwt_tool.py`, `gpp-decrypt`, `searchsploit`) into `~/.local/bin` and make them executable.
- If raw SYN/UDP/ICMP scans fail, grant the capability on the host binary:
  ```bash
  sudo setcap cap_net_raw+ep "$(command -v nmap)"
  ```

Tools that are Windows-host-only (`Rubeus.exe`, `SharpHound.exe`, `Certify.exe`, `mimikatz`, `wmic`, `reg`, `netsh`), macOS-only (`otool`, `codesign`, `lipo`), commercial (`idat64` / IDA Pro) or device-side (`frida-server`) are unavailable on Kali as well. The full list of intentional exceptions is written to `/opt/artex-tools/UNAVAILABLE.txt` in the Docker image and is maintained at the bottom of `scripts/sandbox-toolchain.sh`.

---

## 6. First run

1. Open **http://localhost:8787** — on the first visit you are redirected to `/setup` to set the administrator password.
2. Sign in as `ARTEX-InsBhrs` (the case matters).
3. Configure your LLM provider/credentials in the UI (or via the `ARTEX_INSBHRS_LLM_*` environment variables).
4. Check **System → Sandbox** and **System → Settings**: confirm `local` mode and that tool limits fit your host.
5. Verify health: `curl -i http://localhost:8787/api/health`.
6. Before exposing the console beyond localhost, put it behind HTTPS and enable HTTP Basic Auth — see [README.md](../README.md) §8 and §14.

---

## 7. Updating a local installation

```bash
./update.sh --local
```

This syncs the repository, backs up the current binary to `./artex-insbhrs.old`, rebuilds the frontend and binary, and asks you to restart `./start.sh`. To roll back: `mv ./artex-insbhrs.old ./artex-insbhrs` and restart. Database schema migrations run automatically on startup.

---

## 8. Troubleshooting

| Symptom | Check |
| --- | --- |
| `connection refused` / DB auth error | PostgreSQL running (`sudo systemctl status postgresql`), `config.json` port `5432` and password match the credentials created in §3 |
| `go: go.mod requires go >= 1.26.10` | Install Go 1.26.10+ as in §2 |
| Frontend missing / blank UI | Build with `-tags embedui` after `npm ci && npm run build:static`, or run `npm run dev` in `web/` separately |
| `[sandbox] mode=local` not shown | Ensure `ARTEX_INSBHRS_SANDBOX_MODE=local` (or unset) and that you started via `./start.sh` |
| A skill command fails with `command not found` | Install the tool on the host (§5) and confirm `command -v <tool>` as the same user that runs `artex-insbhrs` |
| `nmap` SYN/UDP scan fails | `sudo setcap cap_net_raw+ep "$(command -v nmap)"` |
| Data dir permission errors | Run as a non-root user that owns `./data/`; check the `-data` path |
