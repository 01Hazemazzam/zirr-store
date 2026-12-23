"use client";

import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { common } from "@/lib/i18n/common";
import { home } from "@/lib/i18n/home";
import type { ProductCardData } from "@/lib/catalog/types";
import { cn } from "@/lib/cn";
import { Button } from "../ui/button";
import { ProductCard } from "../shop/product-card";

export function Arrows({ locale, onMove, className }: { locale: Locale; onMove: (step: 1 | -1) => void; className?: string }) {
  const t = common[locale];
  const Back = locale === "ar" ? ArrowRight : ArrowLeft;
  const Forward = locale === "ar" ? ArrowLeft : ArrowRight;
  return (
    <div className={cn("flex gap-2", className)}>
      <Button size="icon" variant="secondary" aria-label={t.previous} onClick={() => onMove(-1)}><Back aria-hidden /></Button>
      <Button size="icon" variant="secondary" aria-label={t.next} onClick={() => onMove(1)}><Forward aria-hidden /></Button>
    </div>
  );
}

export function Rail({ newest, popular, locale }: { newest: ProductCardData[]; popular: ProductCardData[]; locale: Locale }) {
  const t = home[locale];
  const [tab, setTab] = useState<"newest" | "popular">("newest");
  const list = useRef<HTMLUListElement>(null);
  const move = (step: 1 | -1) => {
    const el = list.current;
    if (!el) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: step * (locale === "ar" ? -1 : 1) * el.clientWidth * 0.8, behavior: calm ? "auto" : "smooth" });
  };
  const change = (v: "newest" | "popular") => { setTab(v); list.current?.scrollTo({ left: 0 }); };
  return (
    <div>
      <div className="wrap flex flex-wrap items-end justify-between gap-6">
        <h2 className="text-4xl font-semibold leading-tight md:text-6xl">{t.railTitle}</h2>
        <div className="flex items-center gap-4">
          <div className="flex rounded-full bg-secondary p-1">
            {(["newest", "popular"] as const).map((v) => (
              <button key={v} type="button" aria-pressed={tab === v} onClick={() => change(v)} className={cn("h-10 rounded-full px-5 transition-colors duration-300", tab === v ? "bg-white shadow-sm" : "text-muted-foreground hover:text-foreground")}>{t[v]}</button>
            ))}
          </div>
          <Arrows locale={locale} onMove={move} className="hidden sm:flex" />
        </div>
      </div>
      <ul ref={list} className="no-bar mt-12 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-px-[max(clamp(1rem,4vw,3rem),calc((100vw-86rem)/2+3rem))] px-[max(clamp(1rem,4vw,3rem),calc((100vw-86rem)/2+3rem))] pb-4 md:gap-7">
        {(tab === "newest" ? newest : popular).map((p) => (
          <li key={p.id} className="w-[72vw] max-w-[21rem] shrink-0 snap-start sm:w-[21rem]"><ProductCard product={p} locale={locale} sizes="(max-width: 640px) 72vw, 336px" className="h-full" /></li>
        ))}
      </ul>
    </div>
  );
}
