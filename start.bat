@echo off
rem Switch the console to UTF-8, otherwise this file's text is garbled on GBK terminals.
chcp 65001 >nul 2>&1
rem ARTEX supervisor startup script (Windows)
rem
rem Usage:
rem   start.bat                  Run in the foreground (Ctrl-C to stop)
rem   start.bat -addr :9000      Extra arguments are passed through to artex verbatim
rem
rem It does exactly one thing: run artex.exe and decide after the process exits
rem (based on the exit code) whether to start it again.
rem
rem   0      User stopped it     -> leave the loop
rem   75     Program asked to restart -> re-run immediately (the UI triggered "one-click update" or "rollback")
rem   other  Crash               -> re-run after a backoff (1->2->4... up to 60 seconds)
rem
rem Downloading, SHA256 verification and swapping the binary are NOT done here; artex
rem does all of that itself at startup (selfupdate package). The script stays dumb;
rem see the notes at the top of start.sh.

setlocal enabledelayedexpansion
cd /d "%~dp0"

set "BIN=artex.exe"
if not exist "%BIN%" (
	echo [artex] Executable not found: %BIN% 1>&2
	exit /b 1
)

set "RESTART_CODE=75"
set "MAX_DELAY=60"
set /a delay=1

:loop
"%BIN%" %*
set "code=!ERRORLEVEL!"

if "!code!"=="0" (
	echo [artex] Exited cleanly
	exit /b 0
)

if "!code!"=="%RESTART_CODE%" (
	rem Update/rollback is staged: after re-running, artex completes the swap at startup.
	echo [artex] Restart requested (applying update)...
	set /a delay=1
	goto loop
)

echo [artex] Exited unexpectedly ^(code=!code!^), restarting in !delay!s 1>&2
rem timeout fails in a redirected console, so fall back to ping (an N-second delay needs N+1 pings).
set /a pings=!delay!+1
ping -n !pings! 127.0.0.1 >nul 2>&1
set /a delay=!delay!*2
if !delay! gtr %MAX_DELAY% set /a delay=%MAX_DELAY%
goto loop
