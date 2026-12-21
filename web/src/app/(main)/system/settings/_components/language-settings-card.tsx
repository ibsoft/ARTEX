"use client";

import { LanguagesIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { type AppLocale, LOCALE_LABELS, SUPPORTED_LOCALES } from "@/i18n/config";
import { useLiveTranslation } from "@/i18n/use-live-translation";

import { SettingRow, SettingsSectionCard } from "./settings-primitives";

export function LanguageSettingsCard() {
  const { t, i18n } = useLiveTranslation();
  const locale = (i18n.resolvedLanguage ?? i18n.language ?? "en").startsWith("gr") ? "gr" : "en";

  return (
    <SettingsSectionCard
      icon={LanguagesIcon}
      title={t("settings.language")}
      badge={
        <Badge variant="outline" className="font-normal text-[11px]">
          {t("settings.localScopeBadge")}
        </Badge>
      }
      description={
        <>
          {t("settings.languageHelp")}
          <br />
          {t("settings.preferenceScopeStart")}
          <b>{t("settings.browserOnly")}</b>
          {t("settings.preferenceScopeEnd")}
        </>
      }
    >
      <SettingRow
        htmlFor="interface-language"
        title={t("language.label")}
        control={
          <Select value={locale} onValueChange={(value) => void i18n.changeLanguage(value as AppLocale)}>
            <SelectTrigger id="interface-language" className="w-72">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SUPPORTED_LOCALES.map((option) => (
                <SelectItem key={option} value={option}>
                  {LOCALE_LABELS[option]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />
    </SettingsSectionCard>
  );
}
