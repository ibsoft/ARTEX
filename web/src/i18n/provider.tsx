"use client";

import { type ReactNode, useEffect, useState } from "react";

import { I18nextProvider } from "react-i18next";

import { createAppI18n } from "./instance";

export function AppI18nProvider({ children }: { children: ReactNode }) {
  // A per-tree instance keeps prerenders isolated. The first browser render
  // matches the static HTML.
  const [instance] = useState(createAppI18n);

  useEffect(() => {
    const updateDocument = () => {
      document.documentElement.lang = "en";
      document.title = instance.t("meta.title");
      document.querySelector('meta[name="description"]')?.setAttribute("content", instance.t("meta.description"));
    };
    instance.on("languageChanged", updateDocument);
    updateDocument();
    return () => {
      instance.off("languageChanged", updateDocument);
    };
  }, [instance]);

  return <I18nextProvider i18n={instance}>{children}</I18nextProvider>;
}
