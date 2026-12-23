"use client";

import { useId, useRef, useState, useTransition } from "react";
import type { Locale } from "@/lib/i18n";
import { fill, shop } from "@/lib/i18n/shop";
import { money } from "@/lib/format";
import type { CartSummary } from "@/lib/cart/types";
import { applyCoupon, removeCoupon } from "@/server/cart";
import { Button } from "../ui/button";

export function couponMessage(locale: Locale, error: string, minOrder?: number) {
  const t = shop[locale].coupon;
  const text = t[error as keyof typeof t] ?? t.failed;
  return fill(text, { amount: money(minOrder ?? 0, locale) });
}

/** The applied code with a way to remove it, or the field to type one. */
export function Coupon({ locale, coupon }: { locale: Locale; coupon: CartSummary["coupon"] }) {
  const t = shop[locale].cart;
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const remove = () => start(async () => {
    const r = await removeCoupon();
    setError(r.ok ? null : couponMessage(locale, r.error));
  });

  if (coupon) {
    // A code that stopped qualifying stays on the cart until it is removed, so say why it gives nothing.
    const problem = coupon.ok === false ? couponMessage(locale, coupon.error ?? "failed", coupon.min_order) : error;
    return (
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className={coupon.ok === false ? undefined : "text-leaf"}>{coupon.ok === false ? <bdi className="font-medium">{coupon.code}</bdi> : fill(t.couponApplied, { code: coupon.code })}</p>
          <Button variant="quiet" onClick={remove} disabled={pending} className="-mx-5 underline underline-offset-4">{t.couponRemove}</Button>
        </div>
        {problem && <p role="alert" className="text-coral">{problem}</p>}
      </div>
    );
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await applyCoupon({ code });
          if (r.ok) { setError(null); setCode(""); }
          else { setError(couponMessage(locale, r.error, r.minOrder)); input.current?.focus(); }
        });
      }}
    >
      <label htmlFor={id} className="mb-1.5 block font-medium">{t.couponLabel}</label>
      <div className="flex gap-2">
        <input id={id} ref={input} name="coupon" value={code} onChange={(e) => setCode(e.target.value)} maxLength={24} autoComplete="off" autoCapitalize="characters" spellCheck={false} dir="ltr"
          aria-invalid={!!error} aria-describedby={error ? `${id}e` : undefined}
          className="h-11 min-w-0 flex-1 rounded-full border border-input bg-white px-4 uppercase rtl:text-right aria-invalid:border-destructive" />
        <Button type="submit" variant="secondary" disabled={pending}>{t.couponApply}</Button>
      </div>
      {error && <p id={`${id}e`} role="alert" className="mt-2 text-coral">{error}</p>}
    </form>
  );
}
