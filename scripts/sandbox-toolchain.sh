#!/usr/bin/env bash
# Installs the toolchain that the ARTEX-InsBhrs skills call by name.
#
# It runs inside the sandbox image build (as root) and puts every binary in
# /usr/local/bin, so the agent finds them on the PATH of the non-root sandbox
# user. The versions are pinned, and the resolved versions are written to
# /opt/artex-tools/VERSIONS.txt.
#
# A download that fails is recorded in /opt/artex-tools/MISSING.txt and does
# not fail the build, so a flaky mirror never breaks the image. Set
# SANDBOX_TOOLCHAIN_STRICT=1 to turn a missing tool into a build failure.
#
# Usage: sandbox-toolchain.sh
set -uo pipefail

PREFIX=/usr/local/bin
WORK=/tmp/artex-toolchain
TOOLS_DIR=/opt/artex-tools
MANIFEST="$TOOLS_DIR/VERSIONS.txt"
MISSING="$TOOLS_DIR/MISSING.txt"

STRICT=${SANDBOX_TOOLCHAIN_STRICT:-0}

# The Go toolchain is only needed to build the tools that publish no release
# binary. It is removed again at the end, the Go binaries are static.
GO_VERSION=1.24.6
GO_ROOT=/usr/local/go

NUCLEI_TEMPLATES_VERSION=v9.9.4
NUCLEI_TEMPLATES_DIR=/opt/nuclei-templates

mkdir -p "$WORK" "$TOOLS_DIR" "$NUCLEI_TEMPLATES_DIR"
: >"$MANIFEST"
: >"$MISSING"

log() { printf '[toolchain] %s\n' "$*"; }
missing() {
  printf '[toolchain] WARNING: %s could not be installed\n' "$*" >&2
  printf '%s\n' "$*" >>"$MISSING"
  if [ "$STRICT" = "1" ]; then
    printf '[toolchain] ERROR: strict mode, the build fails\n' >&2
    exit 1
  fi
}

# --- the release binaries ------------------------------------------------
# repo|tag|asset|binary
RELEASE_TOOLS="
projectdiscovery/nuclei|v3.11.1|nuclei_3.11.1_linux_amd64.zip|nuclei
projectdiscovery/httpx|v1.13.1|httpx_1.13.1_linux_amd64.zip|httpx
projectdiscovery/katana|v1.9.0|katana_1.9.0_linux_amd64.zip|katana
projectdiscovery/subfinder|v2.17.0|subfinder_2.17.0_linux_amd64.zip|subfinder
projectdiscovery/naabu|v2.8.0|naabu_2.8.0_linux_amd64.zip|naabu
projectdiscovery/dnsx|v1.3.1|dnsx_1.3.1_linux_amd64.zip|dnsx
projectdiscovery/notify|v1.0.7|notify_1.0.7_linux_amd64.zip|notify
projectdiscovery/interactsh|v1.4.1|interactsh-client_1.4.1_linux_amd64.zip|interactsh-client
ffuf/ffuf|v2.3.0|ffuf_2.3.0_linux_amd64.tar.gz|ffuf
lc/gau|v2.2.4|gau_2.2.4_linux_amd64.tar.gz|gau
tomnomnom/waybackurls|v0.1.0|waybackurls-linux-amd64-0.1.0.tgz|waybackurls
tomnomnom/unfurl|v0.4.3|unfurl-linux-amd64-0.4.3.tgz|unfurl
epi052/feroxbuster|v2.14.0|x86-linux-feroxbuster.zip|feroxbuster
OJ/gobuster|v3.8.2|gobuster_Linux_x86_64.tar.gz|gobuster
gitleaks/gitleaks|v8.30.1|gitleaks_8.30.1_linux_x64.tar.gz|gitleaks
trufflesecurity/trufflehog|v3.100.2|trufflehog_3.100.2_linux_amd64.tar.gz|trufflehog
aquasecurity/trivy|v0.77.0|trivy_0.77.0_Linux-64bit.tar.gz|trivy
anchore/grype|v0.124.0|grype_0.124.0_linux_amd64.tar.gz|grype
anchore/syft|v1.58.0|syft_1.58.0_linux_amd64.tar.gz|syft
jaeles-project/jaeles|beta-v0.17.1|jaeles-beta-v0.17.1-linux.zip|jaeles
bettercap/bettercap|v2.41.7|bettercap_linux_amd64.zip|bettercap
vi/websocat|v1.14.2|websocat.x86_64-unknown-linux-musl|websocat
"

install_release() {
  local repo=$1 tag=$2 asset=$3 binary=$4
  local url="https://github.com/${repo}/releases/download/${tag}/${asset}"
  local archive="$WORK/$asset"
  log "fetch $binary $tag"
  if ! curl -fsSL --retry 3 --retry-delay 3 --max-time 300 "$url" -o "$archive"; then
    missing "$binary ($tag)"
    return
  fi
  if [ ! -s "$archive" ]; then
    missing "$binary ($tag, empty download)"
    return
  fi

  rm -rf "$WORK/x"
  mkdir -p "$WORK/x"
  case "$archive" in
  *.zip) unzip -qq -o "$archive" -d "$WORK/x" || { missing "$binary ($tag, broken archive)"; return; } ;;
  *.tgz | *.tar.gz) tar xzf "$archive" -C "$WORK/x" || { missing "$binary ($tag, broken archive)"; return; } ;;
  *) cp "$archive" "$WORK/x/$binary" ;;
  esac

  local found
  found=$(find "$WORK/x" -type f -name "$binary" | head -1)
  if [ -z "$found" ]; then
    missing "$binary ($tag, not in the archive)"
    return
  fi
  install -m 0755 "$found" "$PREFIX/$binary" || { missing "$binary ($tag)"; return; }
  printf '%-20s %s\n' "$binary" "$tag" >>"$MANIFEST"
  rm -rf "$WORK/x" "$archive"
}

# --- the tools that are built from the source ---------------------------
# massdns is a C program; it is built with the compiler of the image.
build_massdns() {
  local version=v1.1.0
  log "build massdns $version"
  if ! curl -fsSL --retry 3 --max-time 300 \
    "https://codeload.github.com/blechschmidt/massdns/tar.gz/refs/tags/$version" -o "$WORK/massdns.tgz"; then
    missing "massdns ($version)"
    return
  fi
  rm -rf "$WORK/massdns"
  mkdir -p "$WORK/massdns"
  if ! tar xzf "$WORK/massdns.tgz" -C "$WORK/massdns" --strip-components=1; then
    missing "massdns ($version, broken archive)"
    return
  fi
  if ! (cd "$WORK/massdns" && make MASSDNS_REVISION="\"$version\"" >/dev/null 2>&1); then
    missing "massdns ($version, the build failed)"
    return
  fi
  if [ ! -x "$WORK/massdns/bin/massdns" ]; then
    missing "massdns ($version, no binary)"
    return
  fi
  install -m 0755 "$WORK/massdns/bin/massdns" "$PREFIX/massdns" || { missing "massdns ($version)"; return; }
  printf '%-20s %s\n' "massdns" "$version" >>"$MANIFEST"
  rm -rf "$WORK/massdns" "$WORK/massdns.tgz"
}

# --- the Go tools --------------------------------------------------------
# module|binary
GO_TOOLS="
github.com/hakluke/hakrawler@v0.0.0-20260805040537-52a16fe61bd1|hakrawler
github.com/ropnop/kerbrute@v1.0.3|kerbrute
"

install_go() {
  local module=$1 binary=$2
  log "build $binary ($module)"
  export GOBIN="$WORK/gobin"
  export GOPATH="$WORK/gopath"
  export GOFLAGS="-mod=mod"
  export CGO_ENABLED=0
  export GOPROXY="https://proxy.golang.org,direct"
  if ! "$GO_ROOT/bin/go" install "$module"; then
    missing "$binary ($module)"
    return
  fi
  if [ ! -x "$WORK/gobin/$binary" ]; then
    missing "$binary ($module, no binary)"
    return
  fi
  install -m 0755 "$WORK/gobin/$binary" "$PREFIX/$binary" || { missing "$binary ($module)"; return; }
  local version
  version=$("$PREFIX/$binary" -version 2>&1 | head -1 | tr -d '\r' || true)
  printf '%-20s %s\n' "$binary" "${version:-$module}" >>"$MANIFEST"
}

# --- the main ------------------------------------------------------------
log "installing the release binaries"
while IFS='|' read -r repo version asset binary; do
  [ -n "${repo:-}" ] || continue
  install_release "$repo" "$version" "$asset" "$binary"
done <<EOF
$RELEASE_TOOLS
EOF

log "installing jadx"
jadx_url="https://github.com/skylot/jadx/releases/download/v1.5.7/jadx-1.5.7.zip"
if curl -fsSL --retry 3 --max-time 600 "$jadx_url" -o "$WORK/jadx.zip"; then
  rm -rf /usr/local/share/jadx
  mkdir -p /usr/local/share/jadx
  if unzip -qq -o "$WORK/jadx.zip" -d /usr/local/share/jadx; then
    chmod +x /usr/local/share/jadx/bin/jadx
    jar=$(find /usr/local/share/jadx/lib -name 'jadx-*-all.jar' | head -1)
    if [ -n "$jar" ]; then
      cat >"$PREFIX/jadx" <<WRAPPER
#!/bin/sh
exec java -jar "$jar" "\$@"
WRAPPER
      chmod 0755 "$PREFIX/jadx"
      printf '%-20s %s\n' "jadx" "1.5.7" >>"$MANIFEST"
    else
      missing "jadx (1.5.7, no jar in the archive)"
    fi
  else
    missing "jadx (1.5.7, broken archive)"
  fi
  rm -f "$WORK/jadx.zip"
else
  missing "jadx (1.5.7)"
fi

# apktool, smali and baksmali are the Java tools of the mobile skills.
log "installing apktool"
apktool_url="https://github.com/iBotPeaches/Apktool/releases/download/v3.0.3/apktool_3.0.3.jar"
if curl -fsSL --retry 3 --max-time 300 "$apktool_url" -o /usr/local/share/apktool.jar; then
  cat >"$PREFIX/apktool" <<'WRAPPER'
#!/bin/sh
exec java -jar /usr/local/share/apktool.jar "$@"
WRAPPER
  chmod 0755 "$PREFIX/apktool"
  printf '%-20s %s\n' "apktool" "3.0.3" >>"$MANIFEST"
else
  missing "apktool (3.0.3)"
fi

log "installing smali and baksmali"
for tool in smali baksmali; do
  url="https://repo1.maven.org/maven2/org/smali/$tool/2.5.2/$tool-2.5.2.jar"
  if curl -fsSL --retry 3 --max-time 300 "$url" -o "/usr/local/share/$tool.jar"; then
    cat >"$PREFIX/$tool" <<WRAPPER
#!/bin/sh
exec java -jar "/usr/local/share/$tool.jar" "\$@"
WRAPPER
    chmod 0755 "$PREFIX/$tool"
    printf '%-20s %s\n' "$tool" "2.5.2" >>"$MANIFEST"
  else
    missing "$tool (2.5.2)"
  fi
done

log "building massdns from the source"
build_massdns

log "installing the Go tools"
if curl -fsSL --retry 3 --max-time 600 "https://go.dev/dl/go${GO_VERSION}.linux-amd64.tar.gz" -o "$WORK/go.tgz"; then
  rm -rf "$GO_ROOT"
  tar xzf "$WORK/go.tgz" -C /usr/local
  rm -f "$WORK/go.tgz"
  while IFS='|' read -r module binary; do
    [ -n "${module:-}" ] || continue
    install_go "$module" "$binary"
  done <<EOF
$GO_TOOLS
EOF
  rm -rf "$GO_ROOT" "$WORK/gobin" "$WORK/gopath"
else
  missing "the Go toolchain $GO_VERSION (massdns, hakrawler, kerbrute are skipped)"
fi

log "fetching the nuclei templates $NUCLEI_TEMPLATES_VERSION"
rm -rf "$NUCLEI_TEMPLATES_DIR"
if git clone --quiet --depth 1 --branch "$NUCLEI_TEMPLATES_VERSION" \
  https://github.com/projectdiscovery/nuclei-templates.git "$NUCLEI_TEMPLATES_DIR"; then
  chmod -R a+rX "$NUCLEI_TEMPLATES_DIR"
  printf '%-20s %s\n' "nuclei-templates" "$NUCLEI_TEMPLATES_VERSION" >>"$MANIFEST"
else
  missing "nuclei-templates ($NUCLEI_TEMPLATES_VERSION)"
fi

# The skills call the impacket example scripts with the impacket- prefix
# (impacket-secretsdump, impacket-wmiexec.py, ...). The package installs them
# without the prefix, so both spellings are put on the PATH.
log "linking the impacket entry points"
for script in "$PREFIX"/*.py; do
  [ -f "$script" ] || continue
  name=$(basename "$script")
  case "$name" in
  GetNPUsers.py | GetUserSPNs.py | addcomputer.py | atexec.py | dacledit.py | dcomexec.py | dpapi.py | getST.py | lookupsid.py | mssqlclient.py | ntlmrelayx.py | psexec.py | rbcd.py | secretsdump.py | smbexec.py | ticketer.py | wmiexec.py) ;;
  *) continue ;;
  esac
  for alias in "impacket-$name" "impacket-${name%.py}"; do
    cat >"$PREFIX/$alias" <<WRAPPER
#!/bin/sh
exec python3 "$script" "\$@"
WRAPPER
    chmod 0755 "$PREFIX/$alias"
  done
done

log "installing whatweb"
if curl -fsSL --retry 3 --max-time 300 \
  https://codeload.github.com/urbanadventurer/WhatWeb/tar.gz/refs/heads/master -o "$WORK/ww.tgz"; then
  rm -rf /usr/local/share/whatweb
  mkdir -p /usr/local/share/whatweb
  if tar xzf "$WORK/ww.tgz" -C /usr/local/share/whatweb --strip-components=1; then
    chmod +x /usr/local/share/whatweb/whatweb
    cat >"$PREFIX/whatweb" <<'WRAPPER'
#!/bin/sh
exec ruby /usr/local/share/whatweb/whatweb "$@"
WRAPPER
    chmod 0755 "$PREFIX/whatweb"
    printf '%-20s %s\n' "whatweb" "master" >>"$MANIFEST"
  else
    missing "whatweb (broken archive)"
  fi
  rm -f "$WORK/ww.tgz"
else
  missing "whatweb"
fi

chmod -R a+rX "$PREFIX" "$TOOLS_DIR" "$NUCLEI_TEMPLATES_DIR" 2>/dev/null || true
rm -rf "$WORK"

log "installed $(wc -l <"$MANIFEST") tools"
cat "$MANIFEST"
if [ -s "$MISSING" ]; then
  log "NOT installed:"
  sed 's/^/[toolchain]   /' "$MISSING" >&2
fi
exit 0
