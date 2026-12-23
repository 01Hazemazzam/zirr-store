"use client";

import { useParams } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { list } from "@/lib/i18n/admin";

export default function Loading() {
  const { locale } = useParams<{ locale: string }>();
  return <p role="status" className="py-16 text-center text-muted-foreground">{list[isLocale(locale) ? locale : "ar"].loading}</p>;
}
