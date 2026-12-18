#!/bin/sh
# ARTEX-InsBhrs supervisor startup script (Linux / macOS / Docker ENTRYPOINT)
#
# Usage:
#   ./start.sh                           Run in the foreground (Ctrl-C to stop)
#   nohup ./start.sh >artex-insbhrs.log 2>&1 &   Run as a background daemon
#   ./start.sh -addr :9000               Extra arguments are passed through to artex-insbhrs verbatim
#
# It does exactly one thing: run artex-insbhrs and decide after the process exits (based on the exit
# code) whether to start it again.
#
#   0      The user stopped it normally  -> leave the loop
#   75     The program asked for a restart -> re-run immediately (the UI triggered a
#                                              "one-click update" or "rollback")
#   other  Crash                        -> re-run after a backoff (1->2->4... up to 60 seconds)
#
# Downloading, SHA256 verification and swapping the binary are deliberately NOT done here: that
# logic would have to be written twice for sh and bat, and it is precisely the part that must
# never go wrong -- once an unusable binary is swapped in, this script would faithfully keep
# restarting it and the user would have to rescue the machine by hand. Verification and swapping
# therefore stay in Go (the selfupdate package) and are performed by artex-insbhrs itself at startup; the
# script stays dumb on purpose.
set -u

cd "$(dirname "$0")" || exit 1

detect_script_lang() {
	override=$(printf '%s' "${ARTEX_INSBHRS_LANG:-}" | tr '[:upper:]' '[:lower:]')
	case "$override" in
		zh|zh_*|zh-*) printf 'zh\n'; return 0 ;;
		en|en_*|en-*) printf 'en\n'; return 0 ;;
	esac
	tz=""
	if [ -n "${TZ:-}" ]; then
		tz=${TZ#:}
	elif [ -r /etc/timezone ]; then
		tz=$(tr -d ' \t\r\n' < /etc/timezone 2>/dev/null || true)
	fi
	if [ -z "$tz" ] && [ -L /etc/localtime ]; then
		tz=$(readlink /etc/localtime 2>/dev/null || true)
	fi
	if [ -z "$tz" ] && command -v timedatectl >/dev/null 2>&1; then
		tz=$(timedatectl show -p Timezone --value 2>/dev/null || true)
	fi
	case "$tz" in
		*zoneinfo/*) tz=${tz#*zoneinfo/} ;;
	esac
	tz_lc=$(printf '%s' "$tz" | tr '[:upper:]' '[:lower:]')
	case "$tz_lc" in
		asia/shanghai|asia/chongqing|asia/chungking|asia/harbin|asia/kashgar|asia/urumqi|\
		asia/hong_kong|asia/macau|asia/macao|asia/taipei|\
		prc|roc|hongkong|etc/gmt-8|cst-8|cst-8:*|hkt|hkt-8*)
			printf 'zh\n'
			return 0
			;;
		"")
			abbr=$(date +%Z 2>/dev/null || true)
			offset=$(date +%z 2>/dev/null || true)
			if { [ "$abbr" = "CST" ] && [ "$offset" = "+0800" ]; } || [ "$abbr" = "HKT" ]; then
				printf 'zh\n'
				return 0
			fi
			;;
	esac
	printf 'en\n'
}

ARTEX_INSBHRS_SCRIPT_LANG=$(detect_script_lang)
# The language detection is kept for compatibility (and for the ARTEX_INSBHRS_LANG override),
# but all script output is English now.
msg() {
	printf '%s' "$1"
}

BIN=./artex-insbhrs
[ -x "$BIN" ] || { printf '%s\n' "$(msg "[artex-insbhrs] Executable not found: $BIN")" >&2; exit 1; }
RESTART_CODE=75
MAX_DELAY=60

child=0
stopping=0

# Forward the stop signal to the artex-insbhrs process itself.
#
# This is required under Docker: `docker stop` only sends SIGTERM to PID 1 (this script), not to
# the child process. Without forwarding, artex-insbhrs never receives the signal, cannot shut down
# gracefully and is SIGKILLed after 10 seconds, cutting running tasks off mid-way.
forward() {
	stopping=1
	if [ "$child" -ne 0 ]; then
		kill -TERM "$child" 2>/dev/null || true
	fi
}
trap forward INT TERM

delay=1
while :; do
	"$BIN" "$@" &
	child=$!

	# A signal interrupts wait and makes it return >128. The child process is actually still
	# shutting down gracefully at that point, so wait once more to get its real exit code.
	wait "$child"
	code=$?
	if [ "$code" -gt 128 ]; then
		wait "$child"
		code=$?
	fi
	child=0

	if [ "$stopping" -eq 1 ]; then
		printf '%s\n' "$(msg "[artex-insbhrs] Stopped")"
		exit 0
	fi

	case "$code" in
		0)
			printf '%s\n' "$(msg "[artex-insbhrs] Exited cleanly")"
			exit 0
			;;
		"$RESTART_CODE")
			# The update/rollback is staged: after re-running, artex-insbhrs completes the swap at startup
			# (see selfupdate.Bootstrap).
			printf '%s\n' "$(msg "[artex-insbhrs] Restart requested (applying update)...")"
			delay=1
			;;
		*)
			printf '%s\n' "$(msg "[artex-insbhrs] Exited unexpectedly (code=$code), restarting in ${delay}s")" >&2
			sleep "$delay"
			delay=$((delay * 2))
			[ "$delay" -gt "$MAX_DELAY" ] && delay=$MAX_DELAY
			;;
	esac
done
