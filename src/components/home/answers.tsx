"use client";

import Image from "next/image";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { Locale } from "@/lib/i18n";
import { home } from "@/lib/i18n/home";
import { AskButton } from "./ask-button";
import { Arrows } from "./rail";

export type Answer = { question: string; answer: string; images: string[] };

/** Replaces the usual testimonials: real questions with answers computed from the catalog. */
export function Answers({ items, locale }: { items: Answer[]; locale: Locale }) {
  const [i, setI] = useState(0);
  const a = items[i];
  const t = home[locale];
  return (
    <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.15fr] lg:gap-20">
      <div className="relative mx-auto aspect-[5/4] w-full max-w-xl" aria-hidden="true">
        <AnimatePresence initial={false}>
          {a.images.map((src, k) => (
            <motion.div key={`${i}-${src}`} className="absolute aspect-square overflow-hidden rounded-xl bg-wall shadow-[0_30px_60px_-30px_rgb(16_32_43/0.45)]" style={k === 0 ? { insetInlineStart: 0, top: 0, width: "68%" } : { insetInlineEnd: 0, bottom: 0, width: "50%" }} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.6, delay: k * 0.08, ease: [0.22, 1, 0.36, 1] }}>
              <Image src={src} alt="" fill sizes="(max-width: 1024px) 68vw, 380px" className="object-cover" />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      <div>
        <h2 className="text-lg text-muted-foreground">{t.answersTitle}</h2>
        <div className="mt-5 sm:min-h-[15rem]" aria-live="polite">
          <p className="text-3xl font-semibold leading-snug md:text-5xl md:leading-tight">{a.question}</p>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground md:text-xl md:leading-relaxed">{a.answer}</p>
        </div>
        <div className="mt-7 flex flex-wrap items-center gap-4">
          <AskButton size="lg" className="max-sm:w-full" question={a.question}>{t.askMore}</AskButton>
          <span className="flex items-center gap-3 max-sm:w-full max-sm:justify-between sm:ms-auto"><bdi className="text-muted-foreground tabular-nums">{i + 1} / {items.length}</bdi><Arrows locale={locale} onMove={(s) => setI((i + s + items.length) % items.length)} /></span>
        </div>
      </div>
    </div>
  );
}
