#!/usr/bin/env bash
# ARTEX-InsBhrs upgrade and rollback script:
#   - Upgrade the Docker deployment (keeps pgdata / ./data / ./skills and auto-corrects directory
#     permissions when coming from a legacy version)
#   - Roll back to any historical deployment snapshot (locally pinned image IDs allow a 100% exact
#     rollback even offline or after :latest moved on; a failed health check rolls back automatically)
#   - Local Go rebuild (backs up ./artex-insbhrs -> ./artex-insbhrs.old automatically so a rollback is possible)
set -euo pipefail
cd "$(cd "$(dirname "$0")" && pwd)"
ARTEX_INSBHRS_ORIG_ARGS=("$@")
# If the caller passes a proxy through the upper-case HTTP_PROXY / HTTPS_PROXY / ALL_PROXY variables
# (e.g. an upgrade command copied from the console), mirror it into the lower-case variables so that
# tools such as curl / git, which prefer the lower-case names, all behave consistently.
[ -n "${HTTP_PROXY:-}" ] && export http_proxy="$HTTP_PROXY"
[ -n "${HTTPS_PROXY:-}" ] && export https_proxy="$HTTPS_PROXY"
[ -n "${ALL_PROXY:-}" ] && export all_proxy="$ALL_PROXY"

# shellcheck source=scripts/deploy-lib.sh
. ./scripts/deploy-lib.sh

is_managed_deploy_file(){
  case "$1" in
    update.sh|install.sh|reset-password.sh|start.sh|start.bat|build.sh|dev.sh|\
    docker-compose.yml|docker-compose.*.yml|Dockerfile|Dockerfile.*|.env.example|scripts/*)
      return 0
      ;;
    *)
      return 1
      ;;
  esac
}

# When `git pull --ff-only` is blocked only by local modifications/untracked files of legacy deployment
# scripts or config files and the branch has not diverged, back the conflicting files up to
# .artex-insbhrs-deploy/pull-backups/<ts>/ first, then overwrite them with the latest upstream files and
# complete the fast-forward merge.
# If the branch has diverged or non-deployment source files conflict, nothing is overwritten and a
# non-zero status is returned so the caller can ask the user to handle it manually.
recover_git_pull_conflicts(){
  local upstream head_rev up_rev p
  upstream="$(git rev-parse --abbrev-ref --symbolic-full-name '@{u}' 2>/dev/null || true)"
  [ -n "$upstream" ] && git rev-parse --verify "$upstream" >/dev/null 2>&1 || return 1

  head_rev="$(git rev-parse HEAD 2>/dev/null || true)"
  up_rev="$(git rev-parse "$upstream" 2>/dev/null || true)"
  [ -n "$head_rev" ] && [ -n "$up_rev" ] && [ "$head_rev" != "$up_rev" ] || return 1
  git merge-base --is-ancestor "$head_rev" "$up_rev" 2>/dev/null || return 1

  local managed_conflicts=()
  local other_conflicts=()
  local collides
  while IFS= read -r -d '' p; do
    [ -n "$p" ] || continue
    collides=0
    if git cat-file -e "HEAD:${p}" 2>/dev/null; then
      if ! git diff --quiet HEAD -- "$p" 2>/dev/null \
         || ! git diff --cached --quiet HEAD -- "$p" 2>/dev/null; then
        collides=1
      fi
    else
      if [ -e "$p" ] || [ -L "$p" ] || ! git diff --cached --quiet HEAD -- "$p" 2>/dev/null; then
        collides=1
      fi
    fi
    if [ "$collides" -eq 1 ]; then
      if is_managed_deploy_file "$p"; then
        managed_conflicts+=("$p")
      else
        other_conflicts+=("$p")
      fi
    fi
  done < <(git diff --no-renames --name-only -z "$head_rev" "$up_rev" 2>/dev/null)

  if [ "${#other_conflicts[@]}" -gt 0 ]; then
    warn_l "Refusing to auto-overwrite non-deployment local changes/conflicts: ${other_conflicts[*]}"
    return 1
  fi
  [ "${#managed_conflicts[@]}" -gt 0 ] || return 1

  local ts backup_dir suffix=0 backed_up=0 compose_backed_up=0 dst_dir
  ts="$(date +%Y%m%d-%H%M%S)"
  backup_dir="${DEPLOY_STATE_DIR}/pull-backups/${ts}"
  while [ -e "$backup_dir" ]; do
    suffix=$((suffix + 1))
    backup_dir="${DEPLOY_STATE_DIR}/pull-backups/${ts}-${suffix}"
  done

  info_l "Local deployment scripts/configs are blocking git pull; backing up and overwriting with upstream..."

  for p in "${managed_conflicts[@]}"; do
    if [ -e "$p" ] || [ -L "$p" ]; then
      dst_dir="${backup_dir}/$(dirname "$p")"
      ( umask 077; mkdir -p "$dst_dir" && cp -Rp "$p" "${backup_dir}/${p}" )
      backed_up=1
      case "$p" in
        docker-compose.yml|docker-compose.*.yml) compose_backed_up=1 ;;
      esac
    fi
  done

  for p in "${managed_conflicts[@]}"; do
    git reset -q HEAD -- "$p" 2>/dev/null || true
    if git cat-file -e "HEAD:${p}" 2>/dev/null; then
      git checkout -f HEAD -- "$p"
    else
      rm -rf -- "$p"
    fi
  done

  if ! git merge --ff-only "$upstream"; then
    if [ "$backed_up" -eq 1 ]; then
      for p in "${managed_conflicts[@]}"; do
        if [ -e "${backup_dir}/${p}" ] || [ -L "${backup_dir}/${p}" ]; then
          mkdir -p "$(dirname "$p")"
          rm -rf -- "$p"
          cp -Rp "${backup_dir}/${p}" "$p"
        fi
      done
    fi
    return 1
  fi

  if [ "$backed_up" -eq 1 ]; then
    ok_l "Backed up overwritten files to ${backup_dir} and updated: ${managed_conflicts[*]}"
  else
    ok_l "Overwrote old deployment scripts and updated: ${managed_conflicts[*]}"
  fi
  if [ "$compose_backed_up" -eq 1 ]; then
    warn_l "If you customized host ports or mounts in docker-compose.yml, review ${backup_dir}/docker-compose.yml"
  fi
  return 0
}

sync_repo(){
  [ "${ARTEX_INSBHRS_SKIP_GIT_PULL:-0}" = "1" ] && return 0
  [ -d .git ] && command -v git >/dev/null 2>&1 || { warn_l "Not a git working tree; skipping git pull"; return 0; }
  is_yes "$(ask_l 'Pull latest code (git pull --ff-only)? (y/n)' y)" || return 0
  local before after recovered=0
  before="$(git rev-parse HEAD 2>/dev/null || true)"
  if ! git pull --ff-only; then
    if recover_git_pull_conflicts; then
      recovered=1
    else
      warn_l "git pull could not fast-forward (local changes or diverged branch) -- continuing with current files"
      return 0
    fi
  fi
  after="$(git rev-parse HEAD 2>/dev/null || true)"
  # This script and scripts/deploy-lib.sh were already read into memory before the pull; if they
  # changed during the pull, re-run once with the new scripts so this upgrade really uses the new
  # logic (only one restart, to avoid a loop).
  if [ -n "$before" ] && [ "$before" != "$after" ] && [ "${ARTEX_INSBHRS_UPDATE_REEXEC:-0}" != "1" ] \
     && { [ "$recovered" -eq 1 ] || ! git diff --quiet "$before" "$after" -- update.sh scripts/deploy-lib.sh 2>/dev/null; }; then
    info_l "Upgrade scripts changed; re-running with the updated version..."
    local reexec_args=("${ARTEX_INSBHRS_ORIG_ARGS[@]+"${ARTEX_INSBHRS_ORIG_ARGS[@]}"}")
    # Entering through the interactive menu passes no action argument, so add the matching action
    # to avoid showing the menu again after the re-execution.
    if [ -n "${1:-}" ]; then
      case " ${reexec_args[*]+"${reexec_args[*]}"} " in
        *" --upgrade "*|*" --local "*) ;;
        *) reexec_args+=("$1") ;;
      esac
    fi
    ARTEX_INSBHRS_UPDATE_REEXEC=1 ARTEX_INSBHRS_SKIP_GIT_PULL=1 exec bash ./update.sh "${reexec_args[@]+"${reexec_args[@]}"}"
  fi
}

require_docker_env(){
  command -v docker >/dev/null 2>&1 && docker compose version >/dev/null 2>&1 \
    || die_l "docker / docker compose not found; run ./install.sh first"
  [ -f .env ] || die_l ".env not found; run ./install.sh for initial deployment"
}

# ── (1) Docker upgrade (automatic snapshot + automatic rollback on failure) ─────────────
update_docker(){
  local tag="${1:-}" skip_db="${2:-0}"
  require_docker_env
  preflight_docker

  if [ -z "$tag" ] && [ "${ARTEX_INSBHRS_NONINTERACTIVE:-0}" != "1" ]; then
    tag="$(ask_l 'Target image tag (Enter to keep .env / latest; e.g. v0.3.35)' '')"
  fi

  validate_sandbox_compose "$COMPOSE_FILE" "$tag"

  info_l "Creating pre-upgrade deployment snapshot (for auto-rollback or manual rollback)..."
  local snap_id
  snap_id="$(create_deploy_snapshot "upgrade" "$skip_db")"
  ok_l "Created rollback snapshot: ${snap_id}"

  prepare_env_for_docker "$tag" .env
  prepare_migrated_workspaces ./data

  deploy_with_rollback "$snap_id"
  ok_l "Upgrade complete -> http://localhost:8787"
  info_l "To roll back to the previous state: ./update.sh --rollback ${snap_id}"
  info_l "View logs: docker compose -f ${COMPOSE_FILE} logs -f artex-insbhrs"
}

# ── (4) Roll back to a historical deployment snapshot ────────────────────────────────────
interactive_rollback(){
  local snap_id="${1:-}" restore_db="${2:-0}"
  require_docker_env

  if [ -z "$snap_id" ]; then
    echo "$(msg 'Available rollback snapshots:')"
    list_deploy_snapshots
    local latest=""
    [ -f "${DEPLOY_STATE_DIR}/latest" ] && latest="$(cat "${DEPLOY_STATE_DIR}/latest")"
    [ -n "$latest" ] || die_l "No rollback snapshots available"
    snap_id="$(ask_l 'Snapshot ID to roll back to (Enter for latest)' "$latest")"
  fi

  local snap_dir="${DEPLOY_SNAP_DIR}/${snap_id}"
  [ -f "${snap_dir}/meta.env" ] || die_l "Snapshot not found: ${snap_id}"

  if [ "$restore_db" != "1" ] && [ "$(env_get HAS_PG_DUMP "${snap_dir}/meta.env")" = "1" ] && [ "${ARTEX_INSBHRS_NONINTERACTIVE:-0}" != "1" ]; then
    warn_l "The database schema is forward/backward compatible; restoring the DB dump is usually unnecessary."
    if is_yes "$(ask_l 'Also overwrite and restore the database from snapshot postgres.sql.gz? (y/n)' n)"; then
      restore_db=1
    fi
  fi

  rollback_to_snapshot "$snap_id" "$restore_db"
}

# ── (5) Local rebuild update ──────────────────────────────────────────────────────
update_local(){
  command -v go >/dev/null 2>&1 || die_l "Go (>=1.26) not found: https://go.dev/dl/"
  [ -f config.json ] || warn_l "config.json not found -- run ./install.sh for initial setup"
  ok "Go: $(go version)"

  if [ -x ./artex-insbhrs ]; then
    cp ./artex-insbhrs ./artex-insbhrs.old
    ok_l "Backed up current binary -> ./artex-insbhrs.old (to roll back: mv ./artex-insbhrs.old ./artex-insbhrs and restart)"
  fi

  if command -v npm >/dev/null 2>&1; then
    info_l "Rebuilding static frontend assets..."
    ( cd web && npm ci && npm run build:static )
    rm -rf server/webui/dist && cp -r web/out server/webui/dist
    info_l "Rebuilding embedded single binary..."
    CGO_ENABLED=0 go build -tags embedui -trimpath -o artex-insbhrs ./cmd/artex-insbhrs
  else
    warn_l "npm not found: building backend WITHOUT embedded frontend (run npm run dev separately)"
    CGO_ENABLED=0 go build -o artex-insbhrs ./cmd/artex-insbhrs
  fi
  ok_l "Build complete -> ./artex-insbhrs"
  warn_l "Please restart the running artex-insbhrs process to take effect (schema migrates automatically on startup)"
}

usage(){
  cat <<'USAGE'
Usage: ./update.sh [action] [options]

Actions (opens interactive menu if omitted):
  --upgrade                  Upgrade Docker deployment (creates rollback snapshot)
  --rollback [SNAPSHOT_ID]   Roll back to the latest or specified snapshot
  --list-snapshots           List all available rollback snapshots
  --local                    Rebuild and update locally with Go

Options:
  --tag <TAG>                Target image tag (e.g. v0.3.34 / latest)
  --restore-db               With --rollback, also restore the snapshot PostgreSQL dump
  --no-db-backup             Skip pg_dump when creating a snapshot
  --skip-pull                Skip pulling Docker images
  --skip-git-pull            Skip git pull
  -y, --yes                  Non-interactive mode
  -h, --help                 Show this help
USAGE
}

ACTION=""
OPT_TAG=""
OPT_SNAP=""
OPT_RESTORE_DB=0
OPT_SKIP_DB=0

while [ "$#" -gt 0 ]; do
  case "$1" in
    --upgrade)        ACTION="upgrade" ;;
    --rollback)
      ACTION="rollback"
      if [ "${2:-}" != "" ] && [ "${2#-}" = "${2}" ]; then
        shift
        OPT_SNAP="$1"
      fi
      ;;
    --list-snapshots) ACTION="list-snapshots" ;;
    --local)          ACTION="local" ;;
    --tag)            shift; [ "$#" -gt 0 ] || die_l "--tag requires a value"; OPT_TAG="$1" ;;
    --restore-db)     OPT_RESTORE_DB=1 ;;
    --no-db-backup)   OPT_SKIP_DB=1 ;;
    --skip-pull)      export ARTEX_INSBHRS_SKIP_PULL=1 ;;
    --skip-git-pull)  export ARTEX_INSBHRS_SKIP_GIT_PULL=1 ;;
    -y|--yes)         export ARTEX_INSBHRS_NONINTERACTIVE=1 ;;
    -h|--help)        usage; exit 0 ;;
    *)                die_l "Unknown option: $1 (use --help for usage)" ;;
  esac
  shift
done

case "$ACTION" in
  upgrade)
    sync_repo --upgrade
    update_docker "$OPT_TAG" "$OPT_SKIP_DB"
    exit 0
    ;;
  rollback)
    interactive_rollback "$OPT_SNAP" "$OPT_RESTORE_DB"
    exit 0
    ;;
  list-snapshots)
    list_deploy_snapshots
    exit 0
    ;;
  local)
    sync_repo --local
    update_local
    exit 0
    ;;
esac

echo "=========================================="
echo "$(msg '  ARTEX-InsBhrs Upgrade & Rollback')"
echo "$(msg '  1) Docker upgrade (auto-creates rollback snapshot)')"
echo "$(msg '  2) Roll back to a previous snapshot')"
echo "$(msg '  3) Local update (rebuild with Go)')"
echo "=========================================="
case "$(ask_l 'Select' 1)" in
  1) sync_repo --upgrade; update_docker "$OPT_TAG" "$OPT_SKIP_DB" ;;
  2) interactive_rollback "$OPT_SNAP" "$OPT_RESTORE_DB" ;;
  3) sync_repo --local; update_local ;;
  *) die_l "Invalid selection" ;;
esac
