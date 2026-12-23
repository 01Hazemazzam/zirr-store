"use client";

import Image from "next/image";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { pick, type Locale } from "@/lib/i18n";
import { fill, plural, shop } from "@/lib/i18n/shop";
import { money } from "@/lib/format";
import { cn } from "@/lib/cn";
import { governorates } from "@/lib/governorates";
import type { CartSummary, DeliveryMethod } from "@/lib/cart/types";
import type { Delivery } from "@/lib/catalog/queries";
import { placeOrder, type CheckoutResult } from "@/server/checkout";
import { removeCoupon } from "@/server/cart";
import { Button, buttonVariants } from "../ui/button";
import { useCart } from "./cart-provider";
import { Coupon, couponMessage } from "./coupon";
import { Field } from "./field";
import { OrderTotals } from "./order-totals";

export type SavedAddress = { id: string; label: string; full_name: string; phone: string; governorate: string; city: string; street: string; notes: string };
export type Customer = { email: string; full_name: string; phone: string; addresses: SavedAddress[] };
type Props = { locale: Locale; carts: Record<DeliveryMethod, CartSummary>; delivery: Delivery; customer: Customer | null; idempotencyKey: string };

const order = ["full_name", "phone", "email", "governorate", "city", "street", "notes"] as const;
type Name = (typeof order)[number];
type Values = Record<Name, string>;

const fromAddress = (a: SavedAddress) => ({ full_name: a.full_name, phone: a.phone, governorate: a.governorate, city: a.city, street: a.street, notes: a.notes });
const radioRow = "relative flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors duration-300 has-checked:border-foreground has-checked:bg-sea-soft has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-ring";

export function CheckoutForm({ locale, carts, delivery, customer, idempotencyKey }: Props) {
  const t = shop[locale].checkout;
  const { setCount } = useCart();
  const form = useRef<HTMLFormElement>(null);
  const alert = useRef<HTMLDivElement>(null);
  // Fixed for the life of this page, so pressing twice or retrying cannot make two orders.
  const [key] = useState(idempotencyKey);
  const first = customer?.addresses[0];
  const [chosen, setChosen] = useState(first?.id ?? "new");
  const [values, setValues] = useState<Values>(() => ({
    full_name: customer?.full_name ?? "", phone: customer?.phone ?? "", email: customer?.email ?? "", governorate: "", city: "", street: "", notes: "",
    ...(first ? fromAddress(first) : {}),
  }));
  const [method, setMethod] = useState<DeliveryMethod>("standard");
  const [save, setSave] = useState(true);
  const [result, setResult] = useState<CheckoutResult | null>(null);
  const [pending, start] = useTransition();
  const cart = carts[method];
  const fields = result?.error === "invalid" && "fields" in result ? result.fields : {};

  useEffect(() => { setCount(carts.standard.count); }, [carts.standard.count, setCount]);
  useEffect(() => {
    if (!result) return;
    if (result.error === "invalid" && "fields" in result) {
      const name = order.find((n) => result.fields[n]);
      if (name) return form.current?.querySelector<HTMLElement>(`[name="${name}"]`)?.focus();
    }
    alert.current?.focus();
  }, [result]);

  if (!cart.lines.length) {
    return (
      <div className="mt-8 rounded-2xl bg-oak px-6 py-16 text-center md:py-28">
        {result && <p role="alert" className="mb-4 text-destructive">{t.errors.cart_empty}</p>}
        <p className="text-3xl font-semibold md:text-4xl">{shop[locale].cart.emptyTitle}</p>
        <p className="mx-auto mt-3 max-w-md text-lg leading-relaxed text-muted-foreground">{shop[locale].cart.emptyText}</p>
        <Link href={`/${locale}/shop`} className={cn(buttonVariants({ size: "lg" }), "mt-8")}>{shop[locale].cart.browse}</Link>
      </div>
    );
  }

  const set = (name: Name) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setValues((v) => ({ ...v, [name]: e.target.value }));
  const error = (name: Name) => {
    const k = fields[name];
    if (!k) return undefined;
    return t.errors[(k === "too_long" ? "too_long" : name) as Name | "too_long"];
  };
  const choose = (id: string) => {
    setChosen(id);
    const a = customer?.addresses.find((x) => x.id === id);
    setValues((v) => (a ? { ...v, ...fromAddress(a) } : { ...v, full_name: customer?.full_name ?? "", phone: customer?.phone ?? "", governorate: "", city: "", street: "", notes: "" }));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pending) return;
    start(async () => {
      try {
        // A success redirects to the order page, so only problems come back.
        const r = await placeOrder({ locale, idempotencyKey: key, expectedTotal: cart.total, method, payment: "cod", saveAddress: !!customer && chosen === "new" && save, ...values });
        if (r) setResult({ ...r });
      } catch (e) {
        unstable_rethrow(e);
        setResult({ ok: false, error: "failed" });
      }
    });
  };

  const blocked = cart.lines.some((l) => l.available < l.quantity);
  const problem = !result || result.error === "invalid" ? (result ? t.errors.invalid : null)
    : result.error.startsWith("coupon_") ? couponMessage(locale, result.error, "minOrder" in result ? result.minOrder : 0)
    : t.errors[result.error as "price_changed"] ?? t.errors.failed;
  const h2 = "text-2xl font-semibold md:text-3xl";
  const days = (d: [number, number]) => fill(t.days, { days: locale === "ar" ? `${d[0]} إلى ${d[1]}` : `${d[0]} to ${d[1]}` });

  return (
    <div className="mt-8 grid grid-cols-1 items-start gap-12 lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-16">
      <form id="checkout" ref={form} onSubmit={submit} noValidate className="flex flex-col gap-12">
        <section aria-labelledby="contact">
          <h2 id="contact" className={h2}>{t.contact}</h2>
          {!customer && <Link href={`/${locale}/account/login?next=/${locale}/checkout`} className="mt-1 inline-flex min-h-11 items-center text-sea underline underline-offset-4">{t.signIn}</Link>}
          {customer && customer.addresses.length > 0 && (
            <fieldset className="mt-5">
              <legend className="mb-2 font-medium">{t.saved}</legend>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {customer.addresses.map((a) => (
                  <label key={a.id} className={radioRow}>
                    <input type="radio" name="saved" checked={chosen === a.id} onChange={() => choose(a.id)} className="mt-1 size-5 shrink-0 accent-sea outline-none" />
                    <span className="min-w-0 leading-relaxed"><span className="block font-medium">{a.label || a.full_name}</span><span className="block text-muted-foreground">{a.street}{locale === "ar" ? "، " : ", "}{a.city}</span></span>
                  </label>
                ))}
                <label className={radioRow}>
                  <input type="radio" name="saved" checked={chosen === "new"} onChange={() => choose("new")} className="mt-1 size-5 shrink-0 accent-sea outline-none" />
                  <span className="font-medium">{t.newAddress}</span>
                </label>
              </div>
            </fieldset>
          )}
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <Field id="full_name" label={t.fullName} error={error("full_name")} className="sm:col-span-2">
              {(p) => <input {...p} name="full_name" autoComplete="name" value={values.full_name} onChange={set("full_name")} />}
            </Field>
            <Field id="phone" label={t.phone} hint={t.phoneHint} error={error("phone")}>
              {(p) => <input {...p} name="phone" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" value={values.phone} onChange={set("phone")} className={cn(p.className, "rtl:text-right")} />}
            </Field>
            <Field id="email" label={t.email} extra={t.optional} error={error("email")}>
              {(p) => <input {...p} name="email" type="email" inputMode="email" autoComplete="email" dir="ltr" value={values.email} onChange={set("email")} className={cn(p.className, "rtl:text-right")} />}
            </Field>
          </div>
        </section>

        <section aria-labelledby="address">
          <h2 id="address" className={h2}>{t.address}</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <Field id="governorate" label={t.governorate} error={error("governorate")}>
              {(p) => (
                <select {...p} name="governorate" autoComplete="address-level1" value={values.governorate} onChange={set("governorate")}>
                  <option value="" disabled>{t.choose}</option>
                  {governorates.map((g) => <option key={g.en} value={g.en}>{g[locale]}</option>)}
                </select>
              )}
            </Field>
            <Field id="city" label={t.city} error={error("city")}>
              {(p) => <input {...p} name="city" autoComplete="address-level2" value={values.city} onChange={set("city")} />}
            </Field>
            <Field id="street" label={t.street} error={error("street")} className="sm:col-span-2">
              {(p) => <input {...p} name="street" autoComplete="street-address" value={values.street} onChange={set("street")} />}
            </Field>
            <Field id="notes" label={t.notes} extra={t.optional} error={error("notes")} className="sm:col-span-2">
              {(p) => <textarea {...p} name="notes" rows={2} maxLength={240} value={values.notes} onChange={set("notes")} className={cn(p.className, "h-auto py-3")} />}
            </Field>
          </div>
          {customer && chosen === "new" && (
            <label className="mt-3 flex min-h-11 items-center gap-3">
              <input type="checkbox" checked={save} onChange={(e) => setSave(e.target.checked)} className="size-5 accent-sea" />
              {t.save}
            </label>
          )}
        </section>

        <fieldset>
          <legend className={cn(h2, "mb-5")}>{t.method}</legend>
          <div className="grid gap-2.5">
            {([["standard", delivery.standard_days], ["express", delivery.express_days]] as const).map(([m, d]) => (
              <label key={m} className={radioRow}>
                <input type="radio" name="method" value={m} checked={method === m} onChange={() => setMethod(m)} className="mt-1 size-5 shrink-0 accent-sea outline-none" />
                <span className="min-w-0 flex-1"><span className="block font-medium">{t[m]}</span><span className="block text-muted-foreground">{days(d)}</span></span>
                <span className="shrink-0 font-medium tabular-nums">{carts[m].delivery_fee > 0 ? <bdi>{money(carts[m].delivery_fee, locale)}</bdi> : shop[locale].totals.free}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className={cn(h2, "mb-5")}>{t.payment}</legend>
          <label className={radioRow}>
            <input type="radio" name="payment" value="cod" checked readOnly className="mt-1 size-5 shrink-0 accent-sea outline-none" />
            <span><span className="block font-medium">{t.cod}</span><span className="block text-muted-foreground">{t.codText}</span></span>
          </label>
          <p className="mt-3 text-muted-foreground">{t.noCards}</p>
        </fieldset>
      </form>

      <section aria-labelledby="review" className="rounded-2xl bg-muted p-5 md:p-8 lg:sticky lg:top-28">
        <div className="mb-3 flex items-center justify-between gap-4">
          <h2 id="review" className="text-2xl font-semibold">{t.summary}</h2>
          <Link href={`/${locale}/cart`} className="inline-flex min-h-11 items-center text-sea underline underline-offset-4">{t.edit}</Link>
        </div>
        <p className="sr-only">{plural(cart.count, locale, shop[locale].cart.items)}</p>
        <ul className="mb-5 flex max-h-72 flex-col gap-4 overflow-y-auto" tabIndex={cart.lines.length > 3 ? 0 : undefined}>
          {cart.lines.map((l) => (
            <li key={l.variant_id} className="flex gap-3">
              <span className="relative size-16 shrink-0 overflow-hidden rounded-md bg-wall">{l.image && <Image src={l.image} alt="" fill sizes="64px" className="object-cover" />}</span>
              <span className="min-w-0 flex-1 leading-snug">
                <span className="block font-medium">{pick(l, "name", locale)}</span>
                <span className="block text-sm text-muted-foreground">{pick(l, "variant", locale)}</span>
                <bdi dir="ltr" className="text-sm text-muted-foreground">× {l.quantity}</bdi>
                {l.available < l.quantity && <span className="block text-sm text-coral">{l.available > 0 ? fill(shop[locale].cart.onlyAvailable, { n: l.available }) : shop[locale].product.out}</span>}
              </span>
              <bdi className="shrink-0 tabular-nums">{money(l.line_total, locale)}</bdi>
            </li>
          ))}
        </ul>
        <Coupon locale={locale} coupon={cart.coupon} />
        <div className="my-5 border-t" />
        <OrderTotals locale={locale} subtotal={cart.subtotal} discount={cart.discount} deliveryFee={cart.delivery_fee} total={cart.total} />

        {problem && (
          <div ref={alert} role="alert" tabIndex={-1} className="mt-5 rounded-lg border border-destructive bg-white p-4 leading-relaxed text-destructive">
            <p>{problem}</p>
            {result?.error === "stock_changed" && "items" in result && (
              <ul className="mt-2 list-disc ps-5">
                {result.items.map((i) => <li key={i.variant_id}>{fill(i.available > 0 ? t.errors.stock_line : t.errors.stock_line_out, { name: pick(i, "name", locale), n: i.available })}</li>)}
              </ul>
            )}
            {result?.error.startsWith("coupon_") && cart.coupon && (
              <Button variant="secondary" className="mt-3 text-foreground" onClick={() => start(async () => { if ((await removeCoupon()).ok) setResult(null); })}>{shop[locale].cart.couponRemove}</Button>
            )}
          </div>
        )}
        <Button type="submit" form="checkout" size="lg" className="mt-5 w-full" disabled={pending || blocked} aria-busy={pending}>{pending ? t.placing : t.place}</Button>
        {blocked && <p className="mt-2 text-coral">{shop[locale].cart.fixFirst}</p>}
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{t.demo}</p>
      </section>
    </div>
  );
}
