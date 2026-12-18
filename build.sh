#!/usr/bin/env bash
# ARTEX-InsBhrs cross-platform release builder.
#
# The default mode builds one target and embeds the already-exported frontend.
# `./build.sh --release` builds and packages all supported desktop/server targets.
#
# Environment variables:
#   ARTEX_INSBHRS_TARGET_OS=linux             One target OS in single-target mode.
#   ARTEX_INSBHRS_TARGET_ARCH=amd64           One target arch in single-target mode.
#   ARTEX_INSBHRS_TARGETS=linux/amd64,...     Comma-separated targets for multi-target mode.
#   ARTEX_INSBHRS_BUILD_VERSION=v0.3.3        Version embedded in the binary and archive name.
#   ARTEX_INSBHRS_OUTPUT=/path/to/artex-insbhrs       Explicit binary path in single-target mode.
#   ARTEX_INSBHRS_OUTPUT_DIR=dist             Directory for default binary paths.
#   ARTEX_INSBHRS_PACKAGE=1                   Create a zip archive for each target.
#   ARTEX_INSBHRS_PACKAGE_DIR=dist            Directory for release archives.
#   ARTEX_INSBHRS_COMPRESS=off                UPX mode: off, auto, or required.
#   ARTEX_INSBHRS_UPX_ARGS="--best --lzma"    Arguments passed to UPX.
#   ARTEX_INSBHRS_SKIP_FRONTEND=1             Reuse server/webui/dist (for CI artifact builds).
#   ARTEX_INSBHRS_SKIP_NPM_CI=1               Skip npm ci while rebuilding the frontend.
#   ARTEX_INSBHRS_GOSUMDB=sum.golang.org      Go checksum database.
set -euo pipefail

cd "$(cd "$(dirname "$0")" && pwd)"

# shellcheck source=scripts/deploy-lib.sh
. ./scripts/deploy-lib.sh

usage() {
  cat <<'EOF'
Usage:
  ./build.sh                         Build for current OS/ARCH
  ./build.sh --target linux/amd64    Build for a specific target
  ./build.sh --release               Build and package all supported targets

Options:
  --release              Build amd64/arm64 targets for Linux, macOS, Windows and create zips
  --target OS/ARCH       Set a single target, e.g. windows/amd64
  --upx                  Require UPX binary compression (may affect some Linux environments)
  --no-compress          Skip UPX; use Go linker stripping and zip compression only
  --help                 Show this help

Override target list via ARTEX_INSBHRS_TARGETS, e.g.:
  ARTEX_INSBHRS_TARGETS=linux/amd64,windows/amd64 ./build.sh --release
EOF
}

RELEASE_TARGETS_DEFAULT="linux/amd64,linux/arm64,darwin/amd64,darwin/arm64,windows/amd64"
ARTEX_INSBHRS_RELEASE="${ARTEX_INSBHRS_RELEASE:-0}"
ARTEX_INSBHRS_COMPRESS="${ARTEX_INSBHRS_COMPRESS:-off}"
ARTEX_INSBHRS_PACKAGE="${ARTEX_INSBHRS_PACKAGE:-0}"

while [ "$#" -gt 0 ]; do
  case "$1" in
    --release)
      ARTEX_INSBHRS_RELEASE=1
      ARTEX_INSBHRS_PACKAGE=1
      shift
      ;;
    --target)
      [ "$#" -ge 2 ] || die_l "--target requires an OS/ARCH value"
      target_arg="$2"
      case "$target_arg" in
        */*)
          ARTEX_INSBHRS_TARGET_OS="${target_arg%%/*}"
          ARTEX_INSBHRS_TARGET_ARCH="${target_arg##*/}"
          ARTEX_INSBHRS_TARGETS="$target_arg"
          ;;
        *) die_l "Target must be OS/ARCH, e.g. linux/amd64" ;;
      esac
      shift 2
      ;;
    --no-compress)
      ARTEX_INSBHRS_COMPRESS=0
      shift
      ;;
    --upx)
      ARTEX_INSBHRS_COMPRESS=required
      shift
      ;;
    --help|-h)
      usage
      exit 0
      ;;
    *) die_l "Unknown option: $1 (use --help for usage)" ;;
  esac
done

command -v go >/dev/null 2>&1 || die_l "Go not found (Go 1.26 or newer is required)"
ARTEX_INSBHRS_GOSUMDB="${ARTEX_INSBHRS_GOSUMDB:-sum.golang.org}"
if [ -z "${ARTEX_INSBHRS_BUILD_VERSION:-}" ]; then
  if command -v git >/dev/null 2>&1 && git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
    ARTEX_INSBHRS_BUILD_VERSION="$(git describe --tags --always --dirty)"
  else
    ARTEX_INSBHRS_BUILD_VERSION="dev"
  fi
fi
# Release tags are commonly passed as v0.3.3; keep the binary version consistent.
ARTEX_INSBHRS_BUILD_VERSION="${ARTEX_INSBHRS_BUILD_VERSION#v}"
ARTEX_INSBHRS_OUTPUT_DIR="${ARTEX_INSBHRS_OUTPUT_DIR:-dist}"
ARTEX_INSBHRS_PACKAGE_DIR="${ARTEX_INSBHRS_PACKAGE_DIR:-$ARTEX_INSBHRS_OUTPUT_DIR}"
ARTEX_INSBHRS_UPX_ARGS="${ARTEX_INSBHRS_UPX_ARGS:---best --lzma}"

if [ "${ARTEX_INSBHRS_RELEASE}" = "1" ]; then
  ARTEX_INSBHRS_TARGETS="${ARTEX_INSBHRS_TARGETS:-$RELEASE_TARGETS_DEFAULT}"
else
  ARTEX_INSBHRS_TARGET_OS="${ARTEX_INSBHRS_TARGET_OS:-$(GOSUMDB="$ARTEX_INSBHRS_GOSUMDB" go env GOOS)}"
  ARTEX_INSBHRS_TARGET_ARCH="${ARTEX_INSBHRS_TARGET_ARCH:-$(GOSUMDB="$ARTEX_INSBHRS_GOSUMDB" go env GOARCH)}"
  ARTEX_INSBHRS_TARGETS="${ARTEX_INSBHRS_TARGETS:-${ARTEX_INSBHRS_TARGET_OS}/${ARTEX_INSBHRS_TARGET_ARCH}}"
fi

if [ "${ARTEX_INSBHRS_SKIP_FRONTEND:-0}" = "1" ]; then
  [ -d server/webui/dist ] || die_l "ARTEX_INSBHRS_SKIP_FRONTEND=1 but server/webui/dist does not exist"
else
  command -v npm >/dev/null 2>&1 || die_l "npm not found (Node.js/npm is required for static frontend build)"
  command -v rsync >/dev/null 2>&1 || die_l "rsync not found"
  info_l "Building static frontend assets"
  if [ "${ARTEX_INSBHRS_SKIP_NPM_CI:-0}" != "1" ]; then
    (cd web && npm ci)
  fi
  (cd web && npm run build:static)
  info_l "Syncing frontend assets to server/webui/dist"
  mkdir -p server/webui/dist
  rsync -a --delete web/out/ server/webui/dist/
fi

compress_binary() {
  binary="$1"
  goos="$2"
  case "$ARTEX_INSBHRS_COMPRESS" in
    0|off|false|none)
      info_l "Skipping UPX: $binary"
      return 0
      ;;
    auto|required|true|1) ;;
    *) die_l "ARTEX_INSBHRS_COMPRESS must be off, auto, or required" ;;
  esac

  if ! command -v upx >/dev/null 2>&1; then
    if [ "$ARTEX_INSBHRS_COMPRESS" = "required" ]; then
      die_l "ARTEX_INSBHRS_COMPRESS=required but upx was not found"
    fi
    warn_l "upx not found; keeping linker-stripped binary: $binary"
    return 0
  fi

  before=$(wc -c < "$binary" | tr -d ' ')
  upx_args="$ARTEX_INSBHRS_UPX_ARGS"
  [ "$goos" = "darwin" ] && upx_args="$upx_args --force-macos"
  # shellcheck disable=SC2086
  if ! upx $upx_args -- "$binary"; then
    if [ "$ARTEX_INSBHRS_COMPRESS" = "required" ]; then
      die_l "UPX compression failed: $binary"
    fi
    warn_l "UPX does not support this target; keeping uncompressed binary: $binary"
    return 0
  fi
  after=$(wc -c < "$binary" | tr -d ' ')
  ok_l "UPX compression complete: $binary (${before} -> ${after} bytes)"
}

package_binary() {
  binary="$1"
  goos="$2"
  goarch="$3"
  package_name="artex-insbhrs-${ARTEX_INSBHRS_BUILD_VERSION}-${goos}-${goarch}"
  package_root="${ARTEX_INSBHRS_PACKAGE_DIR}/${package_name}"
  archive="${ARTEX_INSBHRS_PACKAGE_DIR}/${package_name}.zip"

  command -v zip >/dev/null 2>&1 || die_l "zip is required for packaging"
  rm -rf "$package_root" "$archive"
  mkdir -p "$package_root"
  cp "$binary" "$package_root/"
  # The supervisor startup script is the official entry point: the in-app one-click update relies on
  # it to restart the process after it exits; running the artex-insbhrs binary directly means the updated
  # binary is never started again. Only the variant matching the target OS is shipped.
  if [ "$goos" = "windows" ]; then
    cp start.bat "$package_root/"
  else
    cp start.sh "$package_root/"
    chmod +x "$package_root/start.sh"
  fi
  # rsync keeps the local build artifacts (__pycache__, *.pyc) out of the archive.
  rsync -a --exclude '__pycache__' --exclude '*.pyc' --exclude '.DS_Store' skills/ "$package_root/skills/"
  cp config.example.json "$package_root/"
  if [ -f README.md ]; then cp README.md "$package_root/"; fi
  if [ -f README_EL.md ]; then cp README_EL.md "$package_root/"; fi
  (cd "$ARTEX_INSBHRS_PACKAGE_DIR" && zip -q -r -9 "$(basename "$archive")" "$(basename "$package_root")")
  rm -rf "$package_root"
  ok_l "Release archive: $archive"
}

build_target() {
  target="$1"
  case "$target" in
    */*) ;;
    *) die_l "Invalid target: $target (must be OS/ARCH)" ;;
  esac
  goos="${target%%/*}"
  goarch="${target##*/}"
  case "$goos" in
    linux|darwin|windows) ;;
    *) die_l "Unsupported OS: $goos (supported: linux, darwin, windows)" ;;
  esac

  binary_name="artex-insbhrs"
  [ "$goos" = "windows" ] && binary_name="artex-insbhrs.exe"
  if [ -n "${ARTEX_INSBHRS_OUTPUT:-}" ] && [ "$ARTEX_INSBHRS_RELEASE" != "1" ]; then
    output="$ARTEX_INSBHRS_OUTPUT"
  else
    output="${ARTEX_INSBHRS_OUTPUT_DIR}/artex-insbhrs-${goos}-${goarch}/${binary_name}"
  fi
  mkdir -p "$(dirname "$output")"

  info_l "Building ${goos}/${goarch}, version ${ARTEX_INSBHRS_BUILD_VERSION}"
  GOSUMDB="$ARTEX_INSBHRS_GOSUMDB" \
  CGO_ENABLED=0 \
  GOOS="$goos" \
  GOARCH="$goarch" \
  go build \
    -tags embedui \
    -trimpath \
    -ldflags "-s -w -buildid= -X main.version=${ARTEX_INSBHRS_BUILD_VERSION}" \
    -o "$output" \
    ./cmd/artex-insbhrs

  compress_binary "$output" "$goos"
  if command -v file >/dev/null 2>&1; then file "$output"; fi
  if [ "$ARTEX_INSBHRS_PACKAGE" = "1" ]; then package_binary "$output" "$goos" "$goarch"; fi
  ok_l "Build complete: $output"
}

write_checksums() {
  [ "$ARTEX_INSBHRS_PACKAGE" = "1" ] || return 0
  checksum_file="$ARTEX_INSBHRS_PACKAGE_DIR/SHA256SUMS"
  if command -v sha256sum >/dev/null 2>&1; then
    (cd "$ARTEX_INSBHRS_PACKAGE_DIR" && for archive in *.zip; do sha256sum "$archive"; done > "$(basename "$checksum_file")")
  elif command -v shasum >/dev/null 2>&1; then
    (cd "$ARTEX_INSBHRS_PACKAGE_DIR" && for archive in *.zip; do shasum -a 256 "$archive"; done > "$(basename "$checksum_file")")
  else
    warn_l "Neither sha256sum nor shasum found; skipping SHA256SUMS"
    return 0
  fi
  ok_l "Checksums written: $checksum_file"
}

mkdir -p "$ARTEX_INSBHRS_OUTPUT_DIR"
if [ "$ARTEX_INSBHRS_PACKAGE" = "1" ]; then mkdir -p "$ARTEX_INSBHRS_PACKAGE_DIR"; fi

old_ifs="$IFS"
IFS=','
read -r -a targets <<< "$ARTEX_INSBHRS_TARGETS"
IFS="$old_ifs"
[ "${#targets[@]}" -gt 0 ] || die_l "ARTEX_INSBHRS_TARGETS cannot be empty"
for target in "${targets[@]}"; do
  target="${target//[[:space:]]/}"
  [ -n "$target" ] || continue
  build_target "$target"
done

if [ "$ARTEX_INSBHRS_PACKAGE" = "1" ]; then
  write_checksums
  info_l "Release archives generated in: $ARTEX_INSBHRS_PACKAGE_DIR"
fi
