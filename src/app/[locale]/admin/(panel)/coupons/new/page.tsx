import type { Metadata } from "next";
import { couponsText } from "@/lib/i18n/admin";
import { PageHeader, Panel } from "@/components/admin/page";
import { CouponForm } from "@/components/admin/coupon-forms";
import { pageLocale, requireStaff } from "@/server/admin/guard";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: couponsText[await pageLocale(params)].newTitle };
}

export default async function NewCoupon({ params }: Props) {
  const locale = await pageLocale(params);
  const staff = await requireStaff(locale);
  const t = couponsText[locale];
  return (
    <div className="max-w-2xl">
      <PageHeader locale={locale} title={t.newTitle} note={t.deliveryNote} back={{ href: `/${locale}/admin/coupons`, label: t.title }} />
      <Panel>
        <CouponForm locale={locale} readOnly={staff.readOnly} coupon={{ id: null, code: "", type: "percent", value: null, max_discount: null, min_order: 0, starts: "", ends: "", usage_limit: null, per_customer_limit: 1, is_active: true }} />
      </Panel>
    </div>
  );
}
