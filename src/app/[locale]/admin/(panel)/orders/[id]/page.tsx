import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { z } from "zod";
import { pick, type Locale } from "@/lib/i18n";
import type { Database } from "@/lib/database.types";
import { ordersText } from "@/lib/i18n/admin";
import { orderStatus } from "@/lib/i18n/assistant";
import { dateTime, money, num } from "@/lib/format";
import { governorateName } from "@/lib/governorates";
import { Badge, PageHeader, Panel } from "@/components/admin/page";
import { OrderSteps } from "@/components/admin/order-steps";
import { StatusBadge } from "@/components/admin/status";
import { Body, Head, Table, Td, Th, Tr } from "@/components/ui/table";
import { pageLocale, requireStaff } from "@/server/admin/guard";
import { getOrder } from "@/server/admin/orders-data";

type Props = { params: Promise<{ locale: string; id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: ordersText[await pageLocale(params)].order };
}

function Line({ label, children, strong }: { label: React.ReactNode; children: React.ReactNode; strong?: boolean }) {
  return (
    <div className={strong ? "flex justify-between gap-4 border-t pt-2 text-lg font-semibold" : "flex justify-between gap-4"}>
      <dt className={strong ? "" : "text-muted-foreground"}>{label}</dt>
      <dd className="text-end tabular-nums">{children}</dd>
    </div>
  );
}

const price = (v: number, l: Locale) => <bdi>{money(v, l)}</bdi>;

export default async function Order({ params }: Props) {
  const locale = await pageLocale(params);
  const staff = await requireStaff(locale);
  const { id } = await params;
  const found = z.uuid().safeParse(id).success ? await getOrder(staff, id) : null;
  if (!found) notFound();
  const { order: o, next, names, others } = found;
  const t = ordersText[locale];
  const payment = Array.isArray(o.payments) ? o.payments[0] : o.payments;
  const refund = Array.isArray(o.refunds) ? o.refunds[0] : o.refunds;

  return (
    <>
      <PageHeader locale={locale} back={{ href: `/${locale}/admin/orders`, label: t.title }} title={<bdi>{o.number}</bdi>} note={dateTime(o.placed_at, locale)}>
        {!staff.readOnly && o.is_demo && <Badge>{t.demoOrder}</Badge>}
        <StatusBadge status={o.status} locale={locale} />
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <div className="flex min-w-0 flex-col gap-4">
          <Panel title={t.nextStep}>
            <OrderSteps locale={locale} orderId={o.id} number={o.number} status={o.status} next={next} readOnly={staff.readOnly} />
          </Panel>

          <Panel title={t.items} flush>
            <Table>
              <Head><Th>{t.item}</Th><Th>{t.price}</Th><Th>{t.qty}</Th><Th className="text-end">{t.lineTotal}</Th></Head>
              <Body>
                {o.order_items.map((i) => (
                  <Tr key={i.id} className="max-md:grid-cols-3">
                    <Td wide className="max-md:col-span-3">
                      <div className="flex items-center gap-3">
                        <span className="relative size-12 shrink-0 overflow-hidden rounded-md bg-muted">{i.image && <Image src={i.image} alt="" fill sizes="48px" unoptimized={i.image.startsWith("http")} className="object-cover" />}</span>
                        <span className="min-w-0">
                          <span className="block font-medium">{pick(i, "name", locale)}</span>
                          <span className="block text-sm text-muted-foreground">{pick(i, "variant", locale)} <span className="ms-1"><bdi>{i.sku}</bdi></span></span>
                        </span>
                      </div>
                    </Td>
                    <Td label={t.price} className="tabular-nums">{price(i.unit_price, locale)}</Td>
                    <Td label={t.qty} className="tabular-nums">{num(i.quantity)}</Td>
                    <Td label={t.lineTotal} end className="font-medium tabular-nums">{price(i.line_total ?? 0, locale)}</Td>
                  </Tr>
                ))}
              </Body>
            </Table>
            <div className="border-t p-4 md:px-5"><dl className="ms-auto flex max-w-sm flex-col gap-1.5">
              <Line label={t.subtotal}>{price(o.subtotal, locale)}</Line>
              {o.discount > 0 && <Line label={<>{t.discount} {o.coupon_code && <bdi className="font-medium">{o.coupon_code}</bdi>}</>}><span className="text-coral"><bdi>-{money(o.discount, locale)}</bdi></span></Line>}
              <Line label={`${t.delivery} (${t[o.delivery_method]})`}>{o.delivery_fee > 0 ? price(o.delivery_fee, locale) : t.free}</Line>
              <Line label={t.total} strong>{price(o.total, locale)}</Line>
            </dl></div>
          </Panel>

          <Panel title={t.timeline}>
            <ol className="flex flex-col">
              {o.order_events.map((e, i) => {
                const byCustomer = (e.actor && e.actor === o.user_id) || e.note === "customer";
                const who = byCustomer ? t.byCustomer : e.actor ? (names.get(e.actor) ?? t.byStaff) : null;
                return (
                  <li key={e.id} className="relative ps-6 pb-4 last:pb-0">
                    <span aria-hidden className={`absolute start-0 top-1.5 size-2.5 rounded-full ${i === o.order_events.length - 1 ? "bg-sea" : "bg-input"}`} />
                    {i < o.order_events.length - 1 && <span aria-hidden className="absolute start-[0.28rem] top-5 bottom-0 w-px bg-border" />}
                    <p className="font-medium">{orderStatus[locale][e.to_status]}</p>
                    <p className="text-sm text-muted-foreground">{dateTime(e.created_at, locale)}{who && <> · <bdi>{who}</bdi></>}</p>
                    {e.note && e.note !== "customer" && <p className="mt-0.5 text-[0.95rem] break-words"><bdi>{e.note}</bdi></p>}
                  </li>
                );
              })}
            </ol>
          </Panel>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <Panel title={t.contact}>
            <p className="font-medium break-words">{o.contact_name}</p>
            <p><a href={`tel:${o.phone}`} className="inline-flex min-h-11 items-center text-sea underline underline-offset-4"><bdi dir="ltr">{o.phone}</bdi></a></p>
            {o.email && <p className="break-all"><a href={`mailto:${o.email}`} className="text-sea underline underline-offset-4">{o.email}</a></p>}
            <p className="mt-2 text-sm text-muted-foreground">{o.user_id ? t.account : t.guest}</p>
            <p className="text-sm text-muted-foreground">{others.total ? t.history.replace("{n}", num(others.total)).replace("{c}", num(others.cancelled)) : t.firstOrder}</p>
          </Panel>
          <Panel title={t.address}>
            <address className="not-italic break-words">
              <p><bdi>{o.street}</bdi></p>
              <p><bdi>{o.city}</bdi></p>
              <p>{governorateName(o.governorate, locale)}</p>
            </address>
            {o.address_notes && <p className="mt-3 text-sm"><span className="text-muted-foreground">{t.addressNotes}: </span><bdi>{o.address_notes}</bdi></p>}
          </Panel>
          <Panel title={t.payment}>
            <dl className="flex flex-col gap-1.5">
              <Line label={t.cod}>{t[`pay_${(payment?.status ?? "pending") as Database["public"]["Enums"]["payment_status"]}`]}</Line>
              {refund && <Line label={t.refunded}>{price(refund.amount, locale)}</Line>}
              {refund && <p className="text-sm text-muted-foreground">{refund.restocked ? t.restocked : t.notRestocked}</p>}
            </dl>
          </Panel>
        </div>
      </div>
    </>
  );
}
