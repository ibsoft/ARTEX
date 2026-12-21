"use client";

import { useMemo } from "react";

import { useTranslation } from "react-i18next";

import { DEFAULT_LOCALE, type AppLocale, resolveLocale } from "./config";

// Keep react-i18next's reactive t for rendering (including React Compiler caches).
// Lifecycle callbacks can use liveT without refetching editable settings on a
// language change; it reads the current language when each callback runs.
export function useLiveTranslation() {
  const translation = useTranslation();
  const { t, i18n } = translation;
  const liveT = useMemo(() => i18n.t.bind(i18n), [i18n]);
  // Read the reactive t so React Compiler invalidates memo caches on a language
  // switch.
  const locale: AppLocale = resolveLocale(i18n.resolvedLanguage ?? i18n.language ?? DEFAULT_LOCALE);
  return { ...translation, liveT, locale, isEn: locale === DEFAULT_LOCALE };
}
