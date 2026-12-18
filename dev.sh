#!/usr/bin/env bash
# Development mode: runs the backend (:8787) + traffic proxy (:8788) together with the
# Next.js frontend dev server (:5173).
# The frontend proxies /api to the backend; Ctrl-C exits everything.
#
# For the single-binary (embedded frontend) workflow see the "Single Binary" section of the
# README -- it does not use this script.
set -euo pipefail
cd "$(dirname "$0")"

# shellcheck source=scripts/deploy-lib.sh
. ./scripts/deploy-lib.sh

# On exit, terminate every child process of this process group (backend + frontend).
cleanup() { kill 0 2>/dev/null || true; }
trap cleanup EXIT INT TERM

# Backend (plain go run, no embedded frontend); the number of concurrent worker agents is configured
# in System Settings.
go run ./cmd/artex-insbhrs -addr :8787 -proxy 127.0.0.1:8788 &

# Frontend hot reload (Vite/Next dev server, /api proxied to :8787).
( cd web && npm run dev ) &

echo "$(msg '[dev] Backend :8787 / Proxy :8788 / Frontend http://localhost:5173  (Ctrl-C to exit)')"
wait
