"use client";

import { Languages } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { HTML_LANG, LOCALE_LABELS, resolveLocale, SUPPORTED_LOCALES } from "@/i18n/config";

export function LanguageSwitcher() {
  const { t, i18n } = useTranslation();
  const locale = resolveLocale(i18n.resolvedLanguage ?? i18n.language);
  const selectLanguage = (next: (typeof SUPPORTED_LOCALES)[number]) => {
    // The provider stores the choice, so it survives a reload.
    void i18n.changeLanguage(next);
  };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="shrink-0 gap-2 px-2 sm:px-3"
          aria-label={t("language.change")}
        >
          <Languages className="size-4" aria-hidden="true" />
          <span className="hidden sm:inline">{LOCALE_LABELS[locale]}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" aria-label={t("language.label")}>
        {SUPPORTED_LOCALES.map((option) => (
          <DropdownMenuItem
            key={option}
            onClick={() => selectLanguage(option)}
            aria-current={locale === option}
            lang={HTML_LANG[option]}
          >
            {LOCALE_LABELS[option]}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
