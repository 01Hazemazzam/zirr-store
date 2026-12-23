"use client";

import { Minus, Plus } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { shop } from "@/lib/i18n/shop";

export function QuantityStepper({ locale, value, max, onChange, label, disabled }: { locale: Locale; value: number; max: number; onChange: (n: number) => void; label: string; disabled?: boolean }) {
  const t = shop[locale].product;
  const button = "inline-flex size-11 items-center justify-center rounded-full transition-colors duration-300 hover:bg-secondary disabled:pointer-events-none disabled:opacity-35";
  return (
    <div role="group" aria-label={label} className="inline-flex items-center rounded-full border border-input bg-white p-0.5">
      <button type="button" className={button} onClick={() => onChange(value - 1)} disabled={disabled || value <= 1} aria-label={t.less}><Minus aria-hidden className="size-4" /></button>
      <output aria-live="polite" className="min-w-9 text-center text-lg font-medium tabular-nums">{value}</output>
      <button type="button" className={button} onClick={() => onChange(value + 1)} disabled={disabled || value >= max} aria-label={t.more}><Plus aria-hidden className="size-4" /></button>
    </div>
  );
}
