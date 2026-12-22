#!/usr/bin/env bash
# Verifies that the toolchain of the skills is present and runnable inside the
# sandbox container.
#
# It runs the binary of every tool with a harmless argument (a version or a
# help flag) and checks that it exits without a "not found" error. The tools
# that need a target, a device or a network are only checked for the presence
# of the binary and of their version string.
#
# Usage: verify-sandbox-tools.sh
set -uo pipefail

fail=0
ok=0

report() {
  if [ "$1" = "ok" ]; then
    ok=$((ok + 1))
    printf '  %-22s %s\n' "$2" "$3"
  else
    fail=$((fail + 1))
    printf '  %-22s FAILED  %s\n' "$2" "$3" >&2
  fi
}

# name|arguments
TOOLS="
nuclei|-version
httpx|-version
katana|-version
subfinder|-version
naabu|-version
dnsx|-version
notify|-version
interactsh-client|-version
ffuf|-V
gau|-h
waybackurls|-h
unfurl|-h
feroxbuster|--help
gobuster|--help
gitleaks|version
trufflehog|--version
trivy|--version
grype|version
syft|version
jaeles|--help
bettercap|-version
websocat|--version
massdns|-h
hakrawler|-h
kerbrute|-h
jadx|--version
apktool|--version
whatweb|--version
nmap|-h
masscan|--version
sqlmap|--version
nikto|-Version
smbclient|--version
ldapsearch|-VV
rpcclient|--version
showmount|-h
snmpwalk --version|-H
mysql|--version
psql|--version
redis-cli|--version
arp-scan|--version
onesixtyone|-h
hydra|-h
medusa|-h
ncrack|-h
john|--list=build-info
hashcat|-h
binwalk|--help
gitleaks|version
adb|version
aapt|version
aapt2|version
apksigner|version
zipalign|-h
keytool|-help
smali|--version
baksmali|--version
java|-version
python3|--version
pip|--version
node|--version
npm|--version
npx|--version
ruby|--version
gem|--version
wpscan|--version
evil-winrm|--help
curl|--version
wget|--version
git|--version
jq|--version
rg|--version
dig|-v
whois|--version
nc -h|-h
socat|-V
openssl|version
traceroute|--version
"

# The Python and the Ruby entry points of the skills.
SCRIPTS="
impacket-secretsdump
impacket-psexec
impacket-smbexec
impacket-wmiexec
impacket-mssqlclient
impacket-ntlmrelayx
impacket-rbcd
impacket-addcomputer
impacket-GetNPUsers
impacket-GetUserSPNs
impacket-getST
impacket-lookupsid
certipy
certipy-ad
ldapdomaindump
smbmap
enum4linux-ng
smbclient.py
secretsdump.py
smbexec.py
wmiexec.py
rbcd.py
ticketer.py
dpapi.py
atexec.py
dcomexec.py
getST.py
GetUserSPNs.py
GetNPUsers.py
addcomputer.py
lookupsid.py
dacledit.py
checksec
semgrep
dirsearch
arjun
frida
frida-ps
frida-trace
objection
wsrepl
wpscan
evil-winrm
PetitPotam.py
responder
"

printf '[verify] the binary tools\n'
while IFS='|' read -r name args; do
  [ -n "${name:-}" ] || continue
  binary=${name%% *}
  if ! command -v "$binary" >/dev/null 2>&1; then
    report no "$binary" "not on the PATH"
    continue
  fi
  output=$(timeout 60 "$binary" $args 2>&1)
  status=$?
  if [ $status -eq 127 ]; then
    report no "$binary" "not runnable"
  elif printf '%s' "$output" | grep -qiE "command not found|No such file or directory"; then
    report no "$binary" "the command is broken"
  else
    report ok "$binary" "$(printf '%s' "$output" | head -1 | cut -c1-58)"
  fi
done <<EOF
$TOOLS
EOF

printf '[verify] the python and the ruby entry points\n'
for script in $SCRIPTS; do
  if command -v "$script" >/dev/null 2>&1; then
    report ok "$script" "$(command -v "$script")"
  elif python3 -c "import importlib,sys;sys.exit(0 if importlib.util.find_spec('${script//-/_}') else 1)" 2>/dev/null; then
    report ok "$script" "python module"
  else
    report no "$script" "not installed"
  fi
done

printf '[verify] the nuclei templates\n'
if [ -d "${NUCLEI_TEMPLATES_DIR:-/opt/nuclei-templates}" ]; then
  count=$(find "${NUCLEI_TEMPLATES_DIR:-/opt/nuclei-templates}" -name '*.yaml' | wc -l)
  if [ "$count" -gt 100 ]; then
    report ok "nuclei-templates" "$count templates"
  else
    report no "nuclei-templates" "only $count templates"
  fi
else
  report no "nuclei-templates" "the directory is missing"
fi

printf '\n[verify] %d tool(s) ok, %d failed\n' "$ok" "$fail"
[ "$fail" -eq 0 ]
