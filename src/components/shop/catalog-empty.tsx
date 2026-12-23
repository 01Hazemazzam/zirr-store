"use client";

import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import { shop } from "@/lib/i18n/shop";
import { useAssistant } from "../assistant/provider";
import { Button, buttonVariants } from "../ui/button";

export function CatalogEmpty({ locale, clearHref, question, assistant }: { locale: Locale; clearHref: string; question: string; assistant: boolean }) {
  const t = shop[locale].catalog;
  const { open } = useAssistant();
  return (
    <div className="rounded-2xl bg-muted px-6 py-14 text-center md:py-20">
      <p className="text-2xl font-semibold leading-snug md:text-3xl">{t.emptyTitle}</p>
      <p className="mx-auto mt-3 max-w-md leading-relaxed text-muted-foreground">{t.emptyText}</p>
      <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <Link href={clearHref} className={buttonVariants({ size: "lg" })}>{t.clear}</Link>
        {assistant && <Button variant="secondary" size="lg" onClick={() => open(question)}>{t.emptyAsk}</Button>}
      </div>
    </div>
  );
}
