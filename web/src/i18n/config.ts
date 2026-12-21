// The console is English by default; Greek is the second locale.
export const DEFAULT_LOCALE = "en";
export const SUPPORTED_LOCALES = [DEFAULT_LOCALE, "gr"] as const;
export type AppLocale = (typeof SUPPORTED_LOCALES)[number];
export const LOCALE_STORAGE_KEY = "artex_insbhrs_locale";

// The BCP 47 tag of the Greek interface. The internal locale key is "gr",
// while the document language stays the standard "el".
export const HTML_LANG: Record<AppLocale, string> = {
  en: "en",
  gr: "el",
};

// Both "gr" and the standard "el" (for example the browser locale "el-GR")
// select the Greek interface.
export function resolveLocale(value: string | null | undefined): AppLocale {
  return /^(gr|el)(?:[-_]|$)/i.test(value ?? "") ? "gr" : DEFAULT_LOCALE;
}

export const LOCALE_LABELS: Record<AppLocale, string> = {
  en: "English",
  gr: "Ελληνικά",
};

// The locale of the browser, used when the visitor has not chosen one yet.
export function detectLocale(): AppLocale {
  if (typeof navigator === "undefined") return DEFAULT_LOCALE;
  const candidates = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const candidate of candidates) {
    if (/^(gr|el)(?:[-_]|$)/i.test(candidate ?? "")) return "gr";
  }
  return DEFAULT_LOCALE;
}
