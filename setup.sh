#!/usr/bin/env bash
# ARTEX-InsBhrs installer for Kali Linux.
#
# Default mode: build committed source and deploy the Docker stack via the
# project's own installer (preserves existing data and .env).
#
# Local mode (--local): unattended, no-Docker installation on the host:
# apt dependencies, PostgreSQL role/database, Python venv + toolchain, config,
# systemd service and initial admin password. No prompts.
set -Eeuo pipefail

SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
ORIG_ARGS=("$@")
REPO_URL=https://github.com/ibsoft/ARTEX.git
REPO_DIR="$HOME/ARTEX"
ENABLE_SSH=0
ADD_GROUP=0
NO_ANIM=0
WORK=""
LOG_DIR=""
CURRENT_PID=""

# --local options (overridable on the command line)
LOCAL=0
LOCAL_INSTALL_DIR=/opt/artex-insbhrs
LOCAL_SOURCE_DIR=""
LOCAL_SERVICE_USER=artex-insbhrs
LOCAL_SERVICE_NAME=artex-insbhrs
LOCAL_ENV_DIR=/etc/artex-insbhrs
LOCAL_STATE_DIR=/var/lib/artex-insbhrs
LOCAL_DB_HOST=127.0.0.1
LOCAL_DB_PORT=5432
LOCAL_DB_NAME=artex-insbhrs
LOCAL_DB_USER=artex-insbhrs
LOCAL_DB_PASS=""
LOCAL_ADMIN_PASS=""
LOCAL_APP_PORT=8787
LOCAL_DB_HOST_SET=0
LOCAL_DB_PORT_SET=0
LOCAL_DB_NAME_SET=0
LOCAL_DB_USER_SET=0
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

Local installation (--local, unattended, no Docker; run as root):
  --local               Install locally: apt packages/tools, Go/Node if needed,
                        PostgreSQL role + database, Python venv, config files,
                        systemd service and admin password initialization.
                        No prompts; safe to re-run.
  --source-dir PATH     Source checkout to build from (default: directory of setup.sh)
  --install-dir PATH    Installation directory (default: /opt/artex-insbhrs)
  --service-user NAME   System user for the service (default: artex-insbhrs)
  --db-host HOST        Database host written to config.json (default: 127.0.0.1)
  --db-port PORT        PostgreSQL port (default: 5432)
  --db-name NAME        Database name (default: artex-insbhrs)
  --db-user USER        Database user (default: artex-insbhrs)
  --db-pass PASS        Database password (default: reuse existing/random)
  --admin-pass PASS     Initial admin password (default: random, saved to credentials)
  --port PORT           Console/API listen port (default: 8787)

Docker mode: an existing Git checkout is reused without git pull. Images are
built from its committed HEAD. The existing .env and PostgreSQL volume are
preserved. Run as your regular Kali user, not as root. Use only in an
authorized lab.
HELP
}
while (( $# )); do
  case "$1" in
    --repo-dir) [[ $# -ge 2 ]] || die "Missing repository path"; REPO_DIR=$2; shift ;;
    --local) LOCAL=1 ;;
    --source-dir) [[ $# -ge 2 ]] || die "Missing source path"; LOCAL_SOURCE_DIR=$2; shift ;;
    --install-dir) [[ $# -ge 2 ]] || die "Missing install path"; LOCAL_INSTALL_DIR=$2; shift ;;
    --service-user) [[ $# -ge 2 ]] || die "Missing service user"; LOCAL_SERVICE_USER=$2; shift ;;
    --db-host) [[ $# -ge 2 ]] || die "Missing database host"; LOCAL_DB_HOST=$2; LOCAL_DB_HOST_SET=1; shift ;;
    --db-port) [[ $# -ge 2 ]] || die "Missing database port"; LOCAL_DB_PORT=$2; LOCAL_DB_PORT_SET=1; shift ;;
    --db-name) [[ $# -ge 2 ]] || die "Missing database name"; LOCAL_DB_NAME=$2; LOCAL_DB_NAME_SET=1; shift ;;
    --db-user) [[ $# -ge 2 ]] || die "Missing database user"; LOCAL_DB_USER=$2; LOCAL_DB_USER_SET=1; shift ;;
    --db-pass) [[ $# -ge 2 ]] || die "Missing database password"; LOCAL_DB_PASS=$2; shift ;;
    --admin-pass) [[ $# -ge 2 ]] || die "Missing admin password"; LOCAL_ADMIN_PASS=$2; shift ;;
    --port) [[ $# -ge 2 ]] || die "Missing port"; LOCAL_APP_PORT=$2; shift ;;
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
      printf '\r%s[%s]%s Working %-46s' "$CYAN" "${frames:i%4:1}" "$RESET" "$name"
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

# ── Local (no-Docker) unattended installation ───────────────────────────────
version_ge(){
  [ "$(printf '%s\n%s\n' "$2" "$1" | sort -V | head -n 1)" = "$2" ]
}

config_value(){
  python3 - "$LOCAL_INSTALL_DIR/config.json" "$1" <<'PY' 2>/dev/null || true
import json, sys
try:
    with open(sys.argv[1]) as f:
        cfg = json.load(f)
    value = (cfg.get("database") or {}).get(sys.argv[2], "")
    if value is not None:
        print(value)
except Exception:
    pass
PY
}

copy_tree(){
  local src=$1 dst=$2
  mkdir -p "$dst"
  tar -C "$src" \
    --exclude='./.git' \
    --exclude='./data' \
    --exclude='./config.json' \
    --exclude='./.env' \
    --exclude='./venv' \
    --exclude='./venv-bbot' \
    --exclude='./.tools' \
    --exclude='./dist' \
    --exclude='./jwt.key' \
    --exclude='./artex-insbhrs' \
    --exclude='./artex-insbhrs.old' \
    --exclude='./web/node_modules' \
    --exclude='./web/.next' \
    --exclude='./web/out' \
    --exclude='./server/webui/dist' \
    -cf - . | tar -C "$dst" -xf -
}

install_go(){
  local arch=$1
  curl -fsSL --retry 3 --retry-delay 2 --max-time 600 \
    "https://go.dev/dl/go1.26.10.linux-${arch}.tar.gz" -o "$WORK/go.tar.gz"
  rm -rf /usr/local/go
  tar -C /usr/local -xzf "$WORK/go.tar.gz"
  ln -sf /usr/local/go/bin/go /usr/local/bin/go
  ln -sf /usr/local/go/bin/gofmt /usr/local/bin/gofmt
  rm -f "$WORK/go.tar.gz"
}

ensure_go(){
  local current=""
  if command -v go >/dev/null 2>&1; then
    current=$(go env GOVERSION 2>/dev/null | sed 's/^go//')
  fi
  if [[ -n $current ]] && version_ge "$current" 1.26.10; then
    return 0
  fi
  local arch
  case "$(uname -m)" in
    x86_64|amd64) arch=amd64 ;;
    aarch64|arm64) arch=arm64 ;;
    *) die "Unsupported CPU architecture for Go: $(uname -m)" ;;
  esac
  info "Installing Go 1.26.10 (${arch})"
  run_step "install-go" install_go "$arch"
  export PATH=/usr/local/go/bin:/usr/local/bin:$PATH
  version_ge "$(go env GOVERSION | sed 's/^go//')" 1.26.10 ||
    die "Go 1.26.10+ installation failed: $(go version)"
}

install_node(){
  local arch=$1 version=v22.12.0 dir
  curl -fsSL --retry 3 --retry-delay 2 --max-time 600 \
    "https://nodejs.org/dist/${version}/node-${version}-linux-${arch}.tar.xz" \
    -o "$WORK/node.tar.xz"
  rm -rf /usr/local/lib/nodejs
  mkdir -p /usr/local/lib/nodejs
  tar -xJf "$WORK/node.tar.xz" -C /usr/local/lib/nodejs
  dir="/usr/local/lib/nodejs/node-${version}-linux-${arch}"
  for b in node npm npx corepack; do
    [ -e "$dir/bin/$b" ] && ln -sfn "$dir/bin/$b" "/usr/local/bin/$b"
  done
  rm -f "$WORK/node.tar.xz"
}

ensure_node(){
  local current major=""
  current=$(node -v 2>/dev/null | sed 's/^v//' || true)
  major=${current%%.*}
  if [[ $major =~ ^[0-9]+$ ]] && (( major >= 22 )) && command -v npm >/dev/null 2>&1; then
    return 0
  fi
  local arch
  case "$(uname -m)" in
    x86_64|amd64) arch=x64 ;;
    aarch64|arm64) arch=arm64 ;;
    *) die "Unsupported CPU architecture for Node.js: $(uname -m)" ;;
  esac
  info "Installing Node.js 22.12.0 (${arch})"
  run_step "install-node" install_node "$arch"
  export PATH=/usr/local/bin:$PATH
  [[ $(node -v 2>/dev/null || true) == v22.* ]] || die "Node.js 22 installation failed"
  command -v npm >/dev/null 2>&1 || die "npm not available after Node.js install"
}

create_service_user(){
  if id -u "$LOCAL_SERVICE_USER" >/dev/null 2>&1; then
    LOCAL_SERVICE_GROUP=$(id -gn "$LOCAL_SERVICE_USER")
  else
    if ! getent group "$LOCAL_SERVICE_USER" >/dev/null 2>&1; then
      groupadd --system "$LOCAL_SERVICE_USER"
    fi
    LOCAL_SERVICE_GROUP=$(getent group "$LOCAL_SERVICE_USER" | cut -d: -f1)
    local shell=/usr/sbin/nologin
    [ -x "$shell" ] || shell=/bin/false
    useradd --system --gid "$LOCAL_SERVICE_GROUP" --home-dir "$LOCAL_STATE_DIR" \
      --no-create-home --shell "$shell" "$LOCAL_SERVICE_USER"
  fi
  ok "Service user: $LOCAL_SERVICE_USER:$LOCAL_SERVICE_GROUP"
  install -d -o root -g "$LOCAL_SERVICE_GROUP" -m 0750 "$LOCAL_ENV_DIR"
  install -d -o "$LOCAL_SERVICE_USER" -g "$LOCAL_SERVICE_GROUP" -m 0750 "$LOCAL_STATE_DIR"
}

start_postgres(){
  systemctl enable --now postgresql
  systemctl is-active --quiet postgresql
}

configure_database(){
  local pass_sql=${LOCAL_DB_PASS//\'/\'\'}
  local role_exists db_exists
  role_exists=$(runuser -u postgres -- psql -X -v ON_ERROR_STOP=1 -tAc \
    "SELECT 1 FROM pg_roles WHERE rolname = '$LOCAL_DB_USER'" | tr -d '[:space:]')
  if [ "$role_exists" = "1" ]; then
    runuser -u postgres -- psql -X -v ON_ERROR_STOP=1 -q <<SQL
ALTER ROLE "$LOCAL_DB_USER" WITH LOGIN PASSWORD '$pass_sql';
SQL
  else
    runuser -u postgres -- psql -X -v ON_ERROR_STOP=1 -q <<SQL
CREATE ROLE "$LOCAL_DB_USER" WITH LOGIN PASSWORD '$pass_sql';
SQL
  fi
  db_exists=$(runuser -u postgres -- psql -X -v ON_ERROR_STOP=1 -tAc \
    "SELECT 1 FROM pg_database WHERE datname = '$LOCAL_DB_NAME'" | tr -d '[:space:]')
  if [ "$db_exists" = "1" ]; then
    runuser -u postgres -- psql -X -v ON_ERROR_STOP=1 -q <<SQL
ALTER DATABASE "$LOCAL_DB_NAME" OWNER TO "$LOCAL_DB_USER";
SQL
  else
    runuser -u postgres -- psql -X -v ON_ERROR_STOP=1 -q <<SQL
CREATE DATABASE "$LOCAL_DB_NAME" OWNER "$LOCAL_DB_USER" ENCODING 'UTF8' TEMPLATE template0;
SQL
  fi
  runuser -u postgres -- psql -X -v ON_ERROR_STOP=1 -q <<SQL
GRANT ALL PRIVILEGES ON DATABASE "$LOCAL_DB_NAME" TO "$LOCAL_DB_USER";
SQL
  if ! PGPASSWORD="$LOCAL_DB_PASS" psql -X -v ON_ERROR_STOP=1 -h "$LOCAL_DB_HOST" \
    -p "$LOCAL_DB_PORT" -U "$LOCAL_DB_USER" -d "$LOCAL_DB_NAME" -tAc 'SELECT 1' \
    >/dev/null 2>&1; then
    echo "database connection test failed for ${LOCAL_DB_USER}@${LOCAL_DB_HOST}:${LOCAL_DB_PORT}/${LOCAL_DB_NAME}" >&2
    return 1
  fi
}

build_tree(){
  copy_tree "$SOURCE_DIR" "$BUILD_DIR"
  if [ "$SOURCE_DIR" != "$LOCAL_INSTALL_DIR" ]; then
    rm -rf "$BUILD_DIR/skills"
  fi
  mkdir -p "$BUILD_DIR/server/webui" "$BUILD_DIR/web" 2>/dev/null || true
  rm -rf "$BUILD_DIR/skills.new"
  cp -a "$SOURCE_DIR/skills" "$BUILD_DIR/skills"
  [ -f "$SOURCE_DIR/start.sh" ] || die "start.sh is missing from $SOURCE_DIR"
  install -m 0755 "$SOURCE_DIR/start.sh" "$BUILD_DIR/start.sh"
}

build_frontend(){
  cd "$BUILD_DIR/web"
  unset NODE_ENV || true
  export HUSKY=0 NEXT_TELEMETRY_DISABLED=1
  npm ci --no-audit --no-fund
  npm run build:static
  rm -rf "$BUILD_DIR/server/webui/dist"
  mkdir -p "$BUILD_DIR/server/webui"
  cp -r "$BUILD_DIR/web/out" "$BUILD_DIR/server/webui/dist"
}

build_backend(){
  cd "$BUILD_DIR"
  CGO_ENABLED=0 go build -tags embedui -trimpath \
    -o "$BUILD_DIR/artex-insbhrs" ./cmd/artex-insbhrs
}

prepare_venv(){
  local venv=$1
  if [ ! -x "$venv/bin/python" ]; then
    python3 -m venv "$venv"
  fi
  env PIP_NO_INPUT=1 PIP_DISABLE_PIP_VERSION_CHECK=1 \
    "$venv/bin/python" -m pip install --no-cache-dir --upgrade pip "setuptools<81" wheel
}

install_venv(){
  local venv="$LOCAL_INSTALL_DIR/venv"
  local bbot_venv="$LOCAL_INSTALL_DIR/venv-bbot"
  prepare_venv "$venv"
  env PIP_NO_INPUT=1 PIP_DISABLE_PIP_VERSION_CHECK=1 \
    "$venv/bin/python" -m pip install --no-cache-dir "${VENV_PACKAGES[@]}"
  # coercer's pip package installs `Coercer` (capitalized); add the lowercase
  # spelling used by the skills.
  if [ -x "$venv/bin/Coercer" ] && [ ! -e "$venv/bin/coercer" ]; then
    ln -sf Coercer "$venv/bin/coercer"
  fi
  # bbot pins tabulate==0.8.10 while objection needs tabulate>=0.9; keep the
  # breadth-first scanner in its own venv so pip can resolve both cleanly.
  prepare_venv "$bbot_venv"
  env PIP_NO_INPUT=1 PIP_DISABLE_PIP_VERSION_CHECK=1 \
    "$bbot_venv/bin/python" -m pip install --no-cache-dir "${VENV_BBOT_PACKAGES[@]}"
}

install_runtime(){
  if [ "$SOURCE_DIR" != "$LOCAL_INSTALL_DIR" ]; then
    copy_tree "$SOURCE_DIR" "$LOCAL_INSTALL_DIR"
    rm -rf "$LOCAL_INSTALL_DIR/skills.new"
    cp -a "$SOURCE_DIR/skills" "$LOCAL_INSTALL_DIR/skills.new"
    rm -rf "$LOCAL_INSTALL_DIR/skills"
    mv "$LOCAL_INSTALL_DIR/skills.new" "$LOCAL_INSTALL_DIR/skills"
  fi
  [ -f "$SOURCE_DIR/start.sh" ] || die "start.sh is missing from $SOURCE_DIR"
  install -m 0755 "$SOURCE_DIR/start.sh" "$LOCAL_INSTALL_DIR/start.sh"
  install -m 0755 "$BUILD_DIR/artex-insbhrs" "$LOCAL_INSTALL_DIR/artex-insbhrs"
}

write_config(){
  DB_HOST="$LOCAL_DB_HOST" DB_PORT="$LOCAL_DB_PORT" DB_USER="$LOCAL_DB_USER" \
  DB_PASS="$LOCAL_DB_PASS" DB_NAME="$LOCAL_DB_NAME" \
  SKILL_DIR="$LOCAL_INSTALL_DIR/skills" \
  python3 - "$LOCAL_INSTALL_DIR/config.json" <<'PY'
import json, os, sys, tempfile
path = sys.argv[1]
cfg = {
    "database": {
        "host": os.environ["DB_HOST"],
        "port": int(os.environ["DB_PORT"]),
        "user": os.environ["DB_USER"],
        "password": os.environ["DB_PASS"],
        "dbname": os.environ["DB_NAME"],
        "sslmode": "disable",
    },
    "skill_dir": os.environ["SKILL_DIR"],
}
fd, tmp = tempfile.mkstemp(prefix=".config.", dir=os.path.dirname(path))
with os.fdopen(fd, "w") as f:
    json.dump(cfg, f, indent=2)
    f.write("\n")
os.chmod(tmp, 0o600)
os.replace(tmp, path)
PY
}

write_env_file(){
  mkdir -p "$(dirname "$ENV_FILE")"
  cat >"$ENV_FILE" <<EOF
# ARTEX-InsBhrs local (no-Docker) service environment - generated by setup.sh --local
ARTEX_INSBHRS_SANDBOX_MODE=local
ARTEX_INSBHRS_CONFIG=$LOCAL_INSTALL_DIR/config.json
ARTEX_INSBHRS_SKILL_DIR=$LOCAL_INSTALL_DIR/skills
ARTEX_INSBHRS_TOOL_MEMORY_LIMIT_MB=2048
ARTEX_INSBHRS_TOOL_TIMEOUT_S=120
ARTEX_INSBHRS_TOOL_PIDS_LIMIT=256
HOME=$LOCAL_STATE_DIR
PATH=$LOCAL_INSTALL_DIR/venv/bin:$LOCAL_INSTALL_DIR/venv-bbot/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
EOF
  chown root:"$LOCAL_SERVICE_GROUP" "$ENV_FILE"
  chmod 0640 "$ENV_FILE"
}

write_service_unit(){
  local unit="/etc/systemd/system/${LOCAL_SERVICE_NAME}.service"
  cat >"$unit" <<UNIT
[Unit]
Description=ARTEX-InsBhrs (local, non-Docker)
After=network-online.target postgresql.service
Wants=network-online.target postgresql.service

[Service]
Type=simple
User=$LOCAL_SERVICE_USER
Group=$LOCAL_SERVICE_GROUP
WorkingDirectory=$LOCAL_INSTALL_DIR
EnvironmentFile=$ENV_FILE
ExecStart=$LOCAL_INSTALL_DIR/start.sh -addr :$LOCAL_APP_PORT
Restart=always
RestartSec=5
TimeoutStopSec=30
AmbientCapabilities=CAP_NET_RAW
LimitNOFILE=65536

[Install]
WantedBy=multi-user.target
UNIT
  chown root:root "$unit"
  chmod 0644 "$unit"
}

start_service(){
  systemctl daemon-reload
  systemctl enable "$LOCAL_SERVICE_NAME"
  systemctl restart "$LOCAL_SERVICE_NAME"
}

wait_health(){
  local i
  for i in $(seq 1 60); do
    if curl -fsS --max-time 2 "http://127.0.0.1:${LOCAL_APP_PORT}/api/health" >/dev/null 2>&1; then
      return 0
    fi
    sleep 2
  done
  return 1
}

write_credentials(){
  local file="$LOCAL_ENV_DIR/credentials" prev_admin=""
  if [ -f "$file" ]; then
    prev_admin=$(sed -n 's/^ADMIN_PASSWORD=//p' "$file" | head -n 1 || true)
  fi
  umask 077
  {
    printf 'ARTEX-InsBhrs local installation\n'
    printf 'URL=http://127.0.0.1:%s\n' "$LOCAL_APP_PORT"
    printf 'ADMIN_USER=ARTEX-InsBhrs\n'
    if [ -n "${ADMIN_PASS_FINAL:-}" ]; then
      printf 'ADMIN_PASSWORD=%s\n' "$ADMIN_PASS_FINAL"
    elif [ -n "$prev_admin" ]; then
      printf 'ADMIN_PASSWORD=%s\n' "$prev_admin"
    else
      printf 'ADMIN_PASSWORD=(already configured before this run)\n'
    fi
    printf 'DB_HOST=%s\n' "$LOCAL_DB_HOST"
    printf 'DB_PORT=%s\n' "$LOCAL_DB_PORT"
    printf 'DB_NAME=%s\n' "$LOCAL_DB_NAME"
    printf 'DB_USER=%s\n' "$LOCAL_DB_USER"
    printf 'DB_PASSWORD=%s\n' "$LOCAL_DB_PASS"
    printf 'CONFIG=%s/config.json\n' "$LOCAL_INSTALL_DIR"
    printf 'SERVICE=%s.service\n' "$LOCAL_SERVICE_NAME"
    printf 'VENV=%s/venv\n' "$LOCAL_INSTALL_DIR"
    printf 'BBOT_VENV=%s/venv-bbot\n' "$LOCAL_INSTALL_DIR"
  } >"$file"
  chown root:root "$file"
  chmod 0600 "$file"
}

initialize_admin(){
  local status pass payload
  status=$(curl -fsS --max-time 10 "http://127.0.0.1:${LOCAL_APP_PORT}/api/auth/status") ||
    die "Unable to read auth status from the service"
  if printf '%s' "$status" | grep -q '"initialized"[[:space:]]*:[[:space:]]*true'; then
    ADMIN_ALREADY=1
    if [ -n "$LOCAL_ADMIN_PASS" ]; then
      warn "Admin password was already initialized; --admin-pass was not applied"
    fi
    return 0
  fi
  pass=${LOCAL_ADMIN_PASS:-$(openssl rand -hex 12)}
  payload=$(LOCAL_PASS="$pass" python3 -c 'import json,os; print(json.dumps({"password": os.environ["LOCAL_PASS"]}))')
  if ! printf '%s' "$payload" | curl -fsS --max-time 20 -X POST \
    -H 'Content-Type: application/json' --data-binary @- \
    "http://127.0.0.1:${LOCAL_APP_PORT}/api/auth/init" >/dev/null; then
    die "Failed to set the initial admin password via /api/auth/init"
  fi
  ADMIN_PASS_FINAL=$pass
}

local_install(){
  local pkg available=() required_apt optional_apt
  LOG_DIR=$(mktemp -d /var/log/artex-insbhrs-setup.XXXXXXXX)
  chmod 700 "$LOG_DIR"
  WORK=$(mktemp -d)
  BUILD_DIR="$WORK/src"
  VENV_PACKAGES=(
    "setuptools<81"
    "impacket==0.12.0" "certipy-ad==5.0.3"
    ldapdomaindump smbmap semgrep dirsearch arjun
    frida-tools objection wsrepl pwntools "chardet<6"
    netifaces aioquic scapy
    bloodhound "bloodyAD==2.1.8" mitm6 coercer
    dnsrecon droopescan git-dumper kube-hunter androguard
    awscli ssh-audit wafw00f pip-audit
    "git+https://github.com/cddmp/enum4linux-ng"
  )
  VENV_BBOT_PACKAGES=(bbot)
  LOCAL_SERVICE_GROUP=""
  ADMIN_PASS_FINAL=""
  ADMIN_ALREADY=0
  ENV_FILE="$LOCAL_ENV_DIR/artex.env"

  printf '\n%s========================================%s\n' "$CYAN" "$RESET"
  printf '%s  ARTEX-InsBhrs | local unattended setup%s\n' "$BOLD" "$RESET"
  printf '%s========================================%s\n\n' "$CYAN" "$RESET"

  [[ -r /etc/os-release ]] || die "Cannot identify OS."
  if ! grep -Eq '^(ID|ID_LIKE)=.*(debian|kali|ubuntu)' /etc/os-release; then
    die "--local supports Debian-family systems (Kali, Debian, Ubuntu)."
  fi
  command -v apt-get >/dev/null 2>&1 || die "apt-get is required for --local."
  [ -d /run/systemd/system ] && command -v systemctl >/dev/null 2>&1 ||
    die "--local requires a running systemd (systemctl)."
  [[ "$LOCAL_SERVICE_USER" =~ ^[a-z_][a-z0-9_-]*$ ]] || die "Invalid service user: $LOCAL_SERVICE_USER"
  [ "$LOCAL_SERVICE_USER" != root ] || die "The service user must not be root."
  [[ "$LOCAL_DB_NAME" =~ ^[A-Za-z_][A-Za-z0-9_-]*$ ]] || die "Invalid database name: $LOCAL_DB_NAME"
  [[ "$LOCAL_DB_USER" =~ ^[A-Za-z_][A-Za-z0-9_-]*$ ]] || die "Invalid database user: $LOCAL_DB_USER"
  [[ "$LOCAL_APP_PORT" =~ ^[0-9]+$ ]] && (( LOCAL_APP_PORT >= 1 && LOCAL_APP_PORT <= 65535 )) ||
    die "Invalid port: $LOCAL_APP_PORT"
  [[ "$LOCAL_INSTALL_DIR" == /* && "$LOCAL_INSTALL_DIR" != "/" ]] || die "--install-dir must be an absolute path below /"
  [[ "$LOCAL_INSTALL_DIR" != *[[:space:]]* ]] || die "--install-dir must not contain whitespace"
  LOCAL_INSTALL_DIR=$(realpath -m -- "$LOCAL_INSTALL_DIR")
  SOURCE_DIR=${LOCAL_SOURCE_DIR:-$SCRIPT_DIR}
  [ -d "$SOURCE_DIR" ] || die "Source directory not found: $SOURCE_DIR"
  SOURCE_DIR=$(cd "$SOURCE_DIR" && pwd -P)
  for f in go.mod go.sum cmd/artex-insbhrs/main.go web/package.json web/package-lock.json start.sh skills/VERSION; do
    [ -f "$SOURCE_DIR/$f" ] || die "Source file not found: $SOURCE_DIR/$f"
  done
  if [ -n "$LOCAL_ADMIN_PASS" ]; then
    local admin_chars admin_bytes
    admin_chars=$(printf '%s' "$LOCAL_ADMIN_PASS" | wc -m | tr -d '[:space:]')
    admin_bytes=$(printf '%s' "$LOCAL_ADMIN_PASS" | LC_ALL=C wc -c | tr -d '[:space:]')
    (( admin_chars >= 8 && admin_bytes <= 72 )) ||
      die "--admin-pass must be at least 8 characters and at most 72 bytes"
  fi
  if [ -f "$LOCAL_INSTALL_DIR/config.json" ]; then
    if (( ! LOCAL_DB_HOST_SET )); then
      local v; v=$(config_value host); [ -n "$v" ] && LOCAL_DB_HOST=$v
    fi
    if (( ! LOCAL_DB_PORT_SET )); then
      local v; v=$(config_value port); [ -n "$v" ] && LOCAL_DB_PORT=$v
    fi
    if (( ! LOCAL_DB_NAME_SET )); then
      local v; v=$(config_value dbname); [ -n "$v" ] && LOCAL_DB_NAME=$v
    fi
    if (( ! LOCAL_DB_USER_SET )); then
      local v; v=$(config_value user); [ -n "$v" ] && LOCAL_DB_USER=$v
    fi
    if [ -z "$LOCAL_DB_PASS" ]; then
      local v; v=$(config_value password); [ -n "$v" ] && LOCAL_DB_PASS=$v
    fi
  fi
  # Re-validate values possibly loaded from an existing config.json
  [[ "$LOCAL_DB_HOST" =~ ^[A-Za-z0-9._:-]+$ ]] || die "Invalid database host: $LOCAL_DB_HOST"
  [[ "$LOCAL_DB_PORT" =~ ^[0-9]+$ ]] && (( LOCAL_DB_PORT >= 1 && LOCAL_DB_PORT <= 65535 )) ||
    die "Invalid database port: $LOCAL_DB_PORT"
  [[ "$LOCAL_DB_NAME" =~ ^[A-Za-z_][A-Za-z0-9_-]*$ ]] || die "Invalid database name: $LOCAL_DB_NAME"
  [[ "$LOCAL_DB_USER" =~ ^[A-Za-z_][A-Za-z0-9_-]*$ ]] || die "Invalid database user: $LOCAL_DB_USER"
  if [ -z "$LOCAL_DB_PASS" ]; then
    LOCAL_DB_PASS=$(openssl rand -hex 24 2>/dev/null || od -An -N24 -tx1 /dev/urandom | tr -d ' \n')
  fi
  case "$LOCAL_DB_PASS" in
    *$'\n'*|*$'\r'*) die "--db-pass must not contain newlines" ;;
  esac

  export DEBIAN_FRONTEND=noninteractive NEEDRESTART_MODE=a APT_LISTCHANGES_FRONTEND=none
  info "Installing apt dependencies"
  run_step "apt-update" env DEBIAN_FRONTEND=noninteractive apt-get update -y
  required_apt=(
    ca-certificates curl wget git openssl unzip tar xz-utils jq
    build-essential pkg-config libcap2-bin
    postgresql postgresql-client
    python3 python3-venv python3-pip python3-dev
    libssl-dev libffi-dev libkrb5-dev libpq-dev libpcap-dev libyaml-dev zlib1g-dev
    libxml2-dev libxslt1-dev procps net-tools iproute2
  )
  run_step "apt-install-dependencies" env DEBIAN_FRONTEND=noninteractive \
    apt-get install -y --no-install-recommends -o Dpkg::Options::="--force-confold" \
    "${required_apt[@]}"

  optional_apt=(
    nmap masscan netcat-openbsd whois dnsutils traceroute mtr-tiny tcpdump tshark
    socat smbclient samba-common-bin ldap-utils rpcbind nfs-common snmp
    mariadb-client redis-tools arp-scan onesixtyone hashcat john hydra medusa ncrack
    binwalk sqlmap aircrack-ng siege nbtscan netdiscover nikto whatweb
    gobuster ffuf feroxbuster dirb sslscan testssl.sh sshpass ftp tftp-hpa
    sqlite3 ike-scan mosquitto-clients proxychains4 freerdp2-x11 hcxdumptool
    hcxtools libplist-utils crunch macchanger adb default-jre-headless
    gdb strace ltrace lldb ipmitool nghttp2-client mitmproxy responder
    enum4linux impacket-scripts python3-impacket
    python3-ldapdomaindump python3-pwntools python3-scapy ruby ruby-dev
    wpscan evil-winrm netexec exploitdb nuclei dalfox gowitness
  )
  for pkg in "${optional_apt[@]}"; do
    if apt-cache show "$pkg" >/dev/null 2>&1; then
      available+=("$pkg")
    fi
  done
  if (( ${#available[@]} > 0 )); then
    run_step "apt-install-tools" env DEBIAN_FRONTEND=noninteractive \
      apt-get install -y --no-install-recommends -o Dpkg::Options::="--force-confold" \
      "${available[@]}"
  else
    warn "No optional security packages were available from apt"
  fi

  info "Checking Go and Node.js build toolchains"
  export PATH=/usr/local/go/bin:/usr/local/bin:$PATH
  ensure_go
  ensure_node
  go version
  node --version
  npm --version

  info "Preparing service user and directories"
  create_service_user
  install -d -m 0755 "$LOCAL_INSTALL_DIR"

  info "Starting PostgreSQL and creating the database"
  run_step "postgresql-start" start_postgres
  run_step "database-setup" configure_database

  info "Building the frontend and backend"
  build_tree
  run_step "frontend-build" build_frontend
  [ -f "$BUILD_DIR/web/out/index.html" ] || die "Frontend export was not generated"
  run_step "backend-build" build_backend
  [ -x "$BUILD_DIR/artex-insbhrs" ] || die "Backend binary was not built"

  info "Creating the Python venv and installing toolchain packages"
  run_step "python-venv" install_venv

  info "Installing runtime files, configuration and systemd service"
  install_runtime
  write_config
  write_env_file
  write_service_unit
  chown -R "$LOCAL_SERVICE_USER:$LOCAL_SERVICE_GROUP" "$LOCAL_INSTALL_DIR"
  chmod 0600 "$LOCAL_INSTALL_DIR/config.json"
  install -d -o "$LOCAL_SERVICE_USER" -g "$LOCAL_SERVICE_GROUP" -m 0750 "$LOCAL_INSTALL_DIR/data"
  for capbin in /usr/bin/nmap /usr/bin/nping /usr/bin/ping /bin/ping; do
    if [ -x "$capbin" ]; then
      setcap cap_net_raw+ep "$capbin" 2>/dev/null || true
    fi
  done

  info "Starting the systemd service"
  run_step "service-restart" start_service
  info "Waiting for the API health check on port ${LOCAL_APP_PORT}"
  if ! wait_health; then
    journalctl -u "$LOCAL_SERVICE_NAME" -n 60 --no-pager >&2 || true
    die "Service did not become healthy at http://127.0.0.1:${LOCAL_APP_PORT}/api/health"
  fi
  ok "Service is healthy"
  initialize_admin
  write_credentials

  printf '\n%s ARTEX-InsBhrs local installation complete %s\n' "$GREEN" "$RESET"
  printf '  URL:          http://127.0.0.1:%s\n' "$LOCAL_APP_PORT"
  printf '  Admin user:   ARTEX-InsBhrs\n'
  printf '  Credentials:  %s/credentials (mode 600, root-only)\n' "$LOCAL_ENV_DIR"
  printf '  Config:       %s/config.json\n' "$LOCAL_INSTALL_DIR"
  printf '  Service:      systemctl status %s\n' "$LOCAL_SERVICE_NAME"
  printf '  Logs:         journalctl -u %s -f\n' "$LOCAL_SERVICE_NAME"
  printf '  Venv/tools:   %s/venv/bin + %s/venv-bbot/bin (prepended to service PATH)\n' "$LOCAL_INSTALL_DIR" "$LOCAL_INSTALL_DIR"
  printf '  Install dir:  %s\n' "$LOCAL_INSTALL_DIR"
  printf '  Setup logs:   %s\n' "$LOG_DIR"
  printf '\n'
  warn "Local mode runs tools directly on this host as user $LOCAL_SERVICE_USER with no sandbox isolation."
}

if (( LOCAL == 1 )); then
  if (( EUID != 0 )); then
    if command -v sudo >/dev/null 2>&1 && sudo -n true 2>/dev/null; then
      exec sudo -E bash "$0" "${ORIG_ARGS[@]}"
    fi
    die "--local must run as root. Re-run with: sudo bash setup.sh --local [options]"
  fi
  local_install
  exit 0
fi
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
