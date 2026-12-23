import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { couponsText } from "@/lib/i18n/admin";
import { day, money, num } from "@/lib/format";
import { PageHeader, Panel } from "@/components/admin/page";
import { StatusBadge } from "@/components/admin/status";
import { CouponForm } from "@/components/admin/coupon-forms";
import { pageLocale, requireStaff } from "@/server/admin/guard";
import { getCoupon } from "@/server/admin/coupons-data";
import { toCairoLocal } from "@/server/admin/cairo";

type Props = { params: Promise<{ locale: string; id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: couponsText[await pageLocale(params)].editTitle };
}

export default async function EditCoupon({ params }: Props) {
  const locale = await pageLocale(params);
  const staff = await requireStaff(locale);
  const { id } = await params;
  const found = z.uuid().safeParse(id).success ? await getCoupon(id, staff.readOnly) : null;
  if (!found) notFound();
  const { coupon: c, orders } = found;
  const t = couponsText[locale];

  return (
    <>
      <PageHeader locale={locale} title={<bdi>{c.code}</bdi>} note={t.usedTimes.replace("{n}", num(c.used_count))} back={{ href: `/${locale}/admin/coupons`, label: t.title }} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <Panel title={t.editTitle}>
          <CouponForm locale={locale} readOnly={staff.readOnly} coupon={{ ...c, starts: c.starts_at ? toCairoLocal(c.starts_at) : "", ends: c.ends_at ? toCairoLocal(c.ends_at) : "" }} />
        </Panel>
        <Panel title={t.usage} flush>
          {orders.length === 0 ? (
            <p className="p-4 text-muted-foreground md:px-5">{t.noUsage}</p>
          ) : (
            <ul>
              {orders.map((o) => (
                <li key={o.id} className="border-b last:border-b-0">
                  <Link href={`/${locale}/admin/orders/${o.id}`} className="flex min-h-11 items-center justify-between gap-3 px-4 py-2 hover:bg-muted md:px-5">
                    <span><bdi className="font-medium text-sea">{o.number}</bdi><span className="block text-sm text-muted-foreground">{day(o.placed_at, locale)}</span></span>
                    <span className="text-end"><bdi className="block tabular-nums text-coral">-{money(o.discount, locale)}</bdi><StatusBadge status={o.status} locale={locale} /></span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
