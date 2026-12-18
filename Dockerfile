# syntax=docker/dockerfile:1
#
# Runtime image (no compilation inside the image): installs the common tools
# only and ships the **prebuilt Linux single binary**.
# The binary is cross-compiled by the CI `binaries` job (pure Go, no QEMU) and
# placed at dist/<TARGETARCH>/artex-insbhrs for the target architecture. Multi-arch
# builds then only emulate the apt layer for arm64 instead of the Next/Go
# compilation, which is far faster.
#
# When building the image manually, prepare the binary first:
#   cd web && npm run build:static && cd ..
#   cp -r web/out server/webui/dist
#   CGO_ENABLED=0 GOARCH=amd64 go build -tags embedui -o dist/amd64/artex-insbhrs ./cmd/artex-insbhrs
#   docker build -t artex-insbhrs:local .
FROM debian:bookworm-slim
ARG TARGETARCH
# The main service image only keeps the minimal base dependencies needed to run
# the ARTEX-InsBhrs Go control plane; the penetration-testing toolchain and
# Playwright/Chromium live in the separate sandbox image (Dockerfile.sandbox).
RUN apt-get update && apt-get install -y --no-install-recommends \
      ca-certificates curl tzdata \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV TZ=Asia/Shanghai
# Prebuilt binary for the target architecture (dist/amd64/artex-insbhrs or dist/arm64/artex-insbhrs)
COPY dist/${TARGETARCH}/artex-insbhrs /app/artex-insbhrs
# Supervisor startup script: it decides after the process exits (based on the exit
# code) whether to start it again; the in-app one-click update relies on it to
# swap the binary. It also forwards SIGTERM to artex-insbhrs -- `docker stop` only sends
# the signal to PID 1, so without forwarding artex-insbhrs never receives it, cannot shut
# down gracefully and is SIGKILLed after 10 seconds.
COPY start.sh /app/start.sh
RUN chmod +x /app/artex-insbhrs /app/start.sh
COPY skills/ /app/skills/
# The control plane runs as a non-root user (compose defaults to
# ARTEX_INSBHRS_RUN_AS=1000:1000) and /app is owned by that user, so the in-app
# "one-click update" can swap the binary inside the container's writable layer.
# No root process remains inside the container, so even if the control plane is
# compromised and /app/artex-insbhrs is overwritten, root cannot be regained.
RUN mkdir -p /app/data && chown -R 1000:1000 /app
# Persistence point for data/ (SQLite + jwt.key)
VOLUME ["/app/data"]
EXPOSE 8787 8788
ENTRYPOINT ["/app/start.sh"]
CMD ["-addr", ":8787", "-proxy", ":8788"]
