import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/account/action-button";
import { getOrder } from "@/components/account/data";
import { pageTitle } from "@/components/account/empty";
import { pageLocale, requireViewer } from "@/components/account/session";
import { OrderTotals } from "@/components/shop/order-totals";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { dateTime, day, money } from "@/lib/format";
import { governorateName } from "@/lib/governorates";
import { isLocale, pick } from "@/lib/i18n";
import { account } from "@/lib/i18n/account";
import { orderStatus } from "@/lib/i18n/assistant";
import { fill, shop } from "@/lib/i18n/shop";
import { cancelOrder } from "@/server/account";

type Props = { params: Promise<{ locale: string; number: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, number } = await params;
  return isLocale(locale) && /^ZR-\d{1,12}$/.test(number) ? { title: fill(account[locale].orders.order, { number }), robots: { index: false } } : {};
}

const flow = ["pending", "confirmed", "processing", "shipped", "delivered"] as const;

export default async function AccountOrderPage({ params }: Props) {
  const locale = await pageLocale(params);
  const { number } = await params;
  const viewer = await requireViewer(locale, `/account/orders/${encodeURIComponent(number)}`);
  const o = await getOrder(viewer.id, number);
  if (!o) notFound();
  const t = account[locale].orders;
  const s = shop[locale].order;
  const status = orderStatus[locale];

  const events = [...o.order_events].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const stopped = o.status === "cancelled" || o.status === "refunded";
  const steps = [
    ...events.map((e) => ({ status: e.to_status, at: e.created_at as string | null })),
    ...(stopped ? [] : flow.slice(flow.indexOf(o.status as (typeof flow)[number]) + 1).map((x) => ({ status: x, at: null }))),
  ];
  const payment = [o.payments].flat()[0]?.status ?? "pending";
  const paymentText = { pending: s.codPending, collected: s.codCollected, void: s.codVoid, refunded: s.codRefunded }[payment];
  const cancellable = o.status === "pending" || o.status === "confirmed";
  const heading = "text-2xl font-semibold md:text-3xl";

  return (
    <>
      <h1 className={cn(pageTitle, "tabular-nums")}>{fill(t.order, { number: "" })}<bdi dir="ltr">{o.number}</bdi></h1>
      <p className="mt-2 text-lg">
        <span className={cn("font-semibold", stopped ? "text-coral" : "text-leaf")}>{status[o.status]}</span>
        <span className="text-muted-foreground"> · {fill(s.placedOn, { date: day(o.placed_at, locale) })}</span>
      </p>

      <div className="mt-10 grid grid-cols-1 gap-14 lg:grid-cols-2 lg:gap-20">
        <div className="flex flex-col gap-14">
          <section aria-labelledby="progress">
            <h2 id="progress" className={heading}>{s.progress}</h2>
            <ol className="mt-6">
              {steps.map((x, i) => (
                <li key={x.status} aria-current={x.status === o.status ? "step" : undefined} className="relative flex gap-4 pb-6 last:pb-0">
                  {i < steps.length - 1 && <span aria-hidden className={cn("absolute bottom-0 start-[0.55rem] top-6 w-0.5", steps[i + 1].at ? "bg-sea" : "bg-border")} />}
                  <span aria-hidden className={cn("mt-1 size-5 shrink-0 rounded-full border-2", !x.at ? "border-input bg-white" : x.status === "cancelled" || x.status === "refunded" ? "border-coral bg-coral" : "border-sea bg-sea")} />
                  <span>
                    <span className={cn("block text-lg leading-snug", x.status === o.status ? "font-semibold" : !x.at && "text-muted-foreground")}>{status[x.status]}</span>
                    {x.at && <span className="block text-muted-foreground">{dateTime(x.at, locale)}</span>}
                  </span>
                </li>
              ))}
            </ol>
          </section>
          <section className="grid gap-8 sm:grid-cols-2">
            <div>
              <h2 className="text-xl font-semibold">{s.address}</h2>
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
              <h2 className="text-xl font-semibold">{s.delivery}</h2>
              <p className="mt-2 leading-relaxed">{shop[locale].checkout[o.delivery_method]}</p>
              <h2 className="mt-6 text-xl font-semibold">{s.payment}</h2>
              <p className="mt-2 leading-relaxed">{paymentText}</p>
            </div>
          </section>
          {cancellable && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t pt-6">
              <ActionButton locale={locale} action={cancelOrder.bind(null, o.id)} disabled={viewer.role === "demo_admin"} confirm={{ title: t.cancelTitle, text: t.cancelText, yes: t.cancelConfirm, no: t.cancelKeep }}>{t.cancel}</ActionButton>
              <p className="text-muted-foreground">{t.cancelHint}</p>
            </div>
          )}
        </div>

        <section aria-labelledby="items" className="self-start rounded-2xl bg-muted p-5 md:p-8">
          <h2 id="items" className={heading}>{s.items}</h2>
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
          <Link href={`/${locale}/account/orders`} className={cn(buttonVariants({ variant: "secondary", size: "lg" }), "mt-6 w-full")}>{t.back}</Link>
        </section>
      </div>
    </>
  );
}
