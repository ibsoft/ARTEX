"use client";

import * as React from "react";

import Link from "next/link";

import { CheckIcon, CopyIcon, ShieldAlertIcon, TerminalIcon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useLiveTranslation } from "@/i18n/use-live-translation";
import { api } from "@/lib/api";

const DISMISS_KEY = "artex-insbhrs.dismiss_docker_proxy_upgrade";

export function resolveUpgradeTag(version?: string | null): string {
  const raw = (version ?? "").trim().replace(/^v(?=\d)/, "");
  return /^\d+\.\d+\.\d+$/.test(raw) ? `v${raw}` : "";
}

export function buildHostUpgradeCommands(tag: string) {
  const isSemver = /^v\d+\.\d+\.\d+$/.test(tag);
  const imageTag = isSemver ? tag : "latest";
  const rawRef = isSemver ? tag : "main";
  const gitCommand = `git pull --ff-only && ./update.sh --upgrade --tag ${imageTag} --skip-git-pull`;
  const syncCommand = [
    "(",
    "  set -e",
    "  mkdir -p scripts",
    "  if [ -f docker-compose.yml ]; then cp docker-compose.yml docker-compose.yml.bak; fi",
    "  for f in docker-compose.yml update.sh scripts/deploy-lib.sh scripts/artex-insbhrs-sandbox-firewall.sh; do",
    `    curl -fsSL "https://raw.githubusercontent.com/RuoJi6/ARTEX/${rawRef}/$f" -o "$f"`,
    "  done",
    "  chmod +x update.sh scripts/deploy-lib.sh scripts/artex-insbhrs-sandbox-firewall.sh",
    `) && ./update.sh --upgrade --tag ${imageTag} --skip-git-pull`,
  ].join("\n");
  return { gitCommand, syncCommand };
}

function readDismissed(): boolean {
  try {
    return typeof window !== "undefined" && window.sessionStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

function writeDismissed(dismissed: boolean) {
  try {
    if (typeof window === "undefined") return;
    if (dismissed) {
      window.sessionStorage.setItem(DISMISS_KEY, "1");
    } else {
      window.sessionStorage.removeItem(DISMISS_KEY);
    }
  } catch {
    // Ignore the sessionStorage exceptions of a restricted environment.
  }
}

/**
 * It is only shown when the Docker sandbox mode is active and the old
 * unauthenticated docker-socket-proxy is still in use (ARTEX_INSBHRS_DOCKER_PROXY_TOKEN is
 * not configured).
 * For example, after an old user hot-upgrades the main program with the "one-click
 * update" of the page, they are guided to run an upgrade command once on the host to
 * switch to the authenticated proxy and to install the firewall rules;
 * after the host upgrade ARTEX_INSBHRS_DOCKER_PROXY_TOKEN is in place, the backend returns
 * docker_proxy_needs_upgrade=false and this dialog no longer appears.
 */
export function DockerProxyUpgradeDialog() {
      const [open, setOpen] = React.useState(false);
  const [upgradeTag, setUpgradeTag] = React.useState("");
  const [copiedCmd, setCopiedCmd] = React.useState<"" | "git" | "sync">("");

  React.useEffect(() => {
    let alive = true;
    Promise.all([api.sandboxStatus(false), api.version().catch(() => null)])
      .then(([status, ver]) => {
        if (!alive) return;
        const resolved = resolveUpgradeTag(ver?.version);
        if (resolved) {
          setUpgradeTag(resolved);
        }
        if (status?.docker_proxy_needs_upgrade) {
          if (!readDismissed()) {
            setOpen(true);
          }
        } else {
          writeDismissed(false);
        }
      })
      .catch(() => {
        // The failed check is silently ignored to avoid disturbing the normal use.
      });
    return () => {
      alive = false;
    };
  }, []);

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) {
      writeDismissed(true);
    }
  };

  const handleCopy = async (kind: "git" | "sync", cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCmd(kind);
      toast.success("Upgrade command copied");
      window.setTimeout(() => setCopiedCmd((prev) => (prev === kind ? "" : prev)), 2000);
    } catch {
      toast.error("Copy failed, please copy manually");
    }
  };

  if (!open) return null;

  const { gitCommand, syncCommand } = buildHostUpgradeCommands(upgradeTag);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
            <ShieldAlertIcon className="size-5 shrink-0" />
            {"Host Security Upgrade Required (Docker Proxy Hardening)"}
          </DialogTitle>
          <DialogDescription className="text-left leading-relaxed">
            {"Your deployment is still running the legacy unauthenticated docker-socket-proxy. In-app updates only replace the artex-insbhrs control-plane binary and cannot switch the proxy container or apply host firewall rules. Run one of the commands below on your Docker host to finish hardening — this notice will disappear automatically once completed:"}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3.5 py-1">
          <div className="space-y-1.5">
            <p className="font-medium text-foreground text-xs">
              {"Option 1: Git clone deployment"}
            </p>
            <div className="flex items-start justify-between gap-3 rounded-md border bg-muted/40 px-3 py-2.5">
              <div className="flex min-w-0 items-start gap-2">
                <TerminalIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <pre className="overflow-x-auto font-mono text-foreground text-xs leading-relaxed">
                  <code>{gitCommand}</code>
                </pre>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="h-7 shrink-0 gap-1.5 px-2.5 text-xs"
                onClick={() => void handleCopy("git", gitCommand)}
              >
                {copiedCmd === "git" ? (
                  <CheckIcon className="size-3.5 text-emerald-500" />
                ) : (
                  <CopyIcon className="size-3.5" />
                )}
                {copiedCmd === "git" ? "Copied" : "Copy"}
              </Button>
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="font-medium text-foreground text-xs">
              {"Option 2: Non-Git deployment (backs up compose and syncs latest scripts)"}
            </p>
            <div className="flex items-start justify-between gap-3 rounded-md border bg-muted/40 px-3 py-2.5">
              <div className="flex min-w-0 items-start gap-2">
                <TerminalIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <pre className="overflow-x-auto font-mono text-foreground text-xs leading-relaxed">
                  <code>{syncCommand}</code>
                </pre>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="h-7 shrink-0 gap-1.5 px-2.5 text-xs"
                onClick={() => void handleCopy("sync", syncCommand)}
              >
                {copiedCmd === "sync" ? (
                  <CheckIcon className="size-3.5 text-emerald-500" />
                ) : (
                  <CopyIcon className="size-3.5" />
                )}
                {copiedCmd === "sync" ? "Copied" : "Copy"}
              </Button>
            </div>
          </div>

          <p className="text-muted-foreground text-xs">
            {"Preserves PostgreSQL data, ./data, and ./skills while auto-generating the proxy token, switching to the hardened authenticating proxy, and applying host sandbox firewall rules. You can also view these commands anytime under System → Sandbox."}
          </p>
        </div>

        <DialogFooter>
          <Button variant="outline" size="sm" asChild onClick={() => handleOpenChange(false)}>
            <Link href="/system/sandbox">{"Open Sandbox Page"}</Link>
          </Button>
          <Button size="sm" onClick={() => handleOpenChange(false)}>
            {"Remind me later"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
