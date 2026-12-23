"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { pick, type Locale } from "@/lib/i18n";
import { fill, plural, shop } from "@/lib/i18n/shop";
import { money } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { CartLine, CartSummary } from "@/lib/cart/types";
import { addToCart, setCartQuantity, type CartResult } from "@/server/cart";
import { useAssistant } from "../assistant/provider";
import { Button, buttonVariants } from "../ui/button";
import { useCart } from "./cart-provider";
import { Coupon } from "./coupon";
import { OrderTotals } from "./order-totals";
import { Price } from "./price";
import { QuantityStepper } from "./quantity-stepper";

export function CartView({ locale, cart, freeGap }: { locale: Locale; cart: CartSummary; freeGap: number }) {
  const t = shop[locale].cart;
  const { setCount } = useCart();
  const assistant = useAssistant();
  const undo = useRef<HTMLButtonElement>(null);
  const [removed, setRemoved] = useState<{ variantId: string; quantity: number; name: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => { setCount(cart.count); }, [cart.count, setCount]);
  // The remove button disappears with its line, so focus moves to the way back.
  useEffect(() => { if (removed) undo.current?.focus(); }, [removed]);

  const run = (write: () => Promise<CartResult>, done?: () => void) => start(async () => {
    setError(null);
    const r = await write();
    if (r.ok) done?.();
    else {
      setError(r.error === "failed" ? t.failed : r.error === "limited_stock" ? fill(t.onlyAvailable, { n: r.available }) : shop[locale].product.outNow);
      if (r.error === "limited_stock") done?.();
    }
  });

  const remove = (l: CartLine) => run(() => setCartQuantity({ variantId: l.variant_id, quantity: 0 }), () => setRemoved({ variantId: l.variant_id, quantity: l.quantity, name: pick(l, "name", locale) }));

  const notices = (
    <>
      {removed && (
        <div role="status" className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-oak py-2 pe-2 ps-5 text-start">
          <p>{fill(t.removed, { name: removed.name })}</p>
          <Button ref={undo} variant="secondary" disabled={pending} onClick={() => run(() => addToCart({ variantId: removed.variantId, quantity: removed.quantity }), () => setRemoved(null))}>{t.undo}</Button>
        </div>
      )}
      {error && <p role="alert" className="mb-4 text-coral">{error}</p>}
    </>
  );

  if (!cart.lines.length) {
    return (
      <div className="mt-8">
        {notices}
        <div className="rounded-2xl bg-oak px-6 py-16 text-center md:py-28">
          <p className="text-3xl font-semibold md:text-4xl">{t.emptyTitle}</p>
          <p className="mx-auto mt-3 max-w-md text-lg leading-relaxed text-muted-foreground">{t.emptyText}</p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href={`/${locale}/shop`} className={buttonVariants({ size: "lg" })}>{t.browse}</Link>
            {assistant.enabled && <Button size="lg" variant="secondary" onClick={() => assistant.open(t.helpQuestion)}>{t.help}</Button>}
          </div>
        </div>
      </div>
    );
  }

  const blocked = cart.lines.some((l) => l.available < l.quantity);
  return (
    <div className="mt-8 grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-14">
      <div>
        {notices}
        <p className="mb-2 text-muted-foreground">{plural(cart.count, locale, t.items)}</p>
        <ul className={cn("divide-y border-y transition-opacity duration-300", pending && "opacity-60")} aria-busy={pending}>
          {cart.lines.map((l) => {
            const name = pick(l, "name", locale);
            const href = `/${locale}/product/${l.slug}?v=${encodeURIComponent(l.sku)}`;
            return (
              <li key={l.variant_id} className="flex gap-4 py-5 md:gap-6">
                <Link href={href} tabIndex={-1} aria-hidden="true" className="relative size-24 shrink-0 overflow-hidden rounded-lg bg-wall md:size-32">
                  {l.image && <Image src={l.image} alt="" fill sizes="128px" className="object-cover" />}
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
                    <div className="min-w-0">
                      <h2 className="text-lg font-semibold leading-snug"><Link href={href} className="underline-offset-4 hover:underline">{name}</Link></h2>
                      <p className="text-muted-foreground">{pick(l, "variant", locale)}</p>
                      <p className="mt-1 text-sm"><Price price={l.price} was={l.compare_at_price} locale={locale} />{l.quantity > 1 && <span className="text-muted-foreground"> {t.each}</span>}</p>
                    </div>
                    {/* With one unit on a phone this would repeat the price right beside it. */}
                    <bdi className={cn("text-lg font-semibold tabular-nums", l.quantity === 1 && "hidden md:block")}>{money(l.line_total, locale)}</bdi>
                  </div>
                  {l.available < l.quantity && (
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-coral">
                      <p>{l.available > 0 ? fill(t.onlyAvailable, { n: l.available }) : t.gone}</p>
                      {l.available > 0 && <Button size="md" variant="secondary" disabled={pending} onClick={() => run(() => setCartQuantity({ variantId: l.variant_id, quantity: l.available }))}>{fill(t.setTo, { n: l.available })}</Button>}
                    </div>
                  )}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {l.available > 0 && (
                      <QuantityStepper locale={locale} value={l.quantity} max={l.available} disabled={pending} label={fill(t.quantityOf, { name })}
                        onChange={(n) => run(() => setCartQuantity({ variantId: l.variant_id, quantity: Math.min(n, l.available) }))} />
                    )}
                    <Button variant="quiet" disabled={pending} onClick={() => remove(l)} aria-label={fill(t.removeOf, { name })} className="min-w-11 px-3 text-muted-foreground"><Trash2 aria-hidden /><span className="max-sm:sr-only">{t.remove}</span></Button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        <Link href={`/${locale}/shop`} className="mt-4 inline-flex min-h-11 items-center text-sea underline underline-offset-4">{t.keepShopping}</Link>
      </div>

      <section aria-labelledby="summary" className="rounded-2xl bg-muted p-6 md:p-8 lg:sticky lg:top-28">
        <h2 id="summary" className="mb-5 text-2xl font-semibold">{t.summary}</h2>
        <Coupon locale={locale} coupon={cart.coupon} />
        <div className="my-6 border-t" />
        <OrderTotals locale={locale} subtotal={cart.subtotal} discount={cart.discount} deliveryFee={cart.delivery_fee} total={cart.total} />
        <p className="mt-4 leading-relaxed text-sea">{freeGap > 0 ? fill(t.freeGap, { amount: money(freeGap, locale) }) : t.freeReached}</p>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{t.feeNote}</p>
        {blocked ? (
          <>
            <Button size="lg" className="mt-6 w-full" disabled>{t.checkout}</Button>
            <p className="mt-2 text-coral">{t.fixFirst}</p>
          </>
        ) : (
          <Link href={`/${locale}/checkout`} className={cn(buttonVariants({ size: "lg" }), "mt-6 w-full")}>{t.checkout}</Link>
        )}
      </section>
    </div>
  );
}
