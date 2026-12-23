import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { couponsText, form } from "@/lib/i18n/admin";
import { day, money, num } from "@/lib/format";
import { buttonVariants } from "@/components/ui/button";
import { Body, Head, Table, Td, Th, Tr } from "@/components/ui/table";
import { Badge, Empty, PageHeader, Panel, type Tone } from "@/components/admin/page";
import { CouponSwitch } from "@/components/admin/coupon-forms";
import { pageLocale, requireStaff } from "@/server/admin/guard";
import { listCoupons, type Coupon, type CouponState } from "@/server/admin/coupons-data";

type Props = { params: Promise<{ locale: string }> };
const tone: Record<CouponState, Tone> = { stateActive: "green", stateOff: "grey", stateExpired: "red", stateScheduled: "sea", stateUsedUp: "amber" };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: couponsText[await pageLocale(params)].title };
}

function validity(c: Coupon, l: Locale) {
  const t = couponsText[l];
  const parts = [c.starts_at && t.from.replace("{d}", day(c.starts_at, l)), c.ends_at && t.until.replace("{d}", day(c.ends_at, l))].filter(Boolean);
  return parts.join(" · ") || t.always;
}

export default async function Coupons({ params }: Props) {
  const locale = await pageLocale(params);
  const staff = await requireStaff(locale);
  const t = couponsText[locale];
  const rows = await listCoupons();
  const base = `/${locale}/admin/coupons`;
  const add = <Link href={`${base}/new`} className={buttonVariants()}><Plus aria-hidden />{t.add}</Link>;

  return (
    <>
      <PageHeader locale={locale} title={t.title} note={staff.readOnly ? form[locale].readOnly : t.deliveryNote}>{add}</PageHeader>
      <Panel flush>
        {rows.length === 0 ? (
          <Empty text={t.empty}>{add}</Empty>
        ) : (
          <Table>
            <Head><Th>{t.code}</Th><Th>{t.discount}</Th><Th>{t.window}</Th><Th>{t.used}</Th><Th>{t.state}</Th><Th><span className="sr-only">{t.turnOff}</span></Th></Head>
            <Body>
              {rows.map((c) => (
                <Tr key={c.id}>
                  <Td>
                    <Link href={`${base}/${c.id}`} className="inline-flex min-h-11 items-center font-semibold text-sea underline underline-offset-4"><bdi>{c.code}</bdi></Link>
                  </Td>
                  <Td wide className="max-md:order-3">
                    <span className="font-medium"><bdi>{c.type === "percent" ? `${num(c.value, 2)}%` : money(c.value, locale)}</bdi></span>
                    <span className="block text-sm text-muted-foreground">
                      {[c.min_order > 0 && t.min.replace("{n}", money(c.min_order, locale)), c.max_discount && t.cap.replace("{n}", money(c.max_discount, locale))].filter(Boolean).join(" · ")}
                    </span>
                  </Td>
                  <Td wide className="max-md:order-4 text-sm text-muted-foreground">{validity(c, locale)}</Td>
                  <Td label={t.used} className="max-md:order-5 tabular-nums"><bdi dir="ltr">{num(c.used_count)}{c.usage_limit ? ` / ${num(c.usage_limit)}` : ""}</bdi></Td>
                  <Td end className="max-md:order-2 md:text-start"><Badge tone={tone[c.state]}>{t[c.state]}</Badge></Td>
                  <Td end className="max-md:order-6 md:text-end"><CouponSwitch locale={locale} id={c.id} code={c.code} active={c.is_active} readOnly={staff.readOnly} /></Td>
                </Tr>
              ))}
            </Body>
          </Table>
        )}
      </Panel>
    </>
  );
}
