#!/usr/bin/env bash
# Shared library for ARTEX-InsBhrs Docker deployment, rolling upgrades and safe rollback.
# Loaded by install.sh and update.sh; compatible with macOS Bash 3.2 and Linux Bash 4/5.

DEPLOY_STATE_DIR="${ARTEX_INSBHRS_DEPLOY_STATE_DIR:-.artex-insbhrs-deploy}"
DEPLOY_SNAP_DIR="${DEPLOY_STATE_DIR}/snapshots"
DEPLOY_MAX_SNAPSHOTS="${ARTEX_INSBHRS_DEPLOY_MAX_SNAPSHOTS:-10}"
COMPOSE_FILE="${ARTEX_INSBHRS_COMPOSE_FILE:-docker-compose.yml}"
HEALTH_CHECK_URL="${ARTEX_INSBHRS_HEALTH_URL:-http://127.0.0.1:8787/api/health}"
HEALTH_CHECK_TIMEOUT="${ARTEX_INSBHRS_HEALTH_TIMEOUT:-60}"

# ── Auto-select the script language by system timezone (zh / en; ARTEX_INSBHRS_LANG overrides) ──
# The detection is kept for compatibility (and for the ARTEX_INSBHRS_LANG override), but all
# script output is English now, so the selected value only documents the environment.
detect_system_timezone(){
  local tz=""
  if [ -n "${TZ:-}" ]; then
    tz="${TZ#:}"
  elif [ -r /etc/timezone ]; then
    tz="$(tr -d ' \t\r\n' < /etc/timezone 2>/dev/null || true)"
  fi
  if [ -z "$tz" ] && [ -L /etc/localtime ]; then
    tz="$(readlink /etc/localtime 2>/dev/null || true)"
  fi
  if [ -z "$tz" ] && command -v timedatectl >/dev/null 2>&1; then
    tz="$(timedatectl show -p Timezone --value 2>/dev/null || true)"
  fi
  case "$tz" in
    *zoneinfo/*) tz="${tz#*zoneinfo/}" ;;
  esac
  printf '%s\n' "$tz"
}

detect_script_lang(){
  local override
  override="$(printf '%s' "${ARTEX_INSBHRS_LANG:-}" | tr '[:upper:]' '[:lower:]')"
  case "$override" in
    zh|zh_*|zh-*) printf 'zh\n'; return 0 ;;
    en|en_*|en-*) printf 'en\n'; return 0 ;;
  esac

  local tz tz_lc
  tz="$(detect_system_timezone)"
  tz_lc="$(printf '%s' "$tz" | tr '[:upper:]' '[:lower:]')"
  case "$tz_lc" in
    asia/shanghai|asia/chongqing|asia/chungking|asia/harbin|asia/kashgar|asia/urumqi|\
    asia/hong_kong|asia/macau|asia/macao|asia/taipei|\
    prc|roc|hongkong|etc/gmt-8|cst-8|cst-8:*|hkt|hkt-8*)
      printf 'zh\n'
      return 0
      ;;
    "")
      local abbr offset
      abbr="$(date +%Z 2>/dev/null || true)"
      offset="$(date +%z 2>/dev/null || true)"
      if { [ "$abbr" = "CST" ] && [ "$offset" = "+0800" ]; } || [ "$abbr" = "HKT" ]; then
        printf 'zh\n'
        return 0
      fi
      ;;
  esac
  printf 'en\n'
}

ARTEX_INSBHRS_SCRIPT_LANG="$(detect_script_lang)"

msg(){
  printf '%s' "$1"
}

info(){ printf '\033[36m[*]\033[0m %s\n' "$*"; }
ok(){   printf '\033[32m[+]\033[0m %s\n' "$*"; }
warn(){ printf '\033[33m[!]\033[0m %s\n' "$*" >&2; }
die(){  printf '\033[31m[x]\033[0m %s\n' "$*" >&2; exit 1; }
info_l(){ info "$1"; }
ok_l(){   ok   "$1"; }
warn_l(){ warn "$1"; }
die_l(){  die  "$1"; }
ask(){
  local p="$1" d="${2:-}" a=""
  if [ "${ARTEX_INSBHRS_NONINTERACTIVE:-0}" = "1" ]; then
    echo "$d"
    return 0
  fi
  read -rp "$p${d:+ [$d]}: " a
  echo "${a:-$d}"
}
ask_l(){
  ask "$1" "${2:-}"
}
is_yes(){
  case "${1:-}" in
    y|Y|yes|YES) return 0 ;;
    *) return 1 ;;
  esac
}
rand(){
  local n="${1:-24}"
  LC_ALL=C tr -dc 'A-Za-z0-9' </dev/urandom | head -c "$n"
}

# ── Safe .env read/write (does not rely on sed delimiters; supports paths/URLs/special characters) ──────
env_get(){
  local key="$1" file="${2:-.env}"
  [ -f "$file" ] || return 0
  awk -v k="$key" '
    index($0, k "=") == 1 {
      val = substr($0, length(k) + 2)
      sub(/\r$/, "", val)
      found = val
    }
    END {
      if (length(found) >= 2) {
        c1 = substr(found, 1, 1)
        c2 = substr(found, length(found), 1)
        if ((c1 == "\"" && c2 == "\"") || (c1 == "\x27" && c2 == "\x27")) {
          found = substr(found, 2, length(found) - 2)
        }
      }
      print found
    }
  ' "$file"
}

env_set(){
  local key="$1" val="$2" file="${3:-.env}" tmp
  umask 077
  [ -f "$file" ] || : > "$file"
  tmp="${file}.tmp.$$"
  awk -v k="$key" -v v="$val" '
    BEGIN { done = 0 }
    index($0, k "=") == 1 {
      if (!done) {
        print k "=" v
        done = 1
      }
      next
    }
    { print }
    END {
      if (!done) {
        print k "=" v
      }
    }
  ' "$file" > "$tmp"
  mv "$tmp" "$file"
}

env_ensure(){
  local key="$1" def="$2" file="${3:-.env}" cur
  cur="$(env_get "$key" "$file")"
  if [ -z "$cur" ]; then
    env_set "$key" "$def" "$file"
  fi
}

# ── Version tags and container lookup ─────────────────────────────────────
normalize_tag(){
  local tag="${1:-}"
  if [ -z "$tag" ] || [ "$tag" = "standalone" ]; then
    echo "latest"
    return 0
  fi
  case "$tag" in
    *-standalone)
      echo "${tag%-standalone}"
      ;;
    *)
      echo "$tag"
      ;;
  esac
}

# Find the container ID of a service in the compose file.
find_service_cid(){
  local svc="$1" file="${2:-$COMPOSE_FILE}" cid=""
  if [ -n "$file" ] && [ -f "$file" ]; then
    cid="$(docker compose -f "$file" ps -a -q "$svc" 2>/dev/null | head -n 1 || true)"
    [ -n "$cid" ] && { echo "$cid"; return 0; }
  fi
  return 0
}

# ── .env initialization and migration gap-filling ───────────────────────────
init_base_env(){
  local file="${1:-.env}"
  umask 077
  if [ ! -f "$file" ]; then
    if [ -f .env.example ]; then
      cp .env.example "$file"
    else
      : > "$file"
    fi
  fi
  local cur_pw
  cur_pw="$(env_get POSTGRES_PASSWORD "$file")"
  if [ -z "$cur_pw" ] || [ "$cur_pw" = "change-me-please" ]; then
    local pw
    pw="$(ask_l 'Postgres password (Enter to auto-generate)' "$(rand 24)")"
    env_set POSTGRES_PASSWORD "$pw" "$file"
  fi
  mkdir -p ./data ./skills
}

is_rollback_image_ref(){
  case "${1:-}" in
    artex-insbhrs-rollback/*) return 0 ;;
    *) return 1 ;;
  esac
}

is_snapshot_tag(){
  case "${1:-}" in
    [0-9][0-9][0-9][0-9][0-9][0-9][0-9][0-9]-[0-9][0-9][0-9][0-9][0-9][0-9]-*) return 0 ;;
    *) return 1 ;;
  esac
}

# Restore the pinned rollback images (artex-insbhrs-rollback/*) to the upstream repository/tag so that a
# subsequent ./update.sh --upgrade does not try to pull the local artex-insbhrs-rollback/* tag from Docker Hub.
unpin_rollback_env(){
  local file="${1:-.env}" cur up
  cur="$(env_get ARTEX_INSBHRS_IMAGE "$file")"
  if is_rollback_image_ref "$cur"; then
    up="$(env_get ARTEX_INSBHRS_UPSTREAM_IMAGE "$file")"
    env_set ARTEX_INSBHRS_IMAGE "${up:-ruoji6/artex-insbhrs}" "$file"
  fi
  cur="$(env_get ARTEX_INSBHRS_GATEWAY_IMAGE "$file")"
  if is_rollback_image_ref "$cur"; then
    up="$(env_get ARTEX_INSBHRS_UPSTREAM_GATEWAY_IMAGE "$file")"
    env_set ARTEX_INSBHRS_GATEWAY_IMAGE "${up:-ruoji6/artex-insbhrs-gateway}" "$file"
  fi
  cur="$(env_get ARTEX_INSBHRS_SANDBOX_IMAGE "$file")"
  if is_rollback_image_ref "$cur"; then
    up="$(env_get ARTEX_INSBHRS_UPSTREAM_SANDBOX_IMAGE "$file")"
    env_set ARTEX_INSBHRS_SANDBOX_IMAGE "${up:-ruoji6/artex-insbhrs-sandbox:latest}" "$file"
  fi
  cur="$(env_get ARTEX_INSBHRS_TAG "$file")"
  if is_snapshot_tag "$cur"; then
    up="$(env_get ARTEX_INSBHRS_UPSTREAM_TAG "$file")"
    env_set ARTEX_INSBHRS_TAG "${up:-latest}" "$file"
  fi
}

# ── Automatic sandbox subnet selection ─────────────────────────────────────
# Defaults to 172.30.0.0/16; when it overlaps a local NIC, route or existing Docker network, the first
# free candidate subnet is used instead. The candidates avoid the Docker default address pools
# (172.17-172.31 / 192.168.0.0/16) and 100.64.0.0/10 (CGNAT/Tailscale).
ARTEX_INSBHRS_DEFAULT_SANDBOX_SUBNET="172.30.0.0/16"
ARTEX_INSBHRS_SANDBOX_SUBNET_CANDIDATES="${ARTEX_INSBHRS_SANDBOX_SUBNET_CANDIDATES:-172.30.0.0/16 10.230.0.0/16 10.231.0.0/16 10.232.0.0/16 10.233.0.0/16 10.234.0.0/16 10.235.0.0/16 10.236.0.0/16 10.237.0.0/16 10.238.0.0/16 10.239.0.0/16}"

ipv4_to_int(){
  local o o1 o2 o3 o4 extra
  IFS=. read -r o1 o2 o3 o4 extra <<EOF
$1
EOF
  [ -z "$extra" ] || return 1
  for o in "$o1" "$o2" "$o3" "$o4"; do
    case "$o" in ''|*[!0-9]*) return 1 ;; esac
    [ "$o" -le 255 ] || return 1
  done
  echo $(( (o1 << 24) + (o2 << 16) + (o3 << 8) + o4 ))
}

int_to_ipv4(){
  local n="$1"
  echo "$(( (n >> 24) & 255 )).$(( (n >> 16) & 255 )).$(( (n >> 8) & 255 )).$(( n & 255 ))"
}

# Output "start_int end_int"; a missing prefix length is treated as /32. Returns non-zero for non-IPv4 input.
cidr_range(){
  local cidr="$1" ip bits start size
  ip="${cidr%/*}"
  bits="${cidr#*/}"
  [ "$bits" != "$cidr" ] || bits=32
  case "$bits" in ''|*[!0-9]*) return 1 ;; esac
  [ "$bits" -le 32 ] || return 1
  start="$(ipv4_to_int "$ip")" || return 1
  size=$(( 1 << (32 - bits) ))
  start=$(( start / size * size ))
  echo "$start $(( start + size - 1 ))"
}

cidr_overlaps(){
  local ra rb a0 a1 b0 b1
  ra="$(cidr_range "$1")" || return 1
  rb="$(cidr_range "$2")" || return 1
  a0="${ra% *}"; a1="${ra#* }"; b0="${rb% *}"; b1="${rb#* }"
  [ "$a0" -le "$b1" ] && [ "$b0" -le "$a1" ]
}

cidr_first_host(){
  local r
  r="$(cidr_range "$1")" || return 1
  int_to_ipv4 $(( ${r% *} + 1 ))
}

# List the IPv4 ranges already used on this host: NIC addresses, routing table and existing Docker
# networks (excluding the sandbox network itself).
list_host_used_cidrs(){
  local exclude_net="${1:-}" id name subs s
  if command -v ip >/dev/null 2>&1; then
    ip -4 -o addr show 2>/dev/null | awk '{print $4}'
    ip -4 route show table all 2>/dev/null | awk '
      $1 ~ /^(local|broadcast|unreachable|blackhole|prohibit|throw|multicast|anycast|nat)$/ { print $2; next }
      $1 != "default" { print $1 }'
  fi
  if command -v docker >/dev/null 2>&1; then
    for id in $(docker network ls -q 2>/dev/null || true); do
      name="$(docker network inspect -f '{{.Name}}' "$id" 2>/dev/null || true)"
      [ -n "$name" ] && [ "$name" = "$exclude_net" ] && continue
      subs="$(docker network inspect -f '{{range .IPAM.Config}}{{.Subnet}} {{end}}' "$id" 2>/dev/null || true)"
      for s in $subs; do printf '%s\n' "$s"; done
    done
  fi
}

ensure_sandbox_subnet(){
  local file="${1:-.env}" net cur_sub cur_gw existing e sub gw used cand u conflict picked=""
  net="$(env_get ARTEX_INSBHRS_SANDBOX_NETWORK "$file")"; [ -n "$net" ] || net="artex-insbhrs-sandbox"

  # 1. The user configured it manually: respect that choice and only fill in the missing gateway.
  cur_sub="$(env_get ARTEX_INSBHRS_SANDBOX_SUBNET "$file")"
  if [ -n "$cur_sub" ]; then
    cur_gw="$(env_get ARTEX_INSBHRS_SANDBOX_GATEWAY "$file")"
    if [ -z "$cur_gw" ] && gw="$(cidr_first_host "$cur_sub")"; then
      env_set ARTEX_INSBHRS_SANDBOX_GATEWAY "$gw" "$file"
    fi
    return 0
  fi
  command -v docker >/dev/null 2>&1 || return 0

  # 2. The sandbox network already exists: reuse the current subnet so an upgrade does not change it
  # and force the network to be recreated.
  existing="$(docker network inspect -f '{{range .IPAM.Config}}{{.Subnet}}|{{.Gateway}} {{end}}' "$net" 2>/dev/null || true)"
  for e in $existing; do
    sub="${e%%|*}"; gw="${e#*|}"
    case "$sub" in *:*|"") continue ;; esac
    cidr_range "$sub" >/dev/null 2>&1 || continue
    [ -n "$gw" ] || gw="$(cidr_first_host "$sub")"
    if [ "$sub" != "$ARTEX_INSBHRS_DEFAULT_SANDBOX_SUBNET" ] || [ "$gw" != "$(cidr_first_host "$ARTEX_INSBHRS_DEFAULT_SANDBOX_SUBNET")" ]; then
      env_set ARTEX_INSBHRS_SANDBOX_SUBNET "$sub" "$file"
      env_set ARTEX_INSBHRS_SANDBOX_GATEWAY "$gw" "$file"
      ok_l "Reusing existing sandbox network ${net} subnet ${sub} (gateway ${gw})"
    fi
    return 0
  done

  # 3. Brand new: pick the first candidate subnet that does not conflict with the host networks.
  used="$(list_host_used_cidrs "$net")"
  for cand in $ARTEX_INSBHRS_SANDBOX_SUBNET_CANDIDATES; do
    conflict=0
    for u in $used; do
      if cidr_overlaps "$cand" "$u"; then conflict=1; break; fi
    done
    if [ "$conflict" -eq 0 ]; then picked="$cand"; break; fi
  done
  if [ -z "$picked" ]; then
    warn_l "All candidate sandbox subnets overlap host networks; falling back to ${ARTEX_INSBHRS_DEFAULT_SANDBOX_SUBNET}. If startup fails, set ARTEX_INSBHRS_SANDBOX_SUBNET / ARTEX_INSBHRS_SANDBOX_GATEWAY in .env"
    return 0
  fi
  if [ "$picked" != "$ARTEX_INSBHRS_DEFAULT_SANDBOX_SUBNET" ]; then
    gw="$(cidr_first_host "$picked")"
    env_set ARTEX_INSBHRS_SANDBOX_SUBNET "$picked" "$file"
    env_set ARTEX_INSBHRS_SANDBOX_GATEWAY "$gw" "$file"
    warn_l "Default sandbox subnet ${ARTEX_INSBHRS_DEFAULT_SANDBOX_SUBNET} overlaps an existing host network; switched to ${picked} (gateway ${gw})"
  fi
}

# Check whether a version tag predates v0.3.36 (the built-in authenticated docker-proxy was
# introduced in v0.3.36).
tag_predates_builtin_docker_proxy(){
  local raw="${1#v}" major minor patch
  case "$raw" in
    ""|latest|main|dev|edge) return 1 ;;
  esac
  printf '%s' "$raw" | grep -Eq '^[0-9]+\.[0-9]+\.[0-9]+$' || return 1
  IFS=. read -r major minor patch <<EOF
$raw
EOF
  [ "$major" -lt 0 ] && return 0
  [ "$major" -gt 0 ] && return 1
  [ "$minor" -lt 3 ] && return 0
  [ "$minor" -gt 3 ] && return 1
  [ "$patch" -lt 36 ]
}

prepare_env_for_docker(){
  local tag="${1:-}" file="${2:-.env}"
  init_base_env "$file"
  unpin_rollback_env "$file"
  env_ensure ARTEX_INSBHRS_IMAGE "ruoji6/artex-insbhrs" "$file"
  env_ensure ARTEX_INSBHRS_GATEWAY_IMAGE "ruoji6/artex-insbhrs-gateway" "$file"
  env_ensure ARTEX_INSBHRS_SANDBOX_IMAGE "ruoji6/artex-insbhrs-sandbox:latest" "$file"
  env_set ARTEX_INSBHRS_SANDBOX_MODE "docker" "$file"
  env_ensure ARTEX_INSBHRS_SANDBOX_TRANSPARENT "true" "$file"
  env_ensure ARTEX_INSBHRS_SANDBOX_ALLOW_NET_RAW "true" "$file"
  ensure_sandbox_subnet "$file"

  # Docker picks the default network and the port-publishing target in alphabetical order by network
  # name; the sandbox network name must sort after artex-insbhrs-internal.
  local sbx_net_name
  sbx_net_name="$(env_get ARTEX_INSBHRS_SANDBOX_NETWORK "$file")"
  if [ -n "$sbx_net_name" ] && [ "$(printf '%s\nartex-insbhrs-internal\n' "$sbx_net_name" | LC_ALL=C sort | head -n 1)" = "$sbx_net_name" ]; then
    warn_l "ARTEX_INSBHRS_SANDBOX_NETWORK=${sbx_net_name} sorts before artex-insbhrs-internal, which makes Docker publish :8787 via the sandbox network (unreachable from outside); use a name that sorts after it (e.g. the default artex-insbhrs-sandbox)"
  fi

  local cur_data abs_data
  cur_data="$(env_get ARTEX_INSBHRS_HOST_DATA_DIR "$file")"
  abs_data="$(pwd)/data"
  if [ -z "$cur_data" ] || [ "$cur_data" = "/path/to/ARTEX-InsBhrs/data" ]; then
    env_set ARTEX_INSBHRS_HOST_DATA_DIR "$abs_data" "$file"
    ok_l "Set ARTEX_INSBHRS_HOST_DATA_DIR=${abs_data}"
  fi

  local cur_tok
  cur_tok="$(env_get ARTEX_INSBHRS_GATEWAY_TOKEN "$file")"
  if [ -z "$cur_tok" ]; then
    env_set ARTEX_INSBHRS_GATEWAY_TOKEN "$(rand 32)" "$file"
    ok_l "Auto-generated ARTEX_INSBHRS_GATEWAY_TOKEN"
  fi

  local cur_docker_tok
  cur_docker_tok="$(env_get ARTEX_INSBHRS_DOCKER_PROXY_TOKEN "$file")"
  if [ -z "$cur_docker_tok" ]; then
    env_set ARTEX_INSBHRS_DOCKER_PROXY_TOKEN "$(rand 32)" "$file"
    ok_l "Auto-generated ARTEX_INSBHRS_DOCKER_PROXY_TOKEN"
  fi

  # Password of the non-superuser PostgreSQL account used by the control plane (created/synced by the
  # compose postgres-roles service).
  local cur_pg_app_pw
  cur_pg_app_pw="$(env_get ARTEX_INSBHRS_PG_APP_PASSWORD "$file")"
  if [ -z "$cur_pg_app_pw" ]; then
    env_set ARTEX_INSBHRS_PG_APP_PASSWORD "$(rand 32)" "$file"
    ok_l "Auto-generated ARTEX_INSBHRS_PG_APP_PASSWORD"
  fi

  local compose_uses_builtin_proxy=0
  if [ -f "$COMPOSE_FILE" ] && grep -Eq 'docker-proxy' "$COMPOSE_FILE" 2>/dev/null; then
    compose_uses_builtin_proxy=1
  fi
  if [ -n "$tag" ]; then
    local norm
    norm="$(normalize_tag "$tag")"
    if [ "$compose_uses_builtin_proxy" -eq 1 ] && tag_predates_builtin_docker_proxy "$norm"; then
      warn_l "Requested tag ${norm} predates v0.3.36 (lacks built-in docker-proxy subcommand); docker-socket-proxy may fail to start."
    fi
    env_set ARTEX_INSBHRS_TAG "$norm" "$file"
    ok_l "Set ARTEX_INSBHRS_TAG=${norm}"
  else
    local cur_tag
    cur_tag="$(env_get ARTEX_INSBHRS_TAG "$file")"
    case "$cur_tag" in
      ""|standalone|*-standalone)
        env_set ARTEX_INSBHRS_TAG "$(normalize_tag "$cur_tag")" "$file"
        ;;
      *)
        if [ "$compose_uses_builtin_proxy" -eq 1 ] && tag_predates_builtin_docker_proxy "$cur_tag"; then
          env_set ARTEX_INSBHRS_TAG "latest" "$file"
          warn_l "Detected stale pinned ARTEX_INSBHRS_TAG=${cur_tag} in .env (lacks built-in hardened docker-proxy); automatically switched ARTEX_INSBHRS_TAG=latest."
        fi
        ;;
    esac
  fi
}

# When upgrading from a legacy root container to a non-root (uid 1000) sandbox, grant the existing
# workspaces the missing write permissions.
# Symlinks are strictly skipped so that they cannot be used to modify host files outside the workspace.
prepare_migrated_workspaces(){
  local data_dir="${1:-./data}" d use_sudo=0
  if [ "$(id -u)" -ne 0 ] && command -v sudo >/dev/null 2>&1 && sudo -n true 2>/dev/null; then
    use_sudo=1
  fi
  for d in "${data_dir}/tasks" "${data_dir}/sessions" "${data_dir}/ephemeral"; do
    [ -d "$d" ] || continue
    info_l "Fixing migrated workspace permissions (skipping symlinks): ${d}"
    if [ "$use_sudo" -eq 1 ]; then
      sudo find "$d" ! -type l -type d -exec chmod 0777 {} + 2>/dev/null || true
      sudo find "$d" ! -type l -type f -exec chmod a+rw {} + 2>/dev/null || true
      sudo find "$d" ! -type l -exec chown -h 1000:1000 {} + 2>/dev/null || true
    else
      find "$d" ! -type l -type d -exec chmod 0777 {} + 2>/dev/null || true
      find "$d" ! -type l -type f -exec chmod a+rw {} + 2>/dev/null || true
      if [ "$(id -u)" -eq 0 ]; then
        find "$d" ! -type l -exec chown -h 1000:1000 {} + 2>/dev/null || true
      fi
    fi
  done
}

# Pre-flight checks for the Docker deployment environment (Linux /dev/net/tun, etc.)
preflight_docker(){
  local os_name
  os_name="$(uname -s)"
  if [ "$os_name" != "Linux" ]; then
    warn_l "Detected host OS ${os_name} (non-Linux). The transparent gateway (artex-insbhrs-gateway) requires Linux host networking and /dev/net/tun."
    if [ "${ARTEX_INSBHRS_NONINTERACTIVE:-0}" != "1" ]; then
      is_yes "$(ask_l 'Continue deployment anyway? (y/n)' n)" || die_l "Deployment cancelled"
    fi
    return 0
  fi
  if [ ! -e /dev/net/tun ]; then
    warn_l "/dev/net/tun not found on host: artex-insbhrs-gateway may not enable TUN mode (ensure the tun kernel module is loaded)."
  fi
}

# Verify that docker-compose.yml uses the new sandbox isolation topology (prevents silently falling
# back to local mode when the legacy 2-service orchestration is used by mistake)
validate_sandbox_compose(){
  local file="${1:-$COMPOSE_FILE}" tag_hint="${2:-main}"
  [ -n "$tag_hint" ] && [ "$tag_hint" != "latest" ] || tag_hint="main"
  if [ ! -f "$file" ]; then
    die_l "Compose file not found: ${file}. Sync the latest docker-compose.yml first."
  fi
  if ! grep -Eq '^[[:space:]]*docker-socket-proxy:[[:space:]]*$' "$file" \
    || ! grep -Eq '^[[:space:]]*artex-insbhrs-gateway:[[:space:]]*$' "$file" \
    || ! grep -Eq 'ARTEX_INSBHRS_SANDBOX_MODE' "$file"; then
    warn_l "Detected legacy single-container ${file} (missing docker-socket-proxy / artex-insbhrs-gateway / ARTEX_INSBHRS_SANDBOX_MODE); continuing would leave ARTEX-InsBhrs in local mode."
    warn_l "Update ${file} first and retry (run 'git pull --ff-only' for git clones, or for non-git deployments run):"
    printf '  cp %s %s.bak && curl -fsSL https://raw.githubusercontent.com/RuoJi6/ARTEX/%s/docker-compose.yml -o %s\n' \
      "$file" "$file" "$tag_hint" "$file" >&2
    die_l "Aborted to prevent running with an outdated compose file."
  fi
  if grep -Eq 'tecnativa/docker-socket-proxy' "$file" \
    || ! grep -Eq 'ARTEX_INSBHRS_DOCKER_PROXY_TOKEN' "$file"; then
    warn_l "Detected outdated ${file} using unauthenticated docker-socket-proxy; sync the latest ${file} before upgrading."
    warn_l "Update ${file} first and retry (run 'git pull --ff-only' for git clones, or for non-git deployments run):"
    printf '  cp %s %s.bak && curl -fsSL https://raw.githubusercontent.com/RuoJi6/ARTEX/%s/docker-compose.yml -o %s\n' \
      "$file" "$file" "$tag_hint" "$file" >&2
    die_l "Aborted to avoid running with an unhardened Docker proxy configuration."
  fi
  if awk '
    /^  docker-socket-proxy:[[:space:]]*$/ { in_dsp=1; next }
    in_dsp && (/^  [a-zA-Z0-9_-]+:[[:space:]]*$/ || /^[a-zA-Z0-9_-]+:[[:space:]]*$/) { in_dsp=0 }
    in_dsp && /^[[:space:]]+ports:[[:space:]]*$/ { bad=1 }
    in_dsp && /^[[:space:]]*-[[:space:]]*artex-insbhrs-sandbox[[:space:]]*$/ { bad=1 }
    in_dsp && /^[[:space:]]+artex-insbhrs-sandbox:[[:space:]]*$/ { bad=1 }
    END { exit(bad ? 0 : 1) }
  ' "$file"; then
    die_l "Security check failed: docker-socket-proxy in ${file} must not publish host ports or join artex-insbhrs-sandbox."
  fi
}

# ── Runtime management: stop sandbox containers, the transparent gateway and clean up host rules ─────
stop_sandbox_runtime(){
  local sbx_cids=""
  if command -v docker >/dev/null 2>&1; then
    sbx_cids="$(docker ps -q --filter "label=artex-insbhrs.sandbox.managed=true" 2>/dev/null || true)"
    if [ -n "$sbx_cids" ]; then
      info_l "Stopping running sandbox task/session containers..."
      # shellcheck disable=SC2086
      docker stop -t 10 $sbx_cids >/dev/null 2>&1 || true
    fi
    if [ -f "$COMPOSE_FILE" ]; then
      local gw_cid
      gw_cid="$(find_service_cid artex-insbhrs-gateway "$COMPOSE_FILE")"
      if [ -n "$gw_cid" ]; then
        info_l "Gracefully stopping transparent gateway artex-insbhrs-gateway (cleaning up TUN & iptables rules)..."
        docker compose -f "$COMPOSE_FILE" stop -t 15 artex-insbhrs-gateway >/dev/null 2>&1 || true
      fi
    fi
  fi

  # Fallback cleanup of leftover host routing/iptables rules (e.g. when the gateway was force-killed).
  if [ -x scripts/artex-insbhrs-sandbox-firewall.sh ]; then
    if [ "$(id -u)" -eq 0 ]; then
      ./scripts/artex-insbhrs-sandbox-firewall.sh --cleanup >/dev/null 2>&1 || true
    elif command -v sudo >/dev/null 2>&1 && sudo -n true 2>/dev/null; then
      sudo ./scripts/artex-insbhrs-sandbox-firewall.sh --cleanup >/dev/null 2>&1 || true
    elif command -v ip >/dev/null 2>&1 && ip link show artex-insbhrs-tun0 >/dev/null 2>&1; then
      warn_l "Residual artex-insbhrs-tun0 / policy routing detected on host; to clean up run: sudo ./scripts/artex-insbhrs-sandbox-firewall.sh --cleanup"
    fi
  fi
}

# Apply the host sandbox firewall rules: block direct access from artex-insbhrs-sandbox to artex-insbhrs-internal
# (including docker-socket-proxy:2375), to the :8787 management port and to cloud metadata addresses.
# Called automatically after install, upgrade and rollback.
apply_sandbox_firewall(){
  local file="${1:-.env}"
  [ "${ARTEX_INSBHRS_SKIP_FIREWALL:-0}" = "1" ] && return 0
  [ "$(uname -s)" = "Linux" ] || return 0
  [ -f scripts/artex-insbhrs-sandbox-firewall.sh ] || return 0
  command -v docker >/dev/null 2>&1 || return 0

  local sbx_net sbx_sub sbx_trans
  sbx_net="$(env_get ARTEX_INSBHRS_SANDBOX_NETWORK "$file")"; [ -n "$sbx_net" ] || sbx_net="artex-insbhrs-sandbox"
  sbx_sub="$(env_get ARTEX_INSBHRS_SANDBOX_SUBNET "$file")"
  sbx_trans="$(env_get ARTEX_INSBHRS_SANDBOX_TRANSPARENT "$file")"; [ -n "$sbx_trans" ] || sbx_trans="true"

  local fw_cmd=(env "ARTEX_INSBHRS_SANDBOX_NETWORK=${sbx_net}" "ARTEX_INSBHRS_SANDBOX_TRANSPARENT=${sbx_trans}")
  [ -n "$sbx_sub" ] && fw_cmd+=("ARTEX_INSBHRS_SANDBOX_SUBNET=${sbx_sub}")
  fw_cmd+=(sh ./scripts/artex-insbhrs-sandbox-firewall.sh)

  info_l "Applying host firewall isolation rules between sandbox and internal networks..."
  if [ "$(id -u)" -eq 0 ]; then
    if "${fw_cmd[@]}"; then
      ok_l "Sandbox firewall isolation rules applied"
      return 0
    fi
  elif command -v sudo >/dev/null 2>&1 && sudo -n true 2>/dev/null; then
    if sudo "${fw_cmd[@]}"; then
      ok_l "Sandbox firewall isolation rules applied"
      return 0
    fi
  elif command -v sudo >/dev/null 2>&1 && [ "${ARTEX_INSBHRS_NONINTERACTIVE:-0}" != "1" ] && [ -t 0 ]; then
    if sudo "${fw_cmd[@]}"; then
      ok_l "Sandbox firewall isolation rules applied"
      return 0
    fi
  else
    warn_l "Not root and passwordless sudo unavailable; apply host firewall manually: sudo ARTEX_INSBHRS_SANDBOX_TRANSPARENT=${sbx_trans} ./scripts/artex-insbhrs-sandbox-firewall.sh"
    return 0
  fi
  warn_l "Failed to apply sandbox firewall rules; run manually: sudo ARTEX_INSBHRS_SANDBOX_TRANSPARENT=${sbx_trans} ./scripts/artex-insbhrs-sandbox-firewall.sh"
}

# ── Service health check ───────────────────────────────────────────────────
wait_for_health(){
  local compose_file="$1" timeout_s="${2:-$HEALTH_CHECK_TIMEOUT}" url="${3:-$HEALTH_CHECK_URL}"
  local start_ts now_ts elapsed=0 cid="" state=""
  if [ "${ARTEX_INSBHRS_SKIP_HEALTH:-0}" = "1" ]; then
    return 0
  fi
  start_ts="$(date +%s)"
  info_l "Waiting for service readiness (${url}, timeout ${timeout_s}s)..."
  local http_code=""
  while [ "$elapsed" -lt "$timeout_s" ]; do
    # Force --noproxy '*': hosts often configure http_proxy/all_proxy, and without bypassing the proxy
    # the probe of 127.0.0.1:8787 would be sent to a remote proxy, time out and wrongly trigger an
    # automatic rollback.
    # With HTTP Basic Auth enabled /api/health returns 401 (the process is listening normally), which
    # counts as healthy; 403/5xx/000 still count as not ready so that sandbox-source misdetection or a
    # server-side failure is not masked.
    if command -v curl >/dev/null 2>&1; then
      http_code="$(curl --noproxy '*' -sS --max-time 3 -o /dev/null -w '%{http_code}' "$url" 2>/dev/null || true)"
      case "$http_code" in
        2??)
          ok_l "Health check passed: ${url}"
          return 0
          ;;
        401)
          ok_l "Health check passed (authentication enabled, HTTP 401): ${url}"
          return 0
          ;;
      esac
    fi
    cid="$(find_service_cid artex-insbhrs "$compose_file")"
    if [ -n "$cid" ]; then
      state="$(docker inspect --format '{{.State.Status}}' "$cid" 2>/dev/null || true)"
      if [ "$state" = "exited" ] || [ "$state" = "dead" ]; then
        warn_l "artex-insbhrs container exited unexpectedly (state=${state})"
        return 1
      fi
    fi
    now_ts="$(date +%s)"
    elapsed=$((now_ts - start_ts))
    [ "$elapsed" -lt "$timeout_s" ] || break
    sleep 2
    now_ts="$(date +%s)"
    elapsed=$((now_ts - start_ts))
  done
  warn_l "Timed out waiting for ${url} (${timeout_s}s)"
  return 1
}

# ── Snapshot and rollback engine ───────────────────────────────────────────
snapshot_tag_image(){
  local img_id="$1" rb_tag="$2"
  [ -n "$img_id" ] || return 1
  if docker image inspect "$img_id" >/dev/null 2>&1; then
    docker tag "$img_id" "$rb_tag" >/dev/null 2>&1 && return 0
  fi
  return 1
}

prune_old_snapshots(){
  local max="${1:-$DEPLOY_MAX_SNAPSHOTS}" count=0 dir="" snap_id=""
  [ -d "$DEPLOY_SNAP_DIR" ] || return 0
  # Keep the newest $max snapshots (newest first) and drop older ones together with their local rollback tags
  for dir in $(ls -1dt "${DEPLOY_SNAP_DIR}"/*/ 2>/dev/null || true); do
    count=$((count + 1))
    if [ "$count" -gt "$max" ]; then
      snap_id="$(basename "$dir")"
      docker rmi "artex-insbhrs-rollback/artex-insbhrs:${snap_id}" "artex-insbhrs-rollback/gateway:${snap_id}" "artex-insbhrs-rollback/sandbox:${snap_id}" >/dev/null 2>&1 || true
      rm -rf "$dir"
    fi
  done
}

# Record the current deployment state (.env, exact running image IDs + pinned rollback tags, PG logical
# backup).
# Only the snapshot ID is written to stdout so that callers can capture it.
create_deploy_snapshot(){
  local reason="${1:-upgrade}" skip_db="${2:-0}"
  local ts snap_id snap_dir artex_insbhrs_cid gw_cid pg_cid
  local artex_insbhrs_ref="" artex_insbhrs_id="" artex_insbhrs_rb=""
  local gw_ref="" gw_id="" gw_rb=""
  local sbx_ref="" sbx_id="" sbx_rb=""
  local has_pg_dump="0"

  umask 077
  mkdir -p "$DEPLOY_SNAP_DIR"
  ts="$(date +%Y%m%d-%H%M%S)"
  snap_id="${ts}-${reason}"
  snap_dir="${DEPLOY_SNAP_DIR}/${snap_id}"
  mkdir -p "$snap_dir"

  [ -f .env ] && cp .env "${snap_dir}/dot.env"
  local snap_compose_src="$COMPOSE_FILE"
  # A non-git upgrade first backs the old compose file up to docker-compose.yml.bak and then downloads
  # the new one; if the running docker-socket-proxy is still the legacy tecnativa image while the
  # workspace compose already switched to the built-in docker-proxy, the snapshot must keep the old
  # compose from the .bak file -- otherwise rolling back to an old artex-insbhrs image would crash on startup
  # because it has no docker-proxy subcommand.
  if [ -f "${COMPOSE_FILE}.bak" ] && [ -f "$COMPOSE_FILE" ] && command -v docker >/dev/null 2>&1; then
    local dsp_cid="" dsp_img=""
    dsp_cid="$(find_service_cid docker-socket-proxy "$COMPOSE_FILE")"
    if [ -n "$dsp_cid" ]; then
      dsp_img="$(docker inspect --format '{{.Config.Image}}' "$dsp_cid" 2>/dev/null || true)"
    fi
    if printf '%s' "$dsp_img" | grep -qi 'tecnativa/docker-socket-proxy' \
       && grep -q 'docker-proxy' "$COMPOSE_FILE" \
       && grep -qi 'tecnativa/docker-socket-proxy' "${COMPOSE_FILE}.bak"; then
      snap_compose_src="${COMPOSE_FILE}.bak"
    fi
  fi
  [ -f "$snap_compose_src" ] && cp "$snap_compose_src" "${snap_dir}/docker-compose.yml"
  if command -v docker >/dev/null 2>&1; then
    artex_insbhrs_cid="$(find_service_cid artex-insbhrs)"
    if [ -n "$artex_insbhrs_cid" ]; then
      artex_insbhrs_ref="$(docker inspect --format '{{.Config.Image}}' "$artex_insbhrs_cid" 2>/dev/null || true)"
      artex_insbhrs_id="$(docker inspect --format '{{.Image}}' "$artex_insbhrs_cid" 2>/dev/null || true)"
      if snapshot_tag_image "$artex_insbhrs_id" "artex-insbhrs-rollback/artex-insbhrs:${snap_id}"; then
        artex_insbhrs_rb="artex-insbhrs-rollback/artex-insbhrs:${snap_id}"
      fi
    fi

    gw_cid="$(find_service_cid artex-insbhrs-gateway "$COMPOSE_FILE")"
    if [ -n "$gw_cid" ]; then
      gw_ref="$(docker inspect --format '{{.Config.Image}}' "$gw_cid" 2>/dev/null || true)"
      gw_id="$(docker inspect --format '{{.Image}}' "$gw_cid" 2>/dev/null || true)"
      if snapshot_tag_image "$gw_id" "artex-insbhrs-rollback/gateway:${snap_id}"; then
        gw_rb="artex-insbhrs-rollback/gateway:${snap_id}"
      fi
    fi

    sbx_ref="$(env_get ARTEX_INSBHRS_SANDBOX_IMAGE .env)"
    [ -n "$sbx_ref" ] || sbx_ref="ruoji6/artex-insbhrs-sandbox:latest"
    if docker image inspect "$sbx_ref" >/dev/null 2>&1; then
      sbx_id="$(docker image inspect --format '{{.Id}}' "$sbx_ref" 2>/dev/null || true)"
      if snapshot_tag_image "$sbx_id" "artex-insbhrs-rollback/sandbox:${snap_id}"; then
        sbx_rb="artex-insbhrs-rollback/sandbox:${snap_id}"
      fi
    fi
    if [ "$skip_db" != "1" ]; then
      pg_cid="$(find_service_cid postgres)"
      if [ -n "$pg_cid" ] && [ "$(docker inspect --format '{{.State.Running}}' "$pg_cid" 2>/dev/null || true)" = "true" ]; then
        local pg_user pg_db
        pg_user="$(env_get POSTGRES_USER .env)"; [ -n "$pg_user" ] || pg_user="artex-insbhrs"
        pg_db="$(env_get POSTGRES_DB .env)"; [ -n "$pg_db" ] || pg_db="artex-insbhrs"
        if docker exec "$pg_cid" pg_dump --no-owner --no-privileges -U "$pg_user" -d "$pg_db" 2>/dev/null | gzip > "${snap_dir}/postgres.sql.gz"; then
          if [ -s "${snap_dir}/postgres.sql.gz" ]; then
            has_pg_dump="1"
          else
            rm -f "${snap_dir}/postgres.sql.gz"
          fi
        else
          rm -f "${snap_dir}/postgres.sql.gz"
        fi
      fi
    fi
  fi

  cat > "${snap_dir}/meta.env" <<META
SNAP_ID=${snap_id}
SNAP_TIME=${ts}
SNAP_REASON=${reason}
ARTEX_INSBHRS_IMAGE_REF=${artex_insbhrs_ref}
ARTEX_INSBHRS_IMAGE_ID=${artex_insbhrs_id}
ARTEX_INSBHRS_ROLLBACK_TAG=${artex_insbhrs_rb}
GATEWAY_IMAGE_REF=${gw_ref}
GATEWAY_IMAGE_ID=${gw_id}
GATEWAY_ROLLBACK_TAG=${gw_rb}
SANDBOX_IMAGE_REF=${sbx_ref}
SANDBOX_IMAGE_ID=${sbx_id}
SANDBOX_ROLLBACK_TAG=${sbx_rb}
HAS_PG_DUMP=${has_pg_dump}
META
  printf '%s\n' "$snap_id" > "${DEPLOY_STATE_DIR}/latest"
  prune_old_snapshots "$DEPLOY_MAX_SNAPSHOTS"
  echo "$snap_id"
}

list_deploy_snapshots(){
  if [ ! -d "$DEPLOY_SNAP_DIR" ]; then
    info_l "No deployment snapshots found (created automatically before upgrades)"
    return 0
  fi
  local found=0 dir snap_id img pg reason
  for dir in $(ls -1dt "${DEPLOY_SNAP_DIR}"/*/ 2>/dev/null || true); do
    [ -f "${dir}/meta.env" ] || continue
    found=1
    snap_id="$(env_get SNAP_ID "${dir}/meta.env")"
    img="$(env_get ARTEX_INSBHRS_IMAGE_REF "${dir}/meta.env")"
    pg="$(env_get HAS_PG_DUMP "${dir}/meta.env")"
    reason="$(env_get SNAP_REASON "${dir}/meta.env")"
    printf '  - %s  [image: %s]  [DB backup: %s]  [reason: %s]\n' \
      "$snap_id" "${img:-unknown}" "$([ "$pg" = "1" ] && echo "yes" || echo "no")" "${reason:-?}"
  done
  if [ "$found" -eq 0 ]; then
    info_l "No deployment snapshots found"
  fi
}

# Restore the local rollback images from the snapshot to their target tags, so the rollback is exact
# even when :latest has moved on or the host is offline.
restore_snapshot_images(){
  local meta="$1"
  local artex_insbhrs_rb artex_insbhrs_ref gw_rb gw_ref sbx_rb sbx_ref
  artex_insbhrs_rb="$(env_get ARTEX_INSBHRS_ROLLBACK_TAG "$meta")"
  artex_insbhrs_ref="$(env_get ARTEX_INSBHRS_IMAGE_REF "$meta")"
  gw_rb="$(env_get GATEWAY_ROLLBACK_TAG "$meta")"
  gw_ref="$(env_get GATEWAY_IMAGE_REF "$meta")"
  sbx_rb="$(env_get SANDBOX_ROLLBACK_TAG "$meta")"
  sbx_ref="$(env_get SANDBOX_IMAGE_REF "$meta")"

  # First save the non-rollback upstream repository and tag so that a later ./update.sh --upgrade
  # switches back to the upstream images correctly.
  local orig_img orig_tag orig_gw orig_sbx
  orig_img="$(env_get ARTEX_INSBHRS_IMAGE .env)"
  orig_tag="$(env_get ARTEX_INSBHRS_TAG .env)"
  orig_gw="$(env_get ARTEX_INSBHRS_GATEWAY_IMAGE .env)"
  orig_sbx="$(env_get ARTEX_INSBHRS_SANDBOX_IMAGE .env)"
  if [ -n "$orig_img" ] && ! is_rollback_image_ref "$orig_img"; then
    env_set ARTEX_INSBHRS_UPSTREAM_IMAGE "$orig_img" .env
  fi
  if [ -n "$orig_tag" ] && ! is_snapshot_tag "$orig_tag"; then
    env_set ARTEX_INSBHRS_UPSTREAM_TAG "$orig_tag" .env
  fi
  if [ -n "$orig_gw" ] && ! is_rollback_image_ref "$orig_gw"; then
    env_set ARTEX_INSBHRS_UPSTREAM_GATEWAY_IMAGE "$orig_gw" .env
  fi
  if [ -n "$orig_sbx" ] && ! is_rollback_image_ref "$orig_sbx"; then
    env_set ARTEX_INSBHRS_UPSTREAM_SANDBOX_IMAGE "$orig_sbx" .env
  fi

  if [ -n "$artex_insbhrs_rb" ] && docker image inspect "$artex_insbhrs_rb" >/dev/null 2>&1; then
    if [ -n "$artex_insbhrs_ref" ] && ! is_rollback_image_ref "$artex_insbhrs_ref"; then
      docker tag "$artex_insbhrs_rb" "$artex_insbhrs_ref" >/dev/null 2>&1 || true
    fi
    env_set ARTEX_INSBHRS_IMAGE "${artex_insbhrs_rb%:*}" .env
    env_set ARTEX_INSBHRS_TAG "${artex_insbhrs_rb##*:}" .env
    ok_l "Pinned local rollback image: ${artex_insbhrs_rb} (original: ${artex_insbhrs_ref:-unknown})"
  elif [ -n "$artex_insbhrs_ref" ]; then
    local repo="${artex_insbhrs_ref%:*}" tag="${artex_insbhrs_ref##*:}"
    if [ "$repo" != "$artex_insbhrs_ref" ] && [ -n "$tag" ]; then
      env_set ARTEX_INSBHRS_IMAGE "$repo" .env
      env_set ARTEX_INSBHRS_TAG "$tag" .env
    fi
  fi

  local cur_tag
  cur_tag="$(env_get ARTEX_INSBHRS_TAG .env)"
  if [ -n "$gw_rb" ] && docker image inspect "$gw_rb" >/dev/null 2>&1; then
    if [ -n "$gw_ref" ] && ! is_rollback_image_ref "$gw_ref"; then
      docker tag "$gw_rb" "$gw_ref" >/dev/null 2>&1 || true
    fi
    env_set ARTEX_INSBHRS_GATEWAY_IMAGE "${gw_rb%:*}" .env
    # artex-insbhrs-rollback/artex-insbhrs and artex-insbhrs-rollback/gateway share the same :<snap_id> tag and do not conflict.
    if [ -n "$cur_tag" ] && [ "$cur_tag" != "${gw_rb##*:}" ]; then
      docker tag "$gw_rb" "${gw_rb%:*}:${cur_tag}" >/dev/null 2>&1 || true
    fi
  elif is_snapshot_tag "$cur_tag"; then
    # The snapshot has no gateway image (e.g. an upgrade from a gateway-less legacy version failed):
    # try the target version, latest and any local gateway image already present on this host, in that
    # order, so compose never tries to pull or build a non-existent snapshot tag.
    local gw_repo="${orig_gw:-ruoji6/artex-insbhrs-gateway}" fallback_gw="" cand
    is_rollback_image_ref "$gw_repo" && gw_repo="ruoji6/artex-insbhrs-gateway"
    for cand in \
      "$( [ -n "$orig_tag" ] && ! is_snapshot_tag "$orig_tag" && printf '%s:%s' "$gw_repo" "$orig_tag" )" \
      "${gw_repo}:latest" \
      "$(docker images --format '{{.Repository}}:{{.Tag}}' "$gw_repo" 2>/dev/null | grep -v ':<none>$' | head -n 1 || true)"; do
      [ -n "$cand" ] || continue
      if docker image inspect "$cand" >/dev/null 2>&1; then fallback_gw="$cand"; break; fi
    done
    if [ -n "$fallback_gw" ]; then
      docker tag "$fallback_gw" "artex-insbhrs-rollback/gateway:${cur_tag}" >/dev/null 2>&1 || true
      env_set ARTEX_INSBHRS_GATEWAY_IMAGE "artex-insbhrs-rollback/gateway" .env
      ok_l "Snapshot has no gateway image; using local ${fallback_gw} for rollback"
    else
      warn_l "Snapshot has no gateway image and no local artex-insbhrs-gateway image was found; the gateway may fail to start"
    fi
  fi

  if [ -n "$sbx_rb" ] && docker image inspect "$sbx_rb" >/dev/null 2>&1; then
    if [ -n "$sbx_ref" ] && ! is_rollback_image_ref "$sbx_ref"; then
      docker tag "$sbx_rb" "$sbx_ref" >/dev/null 2>&1 || true
    fi
    env_set ARTEX_INSBHRS_SANDBOX_IMAGE "$sbx_rb" .env
  fi
}

restore_postgres_dump(){
  local dump_gz="$1" compose_file="$2"
  [ -f "$dump_gz" ] || die_l "Database backup not found in snapshot: ${dump_gz}"
  local pg_cid pg_user pg_db
  pg_cid="$(find_service_cid postgres "$compose_file")"
  [ -n "$pg_cid" ] || die_l "No running postgres container found; cannot restore database backup"
  pg_user="$(env_get POSTGRES_USER .env)"; [ -n "$pg_user" ] || pg_user="artex-insbhrs"
  pg_db="$(env_get POSTGRES_DB .env)"; [ -n "$pg_db" ] || pg_db="artex-insbhrs"

  info_l "Stopping artex-insbhrs and restoring PostgreSQL snapshot (${dump_gz})..."
  docker compose -f "$compose_file" stop artex-insbhrs >/dev/null 2>&1 || true
  docker exec "$pg_cid" psql -U "$pg_user" -d postgres -v ON_ERROR_STOP=1 \
    -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname='${pg_db}' AND pid <> pg_backend_pid();" >/dev/null 2>&1 || true
  docker exec "$pg_cid" psql -U "$pg_user" -d "$pg_db" -v ON_ERROR_STOP=1 \
    -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;" >/dev/null
  gzip -dc "$dump_gz" | docker exec -i "$pg_cid" psql -U "$pg_user" -d "$pg_db" -v ON_ERROR_STOP=1 >/dev/null
  ok_l "PostgreSQL snapshot restored"
}

rollback_to_snapshot(){
  local snap_id="${1:-}" restore_db="${2:-0}"
  if [ -z "$snap_id" ]; then
    [ -f "${DEPLOY_STATE_DIR}/latest" ] || die_l "No rollback snapshot found (${DEPLOY_STATE_DIR}/latest does not exist)"
    snap_id="$(cat "${DEPLOY_STATE_DIR}/latest")"
  fi
  local snap_dir="${DEPLOY_SNAP_DIR}/${snap_id}"
  local meta="${snap_dir}/meta.env"
  [ -f "$meta" ] || die_l "Snapshot not found: ${snap_id} (run ./update.sh --list-snapshots to list snapshots)"

  info_l "Rolling back to snapshot ${snap_id}..."

  stop_sandbox_runtime

  if [ -f .env ]; then
    cp .env "${DEPLOY_STATE_DIR}/env.before-rollback.$(date +%Y%m%d-%H%M%S)" 2>/dev/null || true
  fi
  if [ -f "${snap_dir}/dot.env" ]; then
    cp "${snap_dir}/dot.env" .env
    chmod 600 .env 2>/dev/null || true
  fi
  if [ -f "${snap_dir}/docker-compose.yml" ]; then
    cp "${snap_dir}/docker-compose.yml" "$COMPOSE_FILE"
  fi

  env_set ARTEX_INSBHRS_SANDBOX_MODE "docker" .env
  if [ -f "$COMPOSE_FILE" ] && grep -Eq 'ARTEX_INSBHRS_DOCKER_PROXY_TOKEN' "$COMPOSE_FILE"; then
    env_ensure ARTEX_INSBHRS_DOCKER_PROXY_TOKEN "$(rand 32)" .env
  fi
  if [ -f "$COMPOSE_FILE" ] && grep -Eq 'ARTEX_INSBHRS_PG_APP_PASSWORD' "$COMPOSE_FILE"; then
    env_ensure ARTEX_INSBHRS_PG_APP_PASSWORD "$(rand 32)" .env
  fi
  restore_snapshot_images "$meta"

  if [ "$restore_db" = "1" ]; then
    docker compose -f "$COMPOSE_FILE" up -d postgres
    restore_postgres_dump "${snap_dir}/postgres.sql.gz" "$COMPOSE_FILE"
  fi

  info_l "Starting services (${COMPOSE_FILE} --remove-orphans)..."
  # The rollback only uses images already present on this host and never builds in the deployment
  # directory (a non-git deployment has no Dockerfile).
  docker compose -f "$COMPOSE_FILE" up -d --remove-orphans --no-build

  if wait_for_health "$COMPOSE_FILE"; then
    apply_sandbox_firewall .env
    ok_l "Rollback complete -> http://localhost:8787"
  else
    die_l "Health check failed after rollback; check logs: docker compose -f ${COMPOSE_FILE} logs --tail=80 artex-insbhrs"
  fi
}

# ── Pull and start the services ───────────────────────────────────────────
# Determine the target platform of the local Docker daemon (e.g. linux/amd64, linux/arm64).
docker_target_platform(){
  local plat arch
  plat="$(docker version --format '{{.Server.Os}}/{{.Server.Arch}}' 2>/dev/null || true)"
  case "$plat" in
    ""|"/"|*"<no value>"*) ;;
    */*) printf '%s\n' "$plat"; return 0 ;;
  esac
  arch="$(uname -m 2>/dev/null || true)"
  case "$arch" in
    x86_64|amd64)  printf 'linux/amd64\n' ;;
    aarch64|arm64) printf 'linux/arm64\n' ;;
    armv7l)        printf 'linux/arm/v7\n' ;;
    *)             printf 'linux/%s\n' "$arch" ;;
  esac
}

# List every image involved in this deployment (compose service images + sandbox image), keeping the
# order and removing duplicates.
resolve_deploy_images(){
  local compose_file="${1:-$COMPOSE_FILE}" env_file="${2:-.env}"
  local imgs="" sbx_img pg_img artex_insbhrs_img gw_img artex_insbhrs_tag
  if [ -f "$compose_file" ] && command -v docker >/dev/null 2>&1; then
    imgs="$(docker compose -f "$compose_file" config --images 2>/dev/null | sed '/^[[:space:]]*$/d' || true)"
  fi
  if [ -z "$imgs" ]; then
    artex_insbhrs_img="$(env_get ARTEX_INSBHRS_IMAGE "$env_file")"; [ -n "$artex_insbhrs_img" ] || artex_insbhrs_img="ruoji6/artex-insbhrs"
    gw_img="$(env_get ARTEX_INSBHRS_GATEWAY_IMAGE "$env_file")"; [ -n "$gw_img" ] || gw_img="ruoji6/artex-insbhrs-gateway"
    artex_insbhrs_tag="$(env_get ARTEX_INSBHRS_TAG "$env_file")"; [ -n "$artex_insbhrs_tag" ] || artex_insbhrs_tag="latest"
    pg_img=""
    if [ -f "$compose_file" ]; then
      pg_img="$(awk '
        /^services:[[:space:]]*$/ { in_s=1; next }
        in_s && /^[^[:space:]]/ { in_s=0 }
        in_s && /^  postgres:[[:space:]]*$/ { in_pg=1; next }
        in_pg && /^  [^[:space:]]/ { in_pg=0 }
        in_pg && /^[[:space:]]+image:[[:space:]]*/ {
          sub(/^[[:space:]]+image:[[:space:]]*/, "")
          gsub(/["'\''[:space:]]/, "")
          print; exit
        }
      ' "$compose_file" 2>/dev/null || true)"
    fi
    [ -n "$pg_img" ] || pg_img="postgres:16-alpine"
    imgs="$(printf '%s\n%s:%s\n%s:%s\n' "$pg_img" "$artex_insbhrs_img" "$artex_insbhrs_tag" "$gw_img" "$artex_insbhrs_tag")"
  fi
  sbx_img="$(env_get ARTEX_INSBHRS_SANDBOX_IMAGE "$env_file")"
  [ -n "$sbx_img" ] || sbx_img="ruoji6/artex-insbhrs-sandbox:latest"
  printf '%s\n%s\n' "$imgs" "$sbx_img" | awk 'NF && !seen[$0]++'
}

# Return the sha256:... digests from the local image's RepoDigests (one per line).
# Returns non-zero when the image does not exist locally.
local_image_repo_digests(){
  local img="$1" raw
  raw="$(docker image inspect --format '{{range .RepoDigests}}{{.}}{{"\n"}}{{end}}' "$img" 2>/dev/null)" || return 1
  printf '%s\n' "$raw" | awk -F'@' 'NF>=2 && $2 ~ /^sha256:[0-9a-fA-F]+$/ { print tolower($2) }' | awk '!seen[$0]++'
}

# Query the digests of the remote image manifest (without pulling image layers).
# Output format:
#   manifest:sha256:...   (top-level manifest list / OCI Index digest, or the digest of the manifest
#                          matching the local platform)
#   config:sha256:...     (config digest used by the `manifest inspect -v` fallback)
# Returns non-zero when nothing is found; the caller then conservatively falls back to docker pull.
remote_image_digests(){
  local img="$1" platform out parsed
  platform="$(docker_target_platform)"

  # Prefer docker buildx imagetools inspect (not an experimental feature; it directly returns the
  # top-level Index/Manifest digest and the per-platform digests).
  if out="$(docker buildx imagetools inspect "$img" 2>/dev/null)" && [ -n "$out" ]; then
    parsed="$(printf '%s\n' "$out" | awk -v target="$platform" '
      /^Digest:[[:space:]]*sha256:[0-9a-fA-F]+/ {
        print "manifest:" tolower($2)
        next
      }
      /^[[:space:]]*$/ {
        cur = ""
        next
      }
      /^[[:space:]]+Name:[[:space:]]*.*@sha256:[0-9a-fA-F]+/ {
        cur = $0
        sub(/^.*@/, "", cur)
        sub(/[[:space:]].*$/, "", cur)
        cur = tolower(cur)
        next
      }
      /^[[:space:]]+Platform:[[:space:]]*/ && cur != "" {
        p = $2
        if (p == target || (target == "linux/arm64" && p == "linux/arm64/v8")) {
          print "manifest:" cur
        }
        cur = ""
        next
      }
    ' | awk '!seen[$0]++')"
    if [ -n "$parsed" ]; then
      printf '%s\n' "$parsed"
      return 0
    fi
  fi

  # Fallback: try docker manifest inspect -v when the buildx plugin is not installed.
  if out="$(DOCKER_CLI_EXPERIMENTAL=enabled docker manifest inspect -v "$img" 2>/dev/null)" && [ -n "$out" ]; then
    parsed="$(printf '%s\n' "$out" | awk -v target="$platform" '
      function emit() {
        if (desc == "" && cfg == "") return
        if ((os == "" && arch == "") || (os "/" arch) == target) {
          if (desc != "") print "manifest:" tolower(desc)
          if (cfg != "")  print "config:" tolower(cfg)
        }
      }
      /"Ref":[[:space:]]*"/ {
        emit()
        desc=""; cfg=""; os=""; arch=""; sec=""
        next
      }
      /"Descriptor":[[:space:]]*\{/ { sec="desc"; next }
      /"platform":[[:space:]]*\{/   { sec="plat"; next }
      /"config":[[:space:]]*\{/     { sec="cfg";  next }
      /"layers":[[:space:]]*\[/     { sec="other"; next }
      /"digest":[[:space:]]*"sha256:[0-9a-fA-F]+"/ {
        val = $0
        sub(/^.*"digest":[[:space:]]*"/, "", val)
        sub(/".*$/, "", val)
        if (sec == "desc" && desc == "") desc = val
        else if (sec == "cfg" && cfg == "") cfg = val
        next
      }
      sec == "plat" && /"os":[[:space:]]*"/ {
        val = $0; sub(/^.*"os":[[:space:]]*"/, "", val); sub(/".*$/, "", val); os = val; next
      }
      sec == "plat" && /"architecture":[[:space:]]*"/ {
        val = $0; sub(/^.*"architecture":[[:space:]]*"/, "", val); sub(/".*$/, "", val); arch = val; next
      }
      END { emit() }
    ' | awk '!seen[$0]++')"
    if [ -n "$parsed" ]; then
      printf '%s\n' "$parsed"
      return 0
    fi
  fi

  return 1
}

# Check whether the local image matches the remote manifest digests: return 0 when they match (the
# pull can be skipped), otherwise return 1.
image_is_up_to_date(){
  local img="$1" local_digests local_id remote_entries entry kind val
  local_digests="$(local_image_repo_digests "$img")" || return 1
  [ -n "$local_digests" ] || return 1
  local_id="$(docker image inspect --format '{{.Id}}' "$img" 2>/dev/null | tr '[:upper:]' '[:lower:]' || true)"

  remote_entries="$(remote_image_digests "$img")" || return 1
  [ -n "$remote_entries" ] || return 1

  while IFS= read -r entry; do
    [ -n "$entry" ] || continue
    kind="${entry%%:*}"
    val="${entry#*:}"
    case "$kind" in
      manifest)
        if printf '%s\n' "$local_digests" | grep -Fqx "$val"; then
          return 0
        fi
        ;;
      config)
        if [ -n "$local_id" ] && [ "$local_id" = "$val" ]; then
          return 0
        fi
        ;;
    esac
  done <<EOF
$remote_entries
EOF
  return 1
}

pull_image_if_changed(){
  local img="$1"
  if image_is_up_to_date "$img"; then
    info_l "Image digest unchanged; skipping pull: ${img}"
    return 0
  fi
  info_l "Pulling image: ${img}..."
  docker pull "$img"
}

pull_docker_images(){
  local images img
  if [ "${ARTEX_INSBHRS_SKIP_PULL:-0}" = "1" ]; then
    info_l "Skipped image pull (ARTEX_INSBHRS_SKIP_PULL=1)"
    return 0
  fi
  images="$(resolve_deploy_images "$COMPOSE_FILE" .env)"
  while IFS= read -r img; do
    [ -n "$img" ] || continue
    pull_image_if_changed "$img"
  done <<EOF
$images
EOF
}

# Check whether the internal network (artex-insbhrs-internal) and the network attachments of the core service
# containers are consistent:
#   - any core service (postgres / docker-socket-proxy / artex-insbhrs) is still attached to a legacy
#     *_artex-internal or *-artex-insbhrs-internal network
#   - any core service is missing the fixed-name artex-insbhrs-internal network
#   - docker-socket-proxy is not running or lacks the docker-socket-proxy DNS alias on artex-insbhrs-internal
# When any condition matches, return 0 to suggest recreating the containers with --force-recreate
# (the data volumes stay untouched).
needs_internal_network_recreate(){
  local file="${1:-$COMPOSE_FILE}" svc cid nets status aliases
  command -v docker >/dev/null 2>&1 || return 1
  grep -Eq '^[[:space:]]*name:[[:space:]]*artex-insbhrs-internal[[:space:]]*$' "$file" 2>/dev/null || return 1
  for svc in postgres docker-socket-proxy artex-insbhrs; do
    cid="$(find_service_cid "$svc" "$file")"
    [ -n "$cid" ] || continue
    nets="$(docker inspect --format '{{range $k, $_ := .NetworkSettings.Networks}}{{$k}} {{end}}' "$cid" 2>/dev/null || true)"
    [ -n "$nets" ] || continue
    case " $nets " in
      *"_artex-internal "*|*"-artex-insbhrs-internal "*) return 0 ;;
    esac
    case " $nets " in
      *" artex-insbhrs-internal "*) ;;
      *) return 0 ;;
    esac
    if [ "$svc" = "docker-socket-proxy" ]; then
      status="$(docker inspect --format '{{.State.Status}}' "$cid" 2>/dev/null || true)"
      if [ -n "$status" ] && [ "$status" != "running" ]; then
        return 0
      fi
      aliases="$(docker inspect --format '{{with index .NetworkSettings.Networks "artex-insbhrs-internal"}}{{range .Aliases}}{{.}} {{end}}{{end}}' "$cid" 2>/dev/null || true)"
      if [ -n "$aliases" ]; then
        case " $aliases " in
          *" docker-socket-proxy "*) ;;
          *) return 0 ;;
        esac
      fi
    fi
  done
  return 1
}

# Verify that the artex-insbhrs container can resolve and authenticate against docker-socket-proxy:2375 on
# artex-insbhrs-internal.
verify_sandbox_proxy_network(){
  local file="${1:-$COMPOSE_FILE}" artex_insbhrs_cid dsp_cid dsp_status dsp_nets artex_insbhrs_nets tok code
  [ "${ARTEX_INSBHRS_SKIP_HEALTH:-0}" = "1" ] && return 0
  command -v docker >/dev/null 2>&1 || return 0
  grep -Eq '^[[:space:]]*docker-socket-proxy:[[:space:]]*$' "$file" 2>/dev/null || return 0

  artex_insbhrs_cid="$(find_service_cid artex-insbhrs "$file")"
  dsp_cid="$(find_service_cid docker-socket-proxy "$file")"
  if [ -z "$artex_insbhrs_cid" ] || [ -z "$dsp_cid" ]; then
    warn_l "Missing running artex-insbhrs or docker-socket-proxy container"
    return 1
  fi
  dsp_status="$(docker inspect --format '{{.State.Status}}' "$dsp_cid" 2>/dev/null || true)"
  if [ -n "$dsp_status" ] && [ "$dsp_status" != "running" ]; then
    warn_l "docker-socket-proxy container is not running (state=${dsp_status})"
    return 1
  fi
  if grep -Eq '^[[:space:]]*name:[[:space:]]*artex-insbhrs-internal[[:space:]]*$' "$file" 2>/dev/null; then
    dsp_nets="$(docker inspect --format '{{range $k, $_ := .NetworkSettings.Networks}}{{$k}} {{end}}' "$dsp_cid" 2>/dev/null || true)"
    artex_insbhrs_nets="$(docker inspect --format '{{range $k, $_ := .NetworkSettings.Networks}}{{$k}} {{end}}' "$artex_insbhrs_cid" 2>/dev/null || true)"
    if [ -n "$dsp_nets" ]; then
      case " $dsp_nets " in
        *" artex-insbhrs-internal "*) ;;
        *)
          warn_l "docker-socket-proxy is not attached to artex-insbhrs-internal (current: ${dsp_nets})"
          return 1
          ;;
      esac
    fi
    if [ -n "$artex_insbhrs_nets" ]; then
      case " $artex_insbhrs_nets " in
        *" artex-insbhrs-internal "*) ;;
        *)
          warn_l "artex-insbhrs is not attached to artex-insbhrs-internal (current: ${artex_insbhrs_nets})"
          return 1
          ;;
      esac
    fi
  fi

  tok="$(env_get ARTEX_INSBHRS_DOCKER_PROXY_TOKEN .env)"
  local curl_args=(--noproxy '*' -sS --max-time 3 -o /dev/null -w '%{http_code}')
  if [ -n "$tok" ]; then
    curl_args+=(-H "X-Artex-InsBhrs-Docker-Token: ${tok}")
  fi
  code="$(docker exec "$artex_insbhrs_cid" curl "${curl_args[@]}" http://docker-socket-proxy:2375/_ping 2>/dev/null || true)"
  if [ "$code" != "200" ]; then
    warn_l "artex-insbhrs cannot resolve or reach docker-socket-proxy:2375 (HTTP ${code:-000})"
    return 1
  fi
  ok_l "Sandbox proxy DNS & network connectivity verified (docker-socket-proxy:2375)"
  return 0
}

# Clean up legacy <project>_artex-insbhrs-internal orphan networks that no container is attached to after the
# migration.
cleanup_legacy_internal_networks(){
  local net cnt
  command -v docker >/dev/null 2>&1 || return 0
  for net in $(docker network ls --format '{{.Name}}' 2>/dev/null | awk '$0 != "artex-insbhrs-internal" && ($0 ~ /[_-]artex-insbhrs-internal$/ || $0 ~ /[_-]artex-internal$/) {print}'); do
    cnt="$(docker network inspect -f '{{len .Containers}}' "$net" 2>/dev/null || echo 1)"
    if [ "$cnt" = "0" ]; then
      docker network rm "$net" >/dev/null 2>&1 || true
    fi
  done
}

deploy_with_rollback(){
  local snap_id="${1:-}"

  pull_docker_images
  local up_args=(-d --remove-orphans)
  if needs_internal_network_recreate "$COMPOSE_FILE"; then
    info_l "Detected internal network / docker-socket-proxy attachment drift; recreating service containers onto fixed artex-insbhrs-internal (data volumes preserved)..."
    up_args+=(--force-recreate)
  fi
  info_l "Starting services (${COMPOSE_FILE})..."
  local ok_deploy=1
  if ! docker compose -f "$COMPOSE_FILE" up "${up_args[@]}" || ! wait_for_health "$COMPOSE_FILE"; then
    ok_deploy=0
  elif ! verify_sandbox_proxy_network "$COMPOSE_FILE"; then
    warn_l "Detected sandbox proxy DNS/network mismatch; recreating docker-socket-proxy and artex-insbhrs to repair..."
    if ! docker compose -f "$COMPOSE_FILE" up -d --remove-orphans --force-recreate docker-socket-proxy artex-insbhrs \
      || ! wait_for_health "$COMPOSE_FILE" \
      || ! verify_sandbox_proxy_network "$COMPOSE_FILE"; then
      ok_deploy=0
    fi
  fi
  if [ "$ok_deploy" -ne 1 ]; then
    if [ -n "$snap_id" ] && [ -f "${DEPLOY_SNAP_DIR}/${snap_id}/meta.env" ]; then
      warn_l "Automatically rolling back to pre-upgrade snapshot ${snap_id}..."
      rollback_to_snapshot "$snap_id" 0
      die_l "Automatically rolled back to ${snap_id}; investigate the failure and retry"
    fi
    die_l "Startup failed; check logs: docker compose -f ${COMPOSE_FILE} logs --tail=80 artex-insbhrs"
  fi
  cleanup_legacy_internal_networks
  apply_sandbox_firewall .env
}
