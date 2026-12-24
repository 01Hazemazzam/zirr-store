"use client";

import Image from "next/image";
import Link from "next/link";
import { useId, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { pick, type Locale } from "@/lib/i18n";
import { home } from "@/lib/i18n/home";
import { money } from "@/lib/format";
import { reason, recommend, uses, type Use } from "@/lib/catalog/recommend";
import type { ProductCardData } from "@/lib/catalog/types";
import { cn } from "@/lib/cn";
import { buttonVariants } from "../ui/button";
import { Price } from "../shop/price";
import { AskButton } from "./ask-button";

/** Choose a use and a budget, get one laptop and the reason. Runs on recorded specs, without AI. */
export function Picker({ products, locale }: { products: ProductCardData[]; locale: Locale }) {
  const t = home[locale];
  const id = useId();
  const [use, setUse] = useState<Use>("study");
  const [budget, setBudget] = useState(45000);
  const r = recommend(products, use, budget);
  const name = r ? pick(r.best, "name", locale) : "";
  return (
    <div className="flex h-full flex-col gap-6 p-6 md:p-9">
      <h2 className="text-3xl font-semibold leading-tight md:text-4xl">{t.pickTitle}</h2>
      <fieldset>
        <legend className="sr-only">{t.use}</legend>
        <div className="flex flex-wrap gap-2">
          {uses.map((u) => (
            <label key={u} className={cn("relative rounded-full px-5 py-2.5 transition-colors duration-300 has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-ring", use === u ? "bg-primary text-primary-foreground" : "bg-white text-foreground hover:bg-white/60")}>
              <input type="radio" name={`${id}use`} className="absolute inset-0 cursor-pointer appearance-none rounded-full outline-none" checked={use === u} onChange={() => setUse(u)} />
              {t[u]}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <div className="flex items-baseline justify-between">
          <label htmlFor={`${id}b`}>{t.budget}</label>
          <output htmlFor={`${id}b`} className="text-xl font-semibold tabular-nums"><bdi>{money(budget, locale)}</bdi></output>
        </div>
        <input id={`${id}b`} type="range" min={30000} max={80000} step={1000} value={budget} onChange={(e) => setBudget(Number(e.target.value))} aria-valuetext={money(budget, locale)} className="mt-3 h-8 w-full cursor-pointer accent-sea" />
        <p aria-hidden className="flex justify-between text-sm text-muted-foreground tabular-nums"><bdi>{money(30000, locale)}</bdi><bdi>{money(80000, locale)}</bdi></p>
      </div>
      {r && (
        <div className="flex flex-1 flex-col overflow-hidden rounded-xl bg-white" aria-live="polite">
          <div className="p-5 md:p-6">
            <p className="mb-1 text-sm font-medium text-sea">{r.overBudget ? t.closest : t.ourPick}</p>
            <p className="flex flex-wrap items-baseline justify-between gap-x-4 text-xl font-semibold"><span>{name}</span><Price price={r.best.price} was={r.best.compare_at_price} locale={locale} className="text-base" /></p>
            <p className="mt-1.5 leading-relaxed text-muted-foreground">{reason(r, use, budget, locale)}{!r.overBudget && ` ${r.best.price < budget ? t.underBudget.replace("{n}", money(budget - r.best.price, locale)) : t.onBudget}.`}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href={`/${locale}/product/${r.best.slug}`} className={buttonVariants({ size: "sm" })}>{t.seeProduct}</Link>
              <AskButton size="sm" variant="secondary" question={locale === "ar" ? `كلمني أكتر عن ${name}، هل يناسب ${t[use]}؟` : `Tell me more about the ${name}. Is it right for ${t[use].toLowerCase()}?`}>{t.askMore}</AskButton>
            </div>
          </div>
          <div className="relative aspect-[5/4] w-full flex-1 overflow-hidden bg-wall">
            <AnimatePresence initial={false}>
              <motion.div key={r.best.slug} className="absolute inset-0" initial={{ opacity: 0, scale: 1.06 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.45 }}>
                {r.best.image && <Image src={`/img/home/real-${r.best.slug}.webp`} alt="" fill sizes="(max-width: 1024px) 90vw, 600px" className="object-cover object-[50%_55%]" />}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      )}
    </div>
  );
}
