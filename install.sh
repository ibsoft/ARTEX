#!/usr/bin/env bash
# ARTEX-InsBhrs installation script:
#   1) Docker deployment (recommended: isolated sandbox containers + full-traffic transparent
#      gateway + egress proxy control)
#   2) Local build and run (Go build)
#
# Non-interactive usage examples:
#   ./install.sh --docker --yes
#   ./install.sh --docker --tag v0.3.33 --yes
#   ./install.sh --local
set -euo pipefail
cd "$(cd "$(dirname "$0")" && pwd)"

# shellcheck source=scripts/deploy-lib.sh
. ./scripts/deploy-lib.sh

# ── Docker environment detection / automatic installation ───────────────────
ensure_docker(){
  if command -v docker >/dev/null 2>&1 && docker compose version >/dev/null 2>&1; then
    ok_l "Detected docker and docker compose"; return
  fi
  warn_l "docker / docker compose not found"
  case "$(uname -s)" in
    Linux)
      if is_yes "$(ask_l 'Install Docker automatically? (y/n)' y)"; then
        curl -fsSL https://get.docker.com | sh
        sudo usermod -aG docker "$USER" || true
        ok_l "Docker installed (re-login for docker group membership to take effect without sudo)"
      else
        die_l "Please install Docker manually and retry"
      fi ;;
    Darwin) die_l "On macOS, please install Docker Desktop: https://www.docker.com/products/docker-desktop/" ;;
    *)      die_l "Please install Docker manually and retry" ;;
  esac
}

# ── (1) Docker deployment ───────────────────────────────────────────────
install_docker(){
  local tag="${1:-}"
  ensure_docker
  preflight_docker
  validate_sandbox_compose "$COMPOSE_FILE" "$tag"
  umask 077
  local is_fresh=0
  [ -f .env ] || is_fresh=1

  prepare_env_for_docker "$tag" .env

  if [ "$is_fresh" -eq 1 ] && [ "${ARTEX_INSBHRS_NONINTERACTIVE:-0}" != "1" ]; then
    local key
    key="$(ask_l 'ANTHROPIC_API_KEY (optional, can be set later in UI)' '')"
    [ -n "$key" ] && env_set ANTHROPIC_API_KEY "$key" .env
  fi

  pull_docker_images
  info_l "Starting services (${COMPOSE_FILE})..."
  docker compose -f "$COMPOSE_FILE" up -d --remove-orphans
  wait_for_health "$COMPOSE_FILE" || warn_l "Service is still starting; watch logs with: docker compose -f ${COMPOSE_FILE} logs -f artex-insbhrs"
  apply_sandbox_firewall .env
  ok_l "Started -> http://localhost:8787"
  info_l "View logs: docker compose -f ${COMPOSE_FILE} logs -f artex-insbhrs"
  info_l "Future upgrades / rollbacks: ./update.sh"
}

# ── (2) Local build and run ──────────────────────────────
install_local(){
  echo "$(msg 'PostgreSQL setup:')"
  echo "$(msg '  1) Connect to an existing PostgreSQL')"
  echo "$(msg '  2) Start a PostgreSQL container via Docker (requires docker)')"
  case "$(ask_l 'Select' 1)" in
    2)
      ensure_docker
      local pw; pw="$(ask_l 'Postgres password (Enter to auto-generate)' "$(rand)")"
      docker run -d --name artex-insbhrs-pg -p 5432:5432 \
        -e POSTGRES_USER=artex-insbhrs -e POSTGRES_PASSWORD="$pw" -e POSTGRES_DB=artex-insbhrs \
        -v artex-insbhrs-pg:/var/lib/postgresql/data postgres:16-alpine
      DB_HOST=127.0.0.1 DB_PORT=5432 DB_USER=artex-insbhrs DB_PASS="$pw" DB_NAME=artex-insbhrs DB_SSL=disable ;;
    *)
      DB_HOST="$(ask_l 'Database host' 127.0.0.1)"
      DB_PORT="$(ask_l 'Port' 5432)"
      DB_USER="$(ask_l 'Username' artex-insbhrs)"
      DB_PASS="$(ask_l 'Password' '')"
      DB_NAME="$(ask_l 'Database name' artex-insbhrs)"
      DB_SSL="$(ask_l 'sslmode (disable/require)' 'sslmode (disable/require)' disable)" ;;
  esac

  cat > config.json <<JSON
{
  "database": {
    "host": "${DB_HOST}",
    "port": ${DB_PORT},
    "user": "${DB_USER}",
    "password": "${DB_PASS}",
    "dbname": "${DB_NAME}",
    "sslmode": "${DB_SSL}"
  }
}
JSON
  ok_l "Generated config.json"

  command -v go >/dev/null 2>&1 || die_l "Go not found; please install Go (>=1.26): https://go.dev/dl/"
  ok "Go: $(go version)"

  if command -v npm >/dev/null 2>&1; then
    info_l "Building static frontend assets..."
    ( cd web && npm ci && npm run build:static )
    mkdir -p server/webui
    rm -rf server/webui/dist && cp -r web/out server/webui/dist
    info_l "Building embedded single binary..."
    CGO_ENABLED=0 go build -tags embedui -trimpath -o artex-insbhrs ./cmd/artex-insbhrs
  else
    warn_l "npm not found: building backend WITHOUT embedded frontend (run npm run dev separately)"
    CGO_ENABLED=0 go build -o artex-insbhrs ./cmd/artex-insbhrs
  fi
  ok_l "Build complete -> ./artex-insbhrs"

  info_l "Starting... (Ctrl-C to exit)"
  ./start.sh
}

usage(){
  cat <<'USAGE'
Usage: ./install.sh [options]

Options:
  --docker        Deploy with Docker (docker-compose.yml)
  --tag <TAG>     Target image tag (e.g. v0.3.34 / latest)
  --local         Build and run locally with Go
  --skip-pull     Skip pulling images (for locally built images)
  -y, --yes       Non-interactive mode (use default values)
  -h, --help      Show this help
USAGE
}

OPT_DOCKER=0
OPT_TAG=""
OPT_LOCAL=0

while [ "$#" -gt 0 ]; do
  case "$1" in
    --docker)    OPT_DOCKER=1 ;;
    --tag)       shift; [ "$#" -gt 0 ] || die_l "--tag requires a value"; OPT_TAG="$1" ;;
    --local)     OPT_LOCAL=1 ;;
    --skip-pull) export ARTEX_INSBHRS_SKIP_PULL=1 ;;
    -y|--yes)    export ARTEX_INSBHRS_NONINTERACTIVE=1 ;;
    -h|--help)   usage; exit 0 ;;
    *)           die_l "Unknown option: $1 (use --help for usage)" ;;
  esac
  shift
done

if [ "$OPT_LOCAL" -eq 1 ]; then
  install_local
  exit 0
fi

if [ "$OPT_DOCKER" -eq 1 ]; then
  install_docker "$OPT_TAG"
  exit 0
fi

echo "=========================================="
echo "$(msg '  ARTEX-InsBhrs Installer')"
echo "$(msg '  1) Docker deployment (recommended: isolated sandbox + transparent gateway)')"
echo "$(msg '  2) Local run (build with Go)')"
echo "=========================================="
case "$(ask_l 'Select' 1)" in
  1) install_docker "$OPT_TAG" ;;
  2) install_local ;;
  *) die_l "Invalid selection" ;;
esac
