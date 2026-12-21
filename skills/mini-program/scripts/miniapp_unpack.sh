#!/usr/bin/env bash
# miniapp_unpack.sh — orchestrated unpacking of WeChat mini-program packages (safe baseline + quality ladder + quality gate).
#
# Usage:
#   bash miniapp_unpack.sh --in <wxapkg|dir|zip> [--out <root>] [--appid wx...] [--quality auto|wedecode|unveilr|fast]
#
# Artifacts (default <out>/<appid>/):
#   raw/            original files from the safe extraction (in-house parser, path traversal prevented)
#   decrypted/      the package after V1MMWX decryption
#   src_wedecode/   wedecode quality unpacking (if installed)
#   src_unveilr/    unveilr quality unpacking (if installed + UNVEILR_DIR)
#   src_killwxapkg/ KillWxapkg fallback (sandbox / dedicated directory)
#   source ->       the artifact with the highest quality score (symlink)
#   manifest.json   package hash / tools / quality score / warnings
#
# Design: the exit codes of the external tools are not trusted; every artifact goes through quality_gate.py.
set -u

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PY="${PYTHON:-python3}"
IN=""
OUT=""
APPID=""
QUALITY="auto"

while [ $# -gt 0 ]; do
  case "$1" in
    --in) IN="${2:-}"; shift 2 ;;
    --out) OUT="${2:-}"; shift 2 ;;
    --appid) APPID="${2:-}"; shift 2 ;;
    --quality) QUALITY="${2:-}"; shift 2 ;;
    -h|--help) sed -n '2,20p' "$0"; exit 0 ;;
    *) echo "unknown argument: $1" >&2; exit 2 ;;
  esac
done

[ -n "$IN" ] || { echo "missing --in" >&2; exit 2; }
[ -e "$IN" ] || { echo "input does not exist: $IN" >&2; exit 2; }
command -v "$PY" >/dev/null 2>&1 || { echo "python3 is missing" >&2; exit 2; }

OUT="${OUT:-$PWD/miniapp}"
mkdir -p "$OUT"
OUT="$(cd "$OUT" && pwd)"
WORK_ROOT="$OUT/_work"
mkdir -p "$WORK_ROOT"

log() { printf '[miniapp] %s\n' "$*"; }
warn() { printf '[miniapp][warn] %s\n' "$*" >&2; }
run_with_timeout() {
  # macOS has no timeout by default; use gtimeout from coreutils when present, otherwise run it directly.
  local secs="$1"; shift
  if command -v timeout >/dev/null 2>&1; then timeout "$secs" "$@"
  elif command -v gtimeout >/dev/null 2>&1; then gtimeout "$secs" "$@"
  else "$@"; fi
}
gate_score() {
  # Prints the quality score; prints 0 on failure
  "$PY" "$SCRIPT_DIR/quality_gate.py" --dir "$1" 2>/dev/null \
    | "$PY" -c 'import sys,json;d=json.load(sys.stdin);print(d.get("score",0))' 2>/dev/null \
    || echo 0
}
gate_json() {
  "$PY" "$SCRIPT_DIR/quality_gate.py" --dir "$1" 2>/dev/null || true
}

# ── 1. Input normalization (safe zip extraction) ─────────────────────────────
SRC="$IN"
if [ -f "$IN" ]; then
  case "$IN" in
    *.zip|*.ZIP)
      ZIPDIR="$WORK_ROOT/unzipped"
      rm -rf "$ZIPDIR"; mkdir -p "$ZIPDIR"
      "$PY" - "$IN" "$ZIPDIR" <<'PY'
import os, sys, zipfile
src, dst = sys.argv[1], sys.argv[2]
count = 0
total = 0
with zipfile.ZipFile(src) as z:
    for info in z.infolist():
        name = info.filename.replace("\\", "/")
        if name.startswith("/") or ".." in name.split("/"):
            raise SystemExit("unsafe zip entry: " + name)
        if info.is_dir():
            continue
        count += 1
        total += info.file_size
        if count > 20000 or total > 512 * 1024 * 1024:
            raise SystemExit("zip too many/large entries")
        out = os.path.join(dst, name)
        os.makedirs(os.path.dirname(out), exist_ok=True)
        with z.open(info) as r, open(out, "wb") as w:
            w.write(r.read())
print("unzipped %d files" % count)
PY
      [ $? -eq 0 ] || { echo "zip extraction failed / contains unsafe entries" >&2; exit 3; }
      SRC="$ZIPDIR"
      ;;
    *)
      SRC="$(cd "$(dirname "$IN")" && pwd)"
      ;;
  esac
fi

# ── 2. Collect the packages ─────────────────────────────────────────────────
# No mapfile (macOS bash 3.2 has none), use while + an indexed array.
PKGS=()
while IFS= read -r p; do
  [ -n "$p" ] && PKGS+=("$p")
done < <(find "$SRC" -type f -name '*.wxapkg' -not -path "$OUT/*" | sort)
if [ "${#PKGS[@]}" -eq 0 ]; then
  echo "no .wxapkg found (input: $SRC)" >&2
  exit 3
fi
log "found ${#PKGS[@]} wxapkg files"

# Version directory: the directory with the most packages (the main package and the subpackages of one version usually sit together).
# No associative arrays (bash 3.2 does not support them), count with a temporary file; the paths may contain spaces.
DIRS_TMP="$(mktemp)"
for p in "${PKGS[@]}"; do dirname "$p"; done | sort | uniq -c | sort -rn > "$DIRS_TMP"
VERSION_DIR="$(sed -n '1s/^ *[0-9][0-9]* *//p' "$DIRS_TMP")"
rm -f "$DIRS_TMP"
[ -n "$VERSION_DIR" ] || VERSION_DIR="$(dirname "${PKGS[0]}")"

# ── 3. AppID ─────────────────────────────────────────────────
if [ -z "$APPID" ]; then
  for cand in "$VERSION_DIR" "${PKGS[0]}"; do
    if [[ "$cand" =~ (wx[0-9a-f]{16}) ]]; then APPID="${BASH_REMATCH[1]}"; break; fi
  done
fi
[ -n "$APPID" ] || APPID="unknown"
if [ "$APPID" != "unknown" ] && ! [[ "$APPID" =~ ^wx[0-9a-f]{16}$ ]]; then
  echo "invalid AppID format (expected wx + 16 lowercase hex digits): $APPID" >&2
  exit 2
fi
log "AppID=$APPID version dir=$VERSION_DIR"

WORK="$OUT/$APPID"
rm -rf "$WORK"
mkdir -p "$WORK"/{raw,decrypted,src_wedecode,src_unveilr,src_killwxapkg}

# ── 4. Safe baseline: info/decrypt/extract per package ─────────────────
UNSAFE=0
HAS_ENC=0
: > "$WORK/packages.tsv"
for pkg in "${PKGS[@]}"; do
  base="$(basename "$pkg")"
  info="$("$PY" "$SCRIPT_DIR/wxapkg_safe.py" info --in "$pkg" 2>/dev/null || true)"
  if ! printf '%s' "$info" | "$PY" -c 'import sys,json;d=json.load(sys.stdin);raise SystemExit(0 if d.get("ok") else 1)' 2>/dev/null; then
    UNSAFE=1
    warn "package validation failed, skipping the external unpacker: $base :: $info"
    printf '%s\t%s\n' "$base" "UNSAFE" >> "$WORK/packages.tsv"
    continue
  fi
  sha="$(printf '%s' "$info" | "$PY" -c 'import sys,json;print(json.load(sys.stdin).get("sha256",""))' 2>/dev/null)"
  kind="$(printf '%s' "$info" | "$PY" -c 'import sys,json;print(json.load(sys.stdin).get("kind",""))' 2>/dev/null)"
  [ "$kind" = "v1mmwx" ] && HAS_ENC=1
  printf '%s\t%s\t%s\n' "$base" "$kind" "$sha" >> "$WORK/packages.tsv"

  plain="$WORK/decrypted/$base"
  if [ "$kind" = "v1mmwx" ] && [ "$APPID" = "unknown" ]; then
    warn "V1MMWX package but the AppID is unknown, cannot decrypt: $base"
    continue
  fi
  dec="$("$PY" "$SCRIPT_DIR/wxapkg_safe.py" decrypt --in "$pkg" --appid "$APPID" --out "$plain" 2>/dev/null || true)"
  if ! printf '%s' "$dec" | "$PY" -c 'import sys,json;d=json.load(sys.stdin);raise SystemExit(0 if d.get("ok") else 1)' 2>/dev/null; then
    warn "decryption failed: $base :: $dec"
    continue
  fi
  ext="$("$PY" "$SCRIPT_DIR/wxapkg_safe.py" extract --in "$plain" --out "$WORK/raw" 2>/dev/null || true)"
  printf '%s' "$ext" | "$PY" -c 'import sys,json;d=json.load(sys.stdin);raise SystemExit(0 if d.get("ok") else 1)' 2>/dev/null \
    || warn "safe extraction failed: $base :: $ext"
done

# ── 5. Quality unpacking ladder ─────────────────────────────────────────
run_quality_tool() {
  local name="$1" outdir="$2"; shift 2
  [ "$QUALITY" = "auto" ] || [ "$QUALITY" = "$name" ] || return 1
  rm -rf "$outdir"
  mkdir -p "$(dirname "$outdir")"
  if run_with_timeout 900 "$@" >"$WORK/${name}.log" 2>&1; then
    local score; score="$(gate_score "$outdir")"
    log "$name: score=$score log=$WORK/${name}.log"
    return 0
  else
    warn "$name failed (exit != 0), you still have to look at the artifacts; log=$WORK/${name}.log"
    local score; score="$(gate_score "$outdir")"
    [ "$score" != "0" ] && return 0
    return 1
  fi
}

# A plaintext package does not need a real AppID; the -id of KillWxapkg is only a decryption parameter, a placeholder value is enough.
# As soon as one encrypted package exists and the AppID is unknown, a placeholder value cannot be used (it would decrypt the encrypted packages into garbage).
KILLWX_ID="$APPID"
if [ "$APPID" = "unknown" ] && [ "$HAS_ENC" -eq 0 ]; then
  KILLWX_ID="wx0000000000000000"
  log "plaintext package and unknown AppID: KillWxapkg uses a placeholder -id (it does not affect the plaintext unpacking)"
fi

if [ "$UNSAFE" -eq 0 ]; then
  if command -v wedecode >/dev/null 2>&1 && [ "$QUALITY" != "fast" ]; then
    run_quality_tool wedecode "$WORK/src_wedecode" wedecode "$VERSION_DIR" --out "$WORK/src_wedecode" --clear || true
  else
    log "wedecode is not installed (optional, the quality is better after installing it)"
  fi
  if [ -n "${UNVEILR_DIR:-}" ] && command -v node >/dev/null 2>&1 && [ "$QUALITY" != "fast" ]; then
    run_quality_tool unveilr "$WORK/src_unveilr" node "$UNVEILR_DIR/dist/index.js" wx "$VERSION_DIR" -o "$WORK/src_unveilr" --no-clear-save --no-clear-parsed || true
  fi
  if command -v killwxapkg >/dev/null 2>&1 && [ "$KILLWX_ID" != "unknown" ] && [ "$QUALITY" != "wedecode" ] && [ "$QUALITY" != "unveilr" ]; then
    # Key point: -id is mandatory; the version directory must be passed (it does not recurse); the pre-validation was already done by wxapkg_safe.
    # KillWxapkg writes config/rule.yaml into the CWD, switch to $WORK to avoid polluting the task / repository directory.
    ( cd "$WORK" && run_quality_tool killwxapkg "$WORK/src_killwxapkg" killwxapkg -id "$KILLWX_ID" -in "$VERSION_DIR" -out "$WORK/src_killwxapkg" -restore -pretty -noClean ) || true
  fi
else
  warn "unsafe packages present, skipping all the external unpackers (only the safe extraction is used)"
fi

# ── 6. Select the best artifact ───────────────────────────────────────────
BEST=""; BEST_SCORE=-1; BEST_GATE="{}"
for cand in "$WORK/src_wedecode" "$WORK/src_unveilr" "$WORK/src_killwxapkg" "$WORK/raw"; do
  [ -d "$cand" ] || continue
  score="$(gate_score "$cand")"
  score="${score:-0}"
  if "$PY" -c "import sys;raise SystemExit(0 if float('$score')>float('$BEST_SCORE') else 1)" 2>/dev/null; then
    BEST="$cand"; BEST_SCORE="$score"; BEST_GATE="$(gate_json "$cand")"
  fi
done
[ -n "$BEST" ] || { echo "no usable artifact" >&2; exit 4; }
if [ "$BEST_SCORE" = "0" ] && [ -z "$(ls -A "$WORK/raw" 2>/dev/null)" ]; then
  echo "unpacking failed: the AppID is unknown or the package format is unsupported (raw is empty, quality score 0)" >&2
  exit 4
fi
ln -sfn "$BEST" "$WORK/source"
log "best artifact: $BEST (score=$BEST_SCORE)"

# ── 7. Write the manifest ──────────────────────────────────────────
APPID="$APPID" BEST="$BEST" SCORE="$BEST_SCORE" GATE="$BEST_GATE" WORK="$WORK" \
  "$PY" - <<'PY'
import datetime, json, os
work = os.environ["WORK"]
gate = {}
try:
    gate = json.loads(os.environ.get("GATE") or "{}")
except Exception:
    pass
packages = []
try:
    with open(os.path.join(work, "packages.tsv"), encoding="utf-8") as f:
        for line in f:
            parts = line.rstrip("\n").split("\t")
            if len(parts) >= 3:
                packages.append({"name": parts[0], "kind": parts[1], "sha256": parts[2]})
except FileNotFoundError:
    pass
tools = {}
for name in ("wedecode", "unveilr", "killwxapkg"):
    p = os.path.join(work, name + ".log")
    if os.path.exists(p):
        tools[name] = {"log": p, "ok": True}
manifest = {
    "appid": os.environ.get("APPID", "unknown"),
    "best_source": os.environ.get("BEST", ""),
    "quality": gate,
    "packages": packages,
    "tools": tools,
    "generated_at": datetime.datetime.now(datetime.timezone.utc).isoformat(),
}
with open(os.path.join(work, "manifest.json"), "w", encoding="utf-8") as f:
    json.dump(manifest, f, ensure_ascii=False, indent=2)
print(json.dumps({"appid": manifest["appid"], "best_source": manifest["best_source"],
                  "score": gate.get("score"), "status": gate.get("status"),
                  "packages": len(packages)}, ensure_ascii=False))
PY

# Console summary (for the agent to quote directly)
ROUTES="$("$PY" - "$WORK/source" <<'PY'
import json, os, sys
root = sys.argv[1]
for dp, _, fs in os.walk(root):
    for fn in fs:
        if fn in ("app.json", "app-config.json"):
            try:
                cfg = json.load(open(os.path.join(dp, fn), encoding="utf-8", errors="replace"))
                n = len(cfg.get("pages") or [])
                for s in (cfg.get("subPackages") or cfg.get("subpackages") or []):
                    if isinstance(s, dict):
                        n += len(s.get("pages") or [])
                print(n); raise SystemExit
            except Exception:
                pass
print(0)
PY
)"
echo "APPID=$APPID WORK=$WORK SOURCE=$WORK/source SCORE=$BEST_SCORE ROUTES=$ROUTES"
