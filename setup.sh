#!/usr/bin/env bash
# ARTEX-InsBhrs: source-build installer for Kali Linux (amd64).
# Builds committed source locally, preserves existing data and uses the
# project's own installer for sandbox validation and firewall setup.
set -Eeuo pipefail

REPO_URL=https://github.com/ibsoft/ARTEX.git
REPO_DIR="$HOME/ARTEX"
ENABLE_SSH=0
ADD_GROUP=0
NO_ANIM=0
WORK=""
LOG_DIR=""
CURRENT_PID=""
if [[ -t 1 && ${TERM:-dumb} != dumb ]]; then
  CYAN=$'\033[36m'; GREEN=$'\033[32m'; RED=$'\033[31m'
  YELLOW=$'\033[33m'; BOLD=$'\033[1m'; RESET=$'\033[0m'
else
  CYAN=""; GREEN=""; RED=""; YELLOW=""; BOLD=""; RESET=""
fi
info(){ printf '%s[+]%s %s\n' "$CYAN" "$RESET" "$*"; }
ok(){ printf '%s[OK]%s %s\n' "$GREEN" "$RESET" "$*"; }
warn(){ printf '%s[!]%s %s\n' "$YELLOW" "$RESET" "$*" >&2; }
die(){ printf '%s[ERROR]%s %s\n' "$RED" "$RESET" "$*" >&2; exit 1; }
usage(){
  cat <<'HELP'
Usage: bash setup.sh [options]

  --repo-dir PATH       Checkout directory (default: ~/ARTEX)
  --add-docker-group    Permit adding your user to the Docker group
                        (root-equivalent privileges; re-login required)
  --enable-ssh          Install and enable OpenSSH server for LAN/SSH access
  --no-animation        Disable terminal spinner
  --help                Show this help

An existing Git checkout is reused without git pull. Images are built from
its committed HEAD. The existing .env and PostgreSQL volume are preserved.
Run as your regular Kali user, not as root. Use only in an authorized lab.
HELP
}
while (( $# )); do
  case "$1" in
    --repo-dir) [[ $# -ge 2 ]] || die "Missing repository path"; REPO_DIR=$2; shift ;;
    --enable-ssh) ENABLE_SSH=1 ;;
    --add-docker-group) ADD_GROUP=1 ;;
    --no-animation) NO_ANIM=1 ;;
    --help|-h) usage; exit 0 ;;
    *) die "Unknown option: $1" ;;
  esac
  shift
done
cleanup(){
  local status=$?
  if [[ -n $CURRENT_PID ]]; then kill "$CURRENT_PID" 2>/dev/null || true; fi
  if [[ -n $WORK ]]; then rm -rf -- "$WORK"; fi
  if (( status != 0 )) && [[ -n $LOG_DIR ]]; then
    warn "Build logs: $LOG_DIR"
  fi
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
run_step(){
  local name=$1; shift
  local log="$LOG_DIR/$name.log" i=0 rc=0
  local frames='|/-\'
  info "$name — log: $log"
  if [[ -t 1 && $NO_ANIM -eq 0 ]]; then
    "$@" >"$log" 2>&1 &
    CURRENT_PID=$!
    while kill -0 "$CURRENT_PID" 2>/dev/null; do
      printf '\r%s[%s]%s Building %-45s' "$CYAN" "${frames:i%4:1}" "$RESET" "$name"
      i=$((i+1))
      sleep 0.15
    done
    wait "$CURRENT_PID" || rc=$?
    CURRENT_PID=""
    printf '\r\033[K'
  else
    "$@" >"$log" 2>&1 || rc=$?
  fi
  if (( rc != 0 )); then
    tail -n 50 "$log" >&2
    die "$name failed (exit $rc); see $log"
  fi
  ok "$name"
}
printf '\n%s========================================%s\n' "$CYAN" "$RESET"
printf '%s       ARTEX-InsBhrs | Kali setup%s\n' "$BOLD" "$RESET"
printf '%s========================================%s\n\n' "$CYAN" "$RESET"
[[ $EUID -ne 0 ]] || die "Run as your regular user (not sudo bash setup.sh)."
[[ $(uname -s) == Linux && $(uname -m) == x86_64 ]] || die "This script targets Linux amd64."
[[ $(id -u) == 1000 ]] || die "This fork's default runtime UID is 1000; use that account."
[[ -r /etc/os-release ]] || die "Cannot identify OS."
grep -Eq '^ID="?kali"?$' /etc/os-release || die "This setup targets Kali Linux."
sudo -v

info "Installing build and Docker dependencies"
sudo apt-get update
sudo apt-get install -y git curl ca-certificates openssl build-essential golang-go nodejs npm
if ! command -v docker >/dev/null 2>&1 || ! docker compose version >/dev/null 2>&1; then
  sudo apt-get install -y docker.io docker-compose
fi
sudo systemctl enable --now docker
docker compose version || die "Docker Compose v2 is required."
if ! docker info >/dev/null 2>&1; then
  if (( ADD_GROUP == 1 )); then
    warn "Membership in the Docker group is root-equivalent."
    sudo groupadd -f docker
    sudo usermod -aG docker "$(id -un)"
    die "Log out/in (or run newgrp docker) and rerun this script."
  fi
  die "Docker not accessible. If appropriate, rerun with --add-docker-group and then re-login."
fi
if [[ ! -c /dev/net/tun ]]; then
  sudo modprobe tun || die "Unable to load tun kernel module."
fi
[[ -c /dev/net/tun ]] || die "/dev/net/tun is unavailable."
if (( ENABLE_SSH == 1 )); then
  sudo apt-get install -y openssh-server
  sudo systemctl enable --now ssh
fi
go version
node --version
npm --version
go_version=$(go env GOVERSION)
if [[ $go_version =~ ^go([0-9]+)\.([0-9]+) ]]; then
  (( BASH_REMATCH[1] > 1 || (BASH_REMATCH[1] == 1 && BASH_REMATCH[2] >= 26) )) ||
    die "Go 1.26 or newer is required."
else
  die "Unrecognized Go version: $go_version"
fi

if [[ ! -d $REPO_DIR ]]; then
  info "Cloning $REPO_URL"
  git clone "$REPO_URL" "$REPO_DIR"
fi
cd "$REPO_DIR"
REPO_DIR=$(pwd -P)
git rev-parse --is-inside-work-tree >/dev/null || die "Not a Git checkout: $REPO_DIR"
for f in install.sh docker-compose.yml Dockerfile Dockerfile.gateway Dockerfile.sandbox go.mod web/package-lock.json; do
  [[ -f $f ]] || die "Required file not found: $f"
done
if ! git diff --quiet HEAD -- Dockerfile Dockerfile.gateway Dockerfile.sandbox go.mod go.sum web cmd server scripts skills; then
  die "Uncommitted build-source changes found. Commit intended changes before building."
fi
info "Building committed revision $(git rev-parse --short HEAD)"
LOG_DIR=$(mktemp -d "$HOME/artex-insbhrs-build-logs.XXXXXXXX")
chmod 700 "$LOG_DIR"
WORK=$(mktemp -d)
# The isolated context contains only Git-tracked files and freshly built
# artifacts, not .env, data, credentials, or other untracked host files.
git archive HEAD | tar -xf - -C "$WORK"
[[ ! -e "$WORK/.env" && ! -d "$WORK/data" ]] ||
  die "Unexpected tracked .env or data directory; inspect checkout before building."

(
  cd "$WORK/web"
  run_step "frontend-dependencies" npm ci
  run_step "frontend-build" env NEXT_TELEMETRY_DISABLED=1 npm run build:static
  info "Checking npm production dependencies (report only)"
  if ! npm audit --omit=dev >"$LOG_DIR/npm-audit.log" 2>&1; then
    warn "npm audit reported findings or could not complete; review $LOG_DIR/npm-audit.log"
  fi
)
[[ -d "$WORK/web/out" ]] || die "Frontend export was not generated."
mkdir -p "$WORK/server/webui" "$WORK/dist/amd64"
rm -rf "$WORK/server/webui/dist"
cp -r "$WORK/web/out" "$WORK/server/webui/dist"
(
  cd "$WORK"
  run_step "go-backend" env CGO_ENABLED=0 GOOS=linux GOARCH=amd64 \
    go build -tags embedui -trimpath -o dist/amd64/artex-insbhrs ./cmd/artex-insbhrs
)
[[ -s "$WORK/dist/amd64/artex-insbhrs" ]] || die "Backend binary missing."
ok "Compiled frontend and backend"

# The generated node_modules and frontend export are not needed in a Docker
# build context. Retain the embedded assets and final executable.
rm -rf "$WORK/web/node_modules" "$WORK/web/.next" "$WORK/web/out"
run_step "main-image" docker build -f "$WORK/Dockerfile" \
  -t ibsoft/artex-insbhrs:latest "$WORK"
run_step "gateway-image" docker build -f "$WORK/Dockerfile.gateway" \
  -t ibsoft/artex-insbhrs-gateway:latest "$WORK"
run_step "sandbox-image" docker build -f "$WORK/Dockerfile.sandbox" \
  -t ibsoft/artex-insbhrs-sandbox:latest "$WORK"
run_step "postgres-image" docker pull postgres:16-alpine

cd "$REPO_DIR"
# Do not source .env: it is data, not a shell script. Restrict this workaround
# to the defaults observed in this fork. Existing nonempty data is not altered.
if [[ -e .env ]]; then
  for kv in 'ARTEX_INSBHRS_RUN_AS=1000:1000' \
    'ARTEX_INSBHRS_IMAGE=ibsoft/artex-insbhrs' \
    'ARTEX_INSBHRS_GATEWAY_IMAGE=ibsoft/artex-insbhrs-gateway' \
    'ARTEX_INSBHRS_SANDBOX_IMAGE=ibsoft/artex-insbhrs-sandbox:latest'; do
    key=${kv%%=*}
    configured=$(grep -E "^$key=" .env | tail -n 1 || true)
    [[ -z $configured || $configured == "$kv" ]] || die "Custom $key in .env; review configuration manually."
  done
  # The .env holds the secrets and is often left behind by a root run of the
  # installer. The installer writes to it as the regular user, so the ownership
  # is taken back first; a failure is only a warning, because the mode of a
  # root owned 600 file is already at least as restrictive.
  if [ "$(stat -c %u .env 2>/dev/null || echo 0)" != "$(id -u)" ]; then
    sudo chown "$(id -u):$(id -g)" .env ||
      warn "Could not take the ownership of .env; the installer may fail to update it."
  fi
  chmod 600 .env || sudo chmod 600 .env ||
    warn "Could not set the mode of .env to 600; it keeps its current one."
fi
[[ ! -L data ]] || die "Refusing to initialize a symlinked data directory."
mkdir -p -m 700 data
marker=data/.artex-insbhrs-owner
[[ ! -L $marker ]] || die "Refusing a symlinked ownership marker."
if [[ -f $marker ]] && [[ $(cat "$marker") == "1000:1000" ]]; then
  ok "Existing ownership marker preserved"
elif [[ -z $(find data -mindepth 1 -maxdepth 1 -print -quit) ]]; then
  # The root init container has CHOWN + DAC_READ_SEARCH, but cannot create
  # this file after assigning ownership to UID 1000. Initialize as host UID
  # 1000, without granting additional capabilities or making data world writable.
  sudo chown 1000:1000 data
  chmod 700 data
  (umask 077; printf '%s\n' '1000:1000' >"$marker")
  sudo chown 1000:1000 "$marker"
  ok "Initialized data ownership marker"
else
  die "Existing data lacks a matching ownership marker; review its ownership manually."
fi
for img in ibsoft/artex-insbhrs:latest ibsoft/artex-insbhrs-gateway:latest ibsoft/artex-insbhrs-sandbox:latest postgres:16-alpine; do
  docker image inspect "$img" >/dev/null || die "Missing image: $img"
done
info "Launching the original installer (local images, no image pulls)"
# The original script performs preflight, Compose validation and firewall setup.
# Keep output interactive because the project prompts for credentials on first run.
bash ./install.sh --docker --tag latest --skip-pull
# The images were rebuilt under the same :latest tag, so the containers are
# recreated explicitly to pick them up.
info "Restarting the containers with the freshly built images"
docker compose up -d --remove-orphans --force-recreate
docker compose ps -a
info "Checking local ARTEX API"
curl --fail --silent --show-error --retry 5 --retry-connrefused --retry-delay 2 \
  http://127.0.0.1:8787/api/health
printf '\n'
ok "Application API is reachable."
printf '\n%sSetup URL:%s http://127.0.0.1:8787/setup\n' "$GREEN" "$RESET"
printf 'Kali IP addresses: %s\n' "$(hostname -I)"
printf 'For Windows, prefer an SSH tunnel to an unused local port:\n'
printf '  ssh -N -o ExitOnForwardFailure=yes -L 127.0.0.1:8789:127.0.0.1:8787 %s@KALI_IP\n' "$(id -un)"
printf '  Open http://127.0.0.1:8789/setup while the tunnel is running.\n'
printf 'Read the one-time setup token privately: docker compose logs artex-insbhrs | grep -i "setup token"\n'
printf 'Build logs: %s\n' "$LOG_DIR"
warn "Review npm audit findings and verify gateway/firewall isolation before use. Do not expose ARTEX to the internet."
