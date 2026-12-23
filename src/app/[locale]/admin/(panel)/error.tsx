"use client";

import { useParams } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { list } from "@/lib/i18n/admin";
import { Button } from "@/components/ui/button";
import { Empty, Panel } from "@/components/admin/page";

export default function Failed({ unstable_retry }: { error: Error; unstable_retry: () => void }) {
  const { locale } = useParams<{ locale: string }>();
  const t = list[isLocale(locale) ? locale : "ar"];
  return <Panel flush><Empty text={t.error}><Button onClick={() => unstable_retry()}>{t.retry}</Button></Empty></Panel>;
}
