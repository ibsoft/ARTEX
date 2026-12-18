"use client";

import * as React from "react";

import Link from "next/link";

import { ArrowUpCircleIcon } from "lucide-react";
import { useTranslation } from "react-i18next";

import { api } from "@/lib/api";

/**
 * The "a new version is available" hint of the top bar: it is checked once per full
 * page load and lights up next to the version number when there is an update,
 * a click goes straight to the "version and update" card of the system settings page.
 *
 * The backend caches its GitHub queries for 30 minutes, so checking once on every
 * mount is safe here
 * — the unauthenticated GitHub API only allows 60 requests per hour and IP, without
 * that cache a few more tabs would
 * burn through the quota and a real update could not be found any more.
 *
 * A failed query is always ignored silently: the top bar is not the place for
 * errors, the user sees the reason in the settings page by clicking "check for
 * updates".
 */
export function UpdateBadge() {
  const { t } = useTranslation();
  const [latest, setLatest] = React.useState("");

  React.useEffect(() => {
    let alive = true;
    api
      .checkUpdate()
      .then((r) => {
        // has_update already contains the "the versions are comparable" check, so a
        // development build never lights this hint up.
        if (alive && r.has_update && r.latest) setLatest(r.latest.replace(/^v(?=\d)/, ""));
      })
      .catch(() => {
        // Silent: no network / a GitHub rate limit must not pop up an error in the
        // top bar.
      });
    return () => {
      alive = false;
    };
  }, []);

  if (!latest) return null;

  return (
    <Link
      href="/system/settings"
      title={t("update.hint", { version: latest })}
      className="inline-flex items-center gap-1.5 rounded-full bg-primary px-2.5 py-1 font-medium text-primary-foreground text-xs transition-opacity hover:opacity-90"
    >
      {/* The breathing dot: the top bar has many elements and plain text easily gets
          lost, the animation makes it visible at a glance. */}
      <span className="relative flex size-1.5">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary-foreground opacity-75" />
        <span className="relative inline-flex size-1.5 rounded-full bg-primary-foreground" />
      </span>
      <ArrowUpCircleIcon className="size-3.5" />
      <span className="hidden sm:inline">
        {t("update.available")} {latest}
      </span>
      <span className="sm:hidden">{t("update.available")}</span>
    </Link>
  );
}
