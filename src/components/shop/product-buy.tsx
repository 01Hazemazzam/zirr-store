"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { Heart, MessageCircle } from "lucide-react";
import { pick, type Locale } from "@/lib/i18n";
import { fill, shop } from "@/lib/i18n/shop";
import { money } from "@/lib/format";
import { cn } from "@/lib/cn";
import { addToCart } from "@/server/cart";
import { toggleWishlist } from "@/server/wishlist";
import type { Variant } from "@/app/[locale]/(shop)/product/[slug]/data";
import { useAssistant } from "../assistant/provider";
import { Button } from "../ui/button";
import { useCart } from "./cart-provider";
import { Price } from "./price";
import { QuantityStepper } from "./quantity-stepper";

type Note = { text: string; cart: boolean; bad?: boolean } | null;
type Props = { locale: Locale; product: { id: string; name: string; tagline: string }; variants: Variant[]; initialSku: string; saved: boolean };

/** Is the main button above the screen, and is the footer not yet in view? */
function useScrolledPast(target: React.RefObject<HTMLElement | null>) {
  const [past, setPast] = useState(false);
  const [end, setEnd] = useState(false);
  useEffect(() => {
    const el = target.current;
    const footer = document.querySelector("footer");
    if (!el) return;
    // The margin counts everything below the screen as seen, so "not seen" can only mean above it.
    const button = new IntersectionObserver(([e]) => setPast(!e.isIntersecting), { rootMargin: "0px 0px 1000000px 0px" });
    button.observe(el);
    const bottom = new IntersectionObserver(([e]) => setEnd(e.isIntersecting));
    if (footer) bottom.observe(footer);
    return () => {
      button.disconnect();
      bottom.disconnect();
    };
  }, [target]);
  return past && !end;
}

export function ProductBuy({ locale, product, variants, initialSku, saved: initiallySaved }: Props) {
  const t = shop[locale].product;
  const router = useRouter();
  const path = usePathname();
  const assistant = useAssistant();
  const { setCount } = useCart();
  const group = useId();
  const actions = useRef<HTMLDivElement>(null);
  const [sku, setSku] = useState(initialSku);
  const [amount, setAmount] = useState(1);
  const [note, setNote] = useState<Note>(null);
  const [saved, setSaved] = useState(initiallySaved);
  const [adding, startAdd] = useTransition();
  const [saving, startSave] = useTransition();
  const bar = useScrolledPast(actions);

  const v = variants.find((x) => x.sku === sku) ?? variants[0];
  const max = Math.max(v.max, 1);
  const out = !v.in_stock;

  const choose = (next: string) => {
    setSku(next);
    setAmount(1);
    setNote(null);
    const q = new URLSearchParams(window.location.search);
    q.set("v", next);
    window.history.replaceState(null, "", `${path}?${q}`);
  };

  const add = (then?: "checkout") => startAdd(async () => {
    setNote(null);
    const r = await addToCart({ variantId: v.id, quantity: Math.min(amount, max) });
    if (r.ok) {
      setCount(r.count);
      if (then) router.push(`/${locale}/checkout`);
      else setNote(r.quantity >= 10 ? { text: t.maxed, cart: true } : { text: t.added, cart: true });
    } else if (r.error === "failed") {
      setNote({ text: t.failed, cart: false, bad: true });
    } else {
      setCount(r.count);
      setNote(r.error === "limited_stock" ? { text: fill(t.limited, { n: r.available }), cart: true, bad: true } : { text: t.outNow, cart: false, bad: true });
    }
  });

  const save = () => startSave(async () => {
    const r = await toggleWishlist(product.id);
    if (r.ok) setSaved(r.saved);
    else if (r.error === "sign_in") router.push(`/${locale}/account/login?next=${encodeURIComponent(`${path}?v=${encodeURIComponent(v.sku)}`)}`);
    else setNote({ text: r.error === "read_only" ? t.readOnly : t.failed, cart: false, bad: true });
  });

  const stock = out ? { text: t.out, tone: "text-muted-foreground", dot: "bg-input" }
    : v.is_low ? { text: v.max < 10 ? fill(t.onlyLeft, { n: v.max }) : t.low, tone: "text-coral", dot: "bg-coral" }
    : { text: t.inStock, tone: "text-leaf", dot: "bg-leaf" };

  const message = note && (
    <p className={cn("leading-relaxed", note.bad ? "text-coral" : "text-leaf")}>
      {note.text}
      {note.cart && <> <Link href={`/${locale}/cart`} className="inline-flex min-h-11 items-center font-medium text-sea underline underline-offset-4">{t.viewCart}</Link></>}
    </p>
  );

  return (
    <div className="min-w-0">
      <h1 className="text-4xl font-semibold leading-tight md:text-5xl md:leading-tight">{product.name}</h1>
      <p className="mt-3 text-lg leading-relaxed text-muted-foreground md:text-xl md:leading-relaxed">{product.tagline}</p>
      <p className="mt-5 text-3xl" aria-live="polite"><Price price={v.price} was={v.compare_at_price} locale={locale} /></p>
      <p className={cn("mt-2 flex items-center gap-2", stock.tone)} aria-live="polite"><span aria-hidden className={cn("size-2 rounded-full", stock.dot)} />{stock.text}</p>

      {variants.length > 1 && (
        <fieldset className="mt-7">
          <legend className="mb-3 font-medium">{t.versions}</legend>
          <div className="flex flex-wrap gap-2.5">
            {variants.map((x) => (
              <label key={x.sku} className={cn("relative flex min-h-14 flex-col justify-center rounded-lg border px-5 py-2.5 transition-colors duration-300 has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-ring", x.sku === v.sku ? "border-foreground bg-sea-soft shadow-[0_0_0_1px_var(--foreground)]" : "border-input hover:bg-secondary")}>
                <input type="radio" name={`${group}v`} value={x.sku} checked={x.sku === v.sku} onChange={() => choose(x.sku)} className="absolute inset-0 cursor-pointer appearance-none rounded-lg outline-none" />
                <span className="font-medium">{pick(x, "name", locale)}</span>
                <span className="text-sm text-muted-foreground"><bdi className="tabular-nums">{money(x.price, locale)}</bdi>{!x.in_stock && `, ${t.out}`}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {!out && (
        <div className="mt-7 flex items-center gap-4">
          <span aria-hidden className="font-medium">{t.quantity}</span>
          <QuantityStepper locale={locale} value={Math.min(amount, max)} max={max} onChange={setAmount} label={t.quantity} />
        </div>
      )}

      <div ref={actions} className="mt-6 grid gap-3 sm:grid-cols-2">
        <Button size="lg" onClick={() => add()} disabled={out || adding}>{out ? t.out : adding ? t.adding : t.add}</Button>
        {!out && <Button size="lg" variant="secondary" onClick={() => add("checkout")} disabled={adding}>{t.buy}</Button>}
      </div>
      <div role="status" className="mt-3 min-h-7">{message}</div>

      <div className="mt-2 flex flex-wrap gap-x-2 gap-y-1 border-t pt-4">
        <Button variant="quiet" onClick={save} disabled={saving} aria-pressed={saved} className="-ms-3">
          <Heart aria-hidden className={cn(saved && "fill-coral text-coral")} />
          {saved ? t.saved : t.save}
        </Button>
        {assistant.enabled && (
          <Button variant="quiet" onClick={() => assistant.open(fill(t.question, { name: product.name }))}>
            <MessageCircle aria-hidden />
            {t.ask}
          </Button>
        )}
      </div>
      <p className="mt-4 text-sm text-muted-foreground">{t.sku}: <bdi>{v.sku}</bdi></p>

      {bar && !out && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-white/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md md:hidden">
          {note && <div className="mb-2 text-sm">{message}</div>}
          <div className="flex items-center justify-between gap-3">
            <p className="min-w-0 leading-snug">
              <span className="block truncate text-sm">{product.name}</span>
              <Price price={v.price} was={v.compare_at_price} locale={locale} />
            </p>
            <Button size="lg" onClick={() => add()} disabled={adding} aria-label={`${t.add}, ${product.name}`}>{adding ? t.adding : t.add}</Button>
          </div>
        </div>
      )}
    </div>
  );
}
