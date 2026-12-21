"use client";

import Link from "next/link";

import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  const { t } = useTranslation();
  return (
    <div className="flex h-dvh flex-col items-center justify-center space-y-2 text-center">
      <h1 className="font-semibold text-2xl">{t("notFound.title")}</h1>
      <p className="text-muted-foreground">{t("notFound.description")}</p>
      <Link prefetch={false} replace href="/function/tasks">
        <Button variant="outline">{t("notFound.back")}</Button>
      </Link>
    </div>
  );
}
