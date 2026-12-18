// The console ships in English only.
export const DEFAULT_LOCALE = "en";
export const SUPPORTED_LOCALES = [DEFAULT_LOCALE] as const;
export type AppLocale = (typeof SUPPORTED_LOCALES)[number];
