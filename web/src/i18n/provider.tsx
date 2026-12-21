"use client";

import { type ReactNode, useEffect, useState } from "react";

import { I18nextProvider } from "react-i18next";

import { setLocalStorageValue } from "@/lib/local-storage.client";

import { DEFAULT_LOCALE, detectLocale, HTML_LANG, LOCALE_STORAGE_KEY, resolveLocale } from "./config";
import { createAppI18n } from "./instance";

export function AppI18nProvider({ children }: { children: ReactNode }) {
  // A per-tree instance keeps prerenders isolated. The first browser render
  // matches the static HTML, which is English.
  const [instance] = useState(createAppI18n);

  useEffect(() => {
    const updateDocument = () => {
      const locale = resolveLocale(instance.resolvedLanguage ?? instance.language);
      document.documentElement.lang = HTML_LANG[locale] ?? DEFAULT_LOCALE;
      document.title = instance.t("meta.title");
      document.querySelector('meta[name="description"]')?.setAttribute("content", instance.t("meta.description"));
    };
    // The chosen locale is remembered so the next visit starts in the same
    // language.
    const rememberLocale = (language: string) => {
      setLocalStorageValue(LOCALE_STORAGE_KEY, language);
    };
    instance.on("languageChanged", updateDocument);
    instance.on("languageChanged", rememberLocale);
    // Apply the stored preference after hydration so the prerendered English
    // HTML stays valid for the crawlers.
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    } catch {
      // The preference is optional; the default locale is used when the browser
      // storage is unavailable.
    }
    void instance.changeLanguage(stored ? resolveLocale(stored) : detectLocale());
    updateDocument();
    return () => {
      instance.off("languageChanged", updateDocument);
      instance.off("languageChanged", rememberLocale);
    };
  }, [instance]);

  return <I18nextProvider i18n={instance}>{children}</I18nextProvider>;
}
