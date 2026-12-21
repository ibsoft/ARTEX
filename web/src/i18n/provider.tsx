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
  const [language, setLanguage] = useState<string>(DEFAULT_LOCALE);
  useEffect(() => {
    const onLanguageChanged = (next: string) => {
      setLanguage(next);
      const locale = resolveLocale(next);
      document.documentElement.lang = HTML_LANG[locale] ?? DEFAULT_LOCALE;
      // The chosen locale is remembered so the next visit starts in the same
      // language.
      setLocalStorageValue(LOCALE_STORAGE_KEY, next);
    };
    instance.on("languageChanged", onLanguageChanged);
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
    return () => {
      instance.off("languageChanged", onLanguageChanged);
    };
  }, [instance]);

  const t = instance.getFixedT(language);

  useEffect(() => {
    // The router applies the metadata of the root layout after the hydration
    // and after every navigation, so the localized title is restored whenever
    // the router replaces it.
    const applyTitle = () => {
      const title = instance.getFixedT(language)("meta.title");
      if (document.title !== title) document.title = title;
    };
    applyTitle();
    const observer = new MutationObserver(applyTitle);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    const timer = window.setInterval(applyTitle, 2000);
    return () => {
      observer.disconnect();
      window.clearInterval(timer);
    };
  }, [instance, language]);

  return (
    <I18nextProvider i18n={instance}>
      <meta name="description" content={t("meta.description")} />
      {children}
    </I18nextProvider>
  );
}
