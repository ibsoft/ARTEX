"use client";

import { el } from "date-fns/locale/el";
import { enUS } from "date-fns/locale/en-US";

import { useLiveTranslation } from "./use-live-translation";

const DATE_LOCALES = { en: enUS, gr: el } as const;
const DATE_PATTERNS = { en: "MMM d, yyyy", gr: "d MMM yyyy" } as const;

export function useDateLocale() {
  const { locale } = useLiveTranslation();
  const lang = locale === "gr" ? "gr" : "en";
  return {
    locale: lang,
    dateLocale: DATE_LOCALES[lang],
    datePattern: DATE_PATTERNS[lang],
  };
}
