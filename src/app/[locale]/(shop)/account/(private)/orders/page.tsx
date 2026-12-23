import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getOrders } from "@/components/account/data";
import { Empty, pageTitle } from "@/components/account/empty";
import { pageLocale, requireViewer } from "@/components/account/session";
import { day, money } from "@/lib/format";
import { isLocale, pick } from "@/lib/i18n";
import { account } from "@/lib/i18n/account";
import { orderStatus } from "@/lib/i18n/assistant";
import { fill } from "@/lib/i18n/shop";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: account[locale].orders.title, robots: { index: false } } : {};
}

export default async function OrdersPage({ params }: Props) {
  const locale = await pageLocale(params);
  const viewer = await requireViewer(locale, "/account/orders");
  const orders = await getOrders(viewer.id);
  const t = account[locale].orders;
  return (
    <>
      <h1 className={pageTitle}>{t.title}</h1>
      {!orders.length ? (
        <Empty title={t.emptyTitle} text={t.emptyText} href={`/${locale}/shop`} action={t.browse} />
      ) : (
        <ul className="mt-8 border-t">
          {orders.map((o) => (
            <li key={o.id} className="relative flex flex-col gap-4 border-b py-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <h2 className="text-xl font-semibold tabular-nums">
                  <Link href={`/${locale}/account/orders/${o.number}`} className="after:absolute after:inset-0 after:content-['']"><bdi dir="ltr">{o.number}</bdi></Link>
                </h2>
                <p className="text-muted-foreground">{day(o.placed_at, locale)}</p>
                <p className="mt-1 leading-relaxed">
                  {o.order_items.slice(0, 2).map((l) => pick(l, "name", locale)).join(locale === "ar" ? "، " : ", ")}
                  {o.order_items.length > 2 && ` ${fill(t.more, { n: o.order_items.length - 2 })}`}
                </p>
              </div>
              <div className="flex items-center justify-between gap-6 sm:justify-end">
                <div className="flex gap-2">
                  {o.order_items.slice(0, 3).map((l) => (
                    <span key={l.id} className="relative size-16 overflow-hidden rounded-md bg-wall">{l.image && <Image src={l.image} alt="" fill sizes="64px" className="object-cover" />}</span>
                  ))}
                </div>
                <div className="text-end sm:min-w-36">
                  <p className="font-semibold tabular-nums"><bdi>{money(o.total, locale)}</bdi></p>
                  <p className={o.status === "cancelled" || o.status === "refunded" ? "text-coral" : "text-leaf"}>{orderStatus[locale][o.status]}</p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
