#!/usr/bin/env bash
# =============================================================================
# ARTEX-InsBhrs Admin Password Reset Script
#
# The login username is always ARTEX-InsBhrs; the password is stored as a bcrypt hash under the
# auth.password_hash key of the settings table in the database. After connecting to the database,
# this script uses pgcrypto to generate a bcrypt hash inside the database and writes it back to
# that key -- fully compatible with the backend login check (golang.org/x/crypto/bcrypt).
#
# Two deployment modes:
#   local (default) -- Connect to the database directly with psql on the host. The connection
#                       info is taken from, in order of precedence:
#                       CLI arguments > --dsn/$ARTEX_INSBHRS_PG_DSN > database.* in config.json
#   docker          -- Run psql inside the postgres container via `docker compose exec`
#                       (or `docker exec`) (compose does not expose 5432 to the host by default,
#                       so the container is used).
#
# Usage examples:
#   ./reset-password.sh                          # local, reads config.json/environment automatically
#                                               # and prompts for the new password
#   ./reset-password.sh -p 'NewPass!'            # local, with the new password given directly
#   ./reset-password.sh --dsn postgres://u:p@h:5432/artex-insbhrs
#   ./reset-password.sh -H 127.0.0.1 -P 5433 -U artex-insbhrs -W pass -d artex-insbhrs
#   ./reset-password.sh -m docker                # docker deployment (reads POSTGRES_* from .env)
#   ./reset-password.sh -m docker -c pg-container-name --exec docker
#
# Security: the new password is passed through an environment variable plus psql \getenv (it never
# enters the process argv) and is escaped automatically with :'var' (protection against SQL
# injection); the database password is passed via PGPASSWORD and likewise stays out of argv.
# =============================================================================
set -euo pipefail

PASS_KEY="auth.password_hash"
BCRYPT_COST=10

MODE=""            # local | docker (empty = auto-detect)
DSN=""
HOST="" PORT="" USER="" DBPASS="" DBNAME="" SSLMODE=""
CONFIG=""
CONTAINER=""       # postgres service/container name in docker mode (default: postgres)
EXEC_KIND=""       # compose | docker (which exec to use in docker mode; empty = auto-detect)
NEWPASS=""
ASSUME_YES=0

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
if [ -f "${SCRIPT_DIR}/scripts/deploy-lib.sh" ]; then
  # shellcheck source=scripts/deploy-lib.sh
  . "${SCRIPT_DIR}/scripts/deploy-lib.sh"
else
  ARTEX_INSBHRS_SCRIPT_LANG="en"
  case "$(printf '%s' "${ARTEX_INSBHRS_LANG:-${TZ:-}}" | tr '[:upper:]' '[:lower:]')" in
    zh*|*shanghai*|*chongqing*|*urumqi*|*hong_kong*|*macau*|*taipei*|prc|roc|cst-8*) ARTEX_INSBHRS_SCRIPT_LANG="zh" ;;
  esac
  # The language detection is kept for compatibility (and for the ARTEX_INSBHRS_LANG
  # override), but all script output is English now.
  msg() { printf '%s' "$1"; }
fi

die() { echo "$(msg "Error: $*")" >&2; exit 1; }
info() { echo "· $*" >&2; }
die_l() { die "$1"; }
info_l() { info "$1"; }

usage() {
  cat <<'USAGE'
=============================================================================
ARTEX-InsBhrs Admin Password Reset Script

The login username is always ARTEX-InsBhrs; the password is stored as a bcrypt hash
under settings key auth.password_hash. This script uses PostgreSQL pgcrypto
to generate a bcrypt hash compatible with golang.org/x/crypto/bcrypt.

Modes:
  local (default) -- Connect via local psql (CLI args > --dsn/$ARTEX_INSBHRS_PG_DSN > config.json)
  docker          -- Run psql inside the postgres container via docker compose exec / docker exec

Examples:
  ./reset-password.sh
  ./reset-password.sh -p 'NewPass!'
  ./reset-password.sh --dsn postgres://u:p@h:5432/artex-insbhrs
  ./reset-password.sh -H 127.0.0.1 -P 5433 -U artex-insbhrs -W pass -d artex-insbhrs
  ./reset-password.sh -m docker
  ./reset-password.sh -m docker -c pg-container --exec docker
=============================================================================
USAGE
  exit 0
}
# ---- Argument parsing ------------------------------------------------------
while [[ $# -gt 0 ]]; do
  case "$1" in
    -m|--mode)        MODE="${2:-}"; shift 2 ;;
    --dsn)            DSN="${2:-}"; shift 2 ;;
    -H|--host)        HOST="${2:-}"; shift 2 ;;
    -P|--port)        PORT="${2:-}"; shift 2 ;;
    -U|--user)        USER="${2:-}"; shift 2 ;;
    -W|--db-password) DBPASS="${2:-}"; shift 2 ;;
    -d|--dbname)      DBNAME="${2:-}"; shift 2 ;;
    --sslmode)        SSLMODE="${2:-}"; shift 2 ;;
    --config)         CONFIG="${2:-}"; shift 2 ;;
    -c|--container)   CONTAINER="${2:-}"; shift 2 ;;
    --exec)           EXEC_KIND="${2:-}"; shift 2 ;;
    -p|--new-password) NEWPASS="${2:-}"; shift 2 ;;
    -y|--yes)         ASSUME_YES=1; shift ;;
    -h|--help)        usage ;;
    *) die_l "Unknown option: $1 (-h for usage)" ;;
  esac
done

# ---- Read database.* from config.json (local mode only, and only when no connection
#      information was given explicitly) --------------------------------------
# Prefer parsing with python3 (robust); fall back to grep when python3 is missing (config.json
# stores the fields one per line).
read_config_json() {
  local path="$1"
  [[ -f "$path" ]] || return 1
  if command -v python3 >/dev/null 2>&1; then
    python3 - "$path" <<'PY'
import json, sys
try:
    d = json.load(open(sys.argv[1])).get("database", {})
except Exception:
    sys.exit(1)
# Support either a full dsn or the individual fields
if d.get("dsn"):
    print("DSN\t" + d["dsn"]); sys.exit(0)
for k in ("host","port","user","password","dbname","sslmode"):
    if d.get(k) is not None:
        print(k.upper() + "\t" + str(d[k]))
PY
  else
    # Minimal fallback: grep key by key (values are strings or numbers)
    local k
    for k in host port user password dbname sslmode; do
      local v
      v=$(grep -oE "\"$k\"[[:space:]]*:[[:space:]]*(\"[^\"]*\"|[0-9]+)" "$path" 2>/dev/null \
            | head -1 | sed -E "s/.*:[[:space:]]*//; s/^\"//; s/\"$//") || true
      [[ -n "$v" ]] && echo -e "${k^^}\t$v"
    done
  fi
}

apply_config_fields() {
  local line key val
  while IFS=$'\t' read -r key val; do
    [[ -z "$key" ]] && continue
    case "$key" in
      DSN)      [[ -z "$DSN" ]] && DSN="$val" ;;
      HOST)     [[ -z "$HOST" ]] && HOST="$val" ;;
      PORT)     [[ -z "$PORT" ]] && PORT="$val" ;;
      USER)     [[ -z "$USER" ]] && USER="$val" ;;
      PASSWORD) [[ -z "$DBPASS" ]] && DBPASS="$val" ;;
      DBNAME)   [[ -z "$DBNAME" ]] && DBNAME="$val" ;;
      SSLMODE)  [[ -z "$SSLMODE" ]] && SSLMODE="$val" ;;
    esac
  done
}

# ---- Auto-detect the mode ---------------------------------------------------
if [[ -z "$MODE" ]]; then
  if [[ -n "$DSN$HOST$USER$DBNAME" || -n "${ARTEX_INSBHRS_PG_DSN:-}" || -f "${CONFIG:-config.json}" ]]; then
    MODE="local"
  elif command -v docker >/dev/null 2>&1 && [[ -f docker-compose.yml ]]; then
    MODE="docker"
  else
    MODE="local"
  fi
fi
info_l "Deployment mode: $MODE"

# ---- Collect the new password -----------------------------------------------
if [[ -z "$NEWPASS" ]]; then
  read -r -s -p "$(msg 'Enter new password (username is ARTEX-InsBhrs): ')" NEWPASS; echo >&2
  [[ -n "$NEWPASS" ]] || die_l "Password cannot be empty"
  read -r -s -p "$(msg 'Confirm new password: ')" NEWPASS2; echo >&2
  [[ "$NEWPASS" == "$NEWPASS2" ]] || die_l "Passwords do not match"
fi
[[ -n "$NEWPASS" ]] || die_l "Password cannot be empty"

# Hand the password to psql through an environment variable (read via \getenv, never in argv/ps)
export ARTEX_INSBHRS_RESET_NEWPASS="$NEWPASS"

# Generate the bcrypt hash inside the database and upsert it; the password is escaped
# automatically with :'newpw'. CREATE EXTENSION is idempotent; if the database role has no
# permission to create the extension this fails here (see the failure branch of run below).
SQL=$(cat <<SQL
\\set ON_ERROR_STOP on
\\getenv newpw ARTEX_INSBHRS_RESET_NEWPASS
CREATE EXTENSION IF NOT EXISTS pgcrypto;
INSERT INTO settings(key, value)
VALUES ('$PASS_KEY', crypt(:'newpw', gen_salt('bf', $BCRYPT_COST)))
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now();
SQL
)

# ---- Execution --------------------------------------------------------------
if [[ "$MODE" == "local" ]]; then
  # Connection info precedence: CLI arguments > --dsn/$ARTEX_INSBHRS_PG_DSN > config.json
  if [[ -z "$DSN" && -z "$HOST$USER$DBNAME" ]]; then
    [[ -n "${ARTEX_INSBHRS_PG_DSN:-}" ]] && DSN="$ARTEX_INSBHRS_PG_DSN"
  fi
  if [[ -z "$DSN" && -z "$HOST$USER$DBNAME" ]]; then
    cfg="${CONFIG:-config.json}"
    if [[ -f "$cfg" ]]; then
      info_l "Reading database config from $cfg"
      apply_config_fields < <(read_config_json "$cfg")
    fi
  fi

  command -v psql >/dev/null 2>&1 || die_l "psql not found locally (install postgresql-client or use -m docker)"

  declare -a PSQL_ARGS=()
  if [[ -n "$DSN" ]]; then
    PSQL_ARGS=("$DSN")
    target="$DSN"
  else
    [[ -n "$USER"   ]] || die_l "Missing database user (-U) or valid config.json/DSN"
    [[ -n "$DBNAME" ]] || die_l "Missing database name (-d) or valid config.json/DSN"
    HOST="${HOST:-127.0.0.1}"; PORT="${PORT:-5432}"; SSLMODE="${SSLMODE:-disable}"
    PSQL_ARGS=(-h "$HOST" -p "$PORT" -U "$USER" -d "$DBNAME")
    [[ -n "$SSLMODE" ]] && export PGSSLMODE="$SSLMODE"
    [[ -n "$DBPASS" ]] && export PGPASSWORD="$DBPASS"
    target="$USER@$HOST:$PORT/$DBNAME"
  fi

  info_l "Target database: $target"
  if [[ "$ASSUME_YES" -ne 1 ]]; then
    read -r -p "$(msg 'Reset ARTEX-InsBhrs password in this database? [y/N] ')" ans
    [[ "$ans" == "y" || "$ans" == "Y" ]] || die_l "Cancelled"
  fi

  if ! printf '%s\n' "$SQL" | psql "${PSQL_ARGS[@]}" -v ON_ERROR_STOP=1 -q >/dev/null; then
    die_l "Write failed. If pgcrypto is missing or permission was denied, use a role with CREATE EXTENSION privileges or run CREATE EXTENSION pgcrypto first."
  fi

else
  # ---- docker ----
  command -v docker >/dev/null 2>&1 || die_l "docker not found"
  CONTAINER="${CONTAINER:-postgres}"

  # Pick the exec method: prefer docker compose exec (service name), otherwise docker exec
  # (container name)
  if [[ -z "$EXEC_KIND" ]]; then
    if docker compose version >/dev/null 2>&1 && [[ -f docker-compose.yml ]]; then
      EXEC_KIND="compose"
    else
      EXEC_KIND="docker"
    fi
  fi

  # psql credentials inside the container: CLI arguments first, then POSTGRES_* from .env, then
  # the compose defaults (artex-insbhrs)
  if [[ -f .env ]]; then
    # shellcheck disable=SC1091
    set -a; . ./.env; set +a
  fi
  DUSER="${USER:-${POSTGRES_USER:-artex-insbhrs}}"
  DNAME="${DBNAME:-${POSTGRES_DB:-artex-insbhrs}}"
  [[ -n "$DBPASS" ]] && export PGPASSWORD="$DBPASS"
  [[ -z "${PGPASSWORD:-}" && -n "${POSTGRES_PASSWORD:-}" ]] && export PGPASSWORD="$POSTGRES_PASSWORD"

  info_l "Target: psql -U $DUSER -d $DNAME inside container $CONTAINER (exec=$EXEC_KIND)"
  if [[ "$ASSUME_YES" -ne 1 ]]; then
    read -r -p "$(msg 'Reset ARTEX-InsBhrs password in this container database? [y/N] ')" ans
    [[ "$ans" == "y" || "$ans" == "Y" ]] || die_l "Cancelled"
  fi

  # -e with a name only (no value) -> inherited from the current environment, so the password never
  # appears in the argv of the docker command.
  declare -a EXEC_CMD
  if [[ "$EXEC_KIND" == "compose" ]]; then
    EXEC_CMD=(docker compose exec -T -e ARTEX_INSBHRS_RESET_NEWPASS -e PGPASSWORD "$CONTAINER"
              psql -U "$DUSER" -d "$DNAME" -v ON_ERROR_STOP=1 -q)
  else
    EXEC_CMD=(docker exec -i -e ARTEX_INSBHRS_RESET_NEWPASS -e PGPASSWORD "$CONTAINER"
              psql -U "$DUSER" -d "$DNAME" -v ON_ERROR_STOP=1 -q)
  fi

  if ! printf '%s\n' "$SQL" | "${EXEC_CMD[@]}" >/dev/null; then
    die_l "Write failed. Verify the container name (-c), database credentials (.env POSTGRES_*), and pgcrypto extension privileges."
  fi
fi

unset ARTEX_INSBHRS_RESET_NEWPASS
echo "$(msg '✓ ARTEX-InsBhrs admin password reset. Log in with username ARTEX-InsBhrs and the new password (no restart needed).')"
