import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale, pick } from "@/lib/i18n";
import { orderStatus } from "@/lib/i18n/assistant";
import { fill, shop } from "@/lib/i18n/shop";
import { dateTime, day, money } from "@/lib/format";
import { governorateName } from "@/lib/governorates";
import { systemDb } from "@/lib/supabase/admin";
import { getViewer } from "@/lib/supabase/server";
import { id } from "@/lib/validation";
import { cn } from "@/lib/cn";
import { buttonVariants } from "@/components/ui/button";
import { OrderActions } from "@/components/shop/order-actions";
import { OrderTotals } from "@/components/shop/order-totals";

type Props = { params: Promise<{ locale: string; token: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: shop[locale].order.title, robots: { index: false, follow: false } } : {};
}

const flow = ["pending", "confirmed", "processing", "shipped", "delivered"] as const;

/** The private token is the only key, so nothing staff wrote (notes, who changed it) is selected. */
async function findOrder(token: string) {
  const { data, error } = await systemDb()
    .from("orders")
    .select("number, user_id, status, placed_at, contact_name, phone, email, governorate, city, street, address_notes, delivery_method, subtotal, discount, delivery_fee, total, coupon_code, order_items(id, name_ar, name_en, variant_ar, variant_en, image, quantity, line_total), payments(status), order_events(to_status, created_at)")
    .eq("access_token", token)
    .maybeSingle();
  if (error) throw new Error(`order: ${error.message}`);
  return data;
}

export default async function OrderPage({ params }: Props) {
  const { locale, token } = await params;
  if (!isLocale(locale) || !id.safeParse(token).success) notFound();
  const [o, viewer] = await Promise.all([findOrder(token), getViewer()]);
  if (!o) notFound();
  const t = shop[locale].order;
  const status = orderStatus[locale];

  const events = [...o.order_events].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const stopped = o.status === "cancelled" || o.status === "refunded";
  const steps = [
    ...events.map((e) => ({ status: e.to_status, at: e.created_at as string | null })),
    ...(stopped ? [] : flow.slice(flow.indexOf(o.status as (typeof flow)[number]) + 1).map((s) => ({ status: s, at: null }))),
  ];
  const payment = [o.payments].flat()[0]?.status ?? "pending";
  const paymentText = { pending: t.codPending, collected: t.codCollected, void: t.codVoid, refunded: t.codRefunded }[payment];
  const title = o.status === "cancelled" ? t.cancelled : o.status === "refunded" ? t.refunded : fill(t.thanks, { name: o.contact_name.split(/\s+/)[0] });
  const heading = "text-2xl font-semibold md:text-3xl";

  return (
    <div className="wrap pb-24 pt-28 md:pb-32 md:pt-36">
      <div className="rounded-2xl bg-oak p-6 md:p-12">
        <h1 className="max-w-3xl text-4xl font-semibold leading-tight md:text-6xl md:leading-tight">{title}</h1>
        <p className="mt-6 text-lg">{t.number}</p>
        <p className="text-3xl font-semibold tabular-nums md:text-4xl"><bdi dir="ltr">{o.number}</bdi></p>
        <p className="mt-1 text-muted-foreground">{fill(t.placedOn, { date: day(o.placed_at, locale) })}</p>
        <p className="mt-6 max-w-xl leading-relaxed">{t.keep}</p>
        <OrderActions locale={locale} />
      </div>

      <div className="mt-14 grid grid-cols-1 gap-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-20">
        <div className="flex flex-col gap-14">
          <section aria-labelledby="progress">
            <h2 id="progress" className={heading}>{t.progress}</h2>
            <ol className="mt-6">
              {steps.map((s, i) => (
                <li key={s.status} aria-current={s.status === o.status ? "step" : undefined} className="relative flex gap-4 pb-6 last:pb-0">
                  {i < steps.length - 1 && <span aria-hidden className={cn("absolute bottom-0 start-[0.55rem] top-6 w-0.5", steps[i + 1].at ? "bg-sea" : "bg-border")} />}
                  <span aria-hidden className={cn("mt-1 size-5 shrink-0 rounded-full border-2", !s.at ? "border-input bg-white" : s.status === "cancelled" || s.status === "refunded" ? "border-coral bg-coral" : "border-sea bg-sea")} />
                  <span>
                    <span className={cn("block text-lg leading-snug", s.status === o.status ? "font-semibold" : !s.at && "text-muted-foreground")}>{status[s.status]}</span>
                    {s.at && <span className="block text-muted-foreground">{dateTime(s.at, locale)}</span>}
                  </span>
                </li>
              ))}
            </ol>
          </section>
          {!stopped && o.status !== "delivered" && (
            <section aria-labelledby="next">
              <h2 id="next" className={heading}>{t.next}</h2>
              <p className="mt-4 max-w-prose text-lg leading-relaxed">{t.nextText}</p>
            </section>
          )}
          <section className="grid gap-8 sm:grid-cols-2">
            <div>
              <h2 className="text-xl font-semibold">{t.address}</h2>
              <p className="mt-2 leading-relaxed">
                {o.contact_name}<br />
                <bdi dir="ltr">{o.phone}</bdi><br />
                {o.email && <><bdi dir="ltr" className="break-all">{o.email}</bdi><br /></>}
                <span dir="auto">{o.street}</span><br />
                <span dir="auto">{o.city}</span>{locale === "ar" ? "، " : ", "}{governorateName(o.governorate, locale)}
                {o.address_notes && <><br /><span dir="auto" className="text-muted-foreground">{o.address_notes}</span></>}
              </p>
            </div>
            <div>
              <h2 className="text-xl font-semibold">{t.delivery}</h2>
              <p className="mt-2 leading-relaxed">{shop[locale].checkout[o.delivery_method]}</p>
              <h2 className="mt-6 text-xl font-semibold">{t.payment}</h2>
              <p className="mt-2 leading-relaxed">{paymentText}</p>
            </div>
          </section>
        </div>

        <section aria-labelledby="items" className="self-start rounded-2xl bg-muted p-5 md:p-8">
          <h2 id="items" className={heading}>{t.items}</h2>
          <ul className="my-6 flex flex-col gap-4">
            {o.order_items.map((l) => (
              <li key={l.id} className="flex gap-3">
                <span className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-wall">{l.image && <Image src={l.image} alt="" fill sizes="80px" className="object-cover" />}</span>
                <span className="min-w-0 flex-1 leading-snug">
                  <span className="block font-medium">{pick(l, "name", locale)}</span>
                  <span className="block text-muted-foreground">{pick(l, "variant", locale)}</span>
                  <bdi dir="ltr" className="text-muted-foreground">× {l.quantity}</bdi>
                </span>
                <bdi className="shrink-0 tabular-nums">{money(l.line_total ?? 0, locale)}</bdi>
              </li>
            ))}
          </ul>
          <div className="border-t pt-5">
            <OrderTotals locale={locale} subtotal={o.subtotal} discount={o.discount} deliveryFee={o.delivery_fee} total={o.total} code={o.coupon_code} />
          </div>
          <div className="mt-6 flex flex-col gap-3">
            {viewer && viewer.id === o.user_id && <Link href={`/${locale}/account/orders/${o.number}`} className={buttonVariants({ variant: "secondary", size: "lg" })}>{t.account}</Link>}
            <Link href={`/${locale}/shop`} className={buttonVariants({ size: "lg" })}>{t.shop}</Link>
          </div>
        </section>
      </div>
    </div>
  );
}
