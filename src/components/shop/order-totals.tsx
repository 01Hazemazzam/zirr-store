import type { Locale } from "@/lib/i18n";
import { shop } from "@/lib/i18n/shop";
import { money } from "@/lib/format";

type Props = { locale: Locale; subtotal: number; discount: number; deliveryFee: number; total: number; code?: string | null };

/** Shows figures the database worked out. Nothing is added up here. */
export function OrderTotals({ locale, subtotal, discount, deliveryFee, total, code }: Props) {
  const t = shop[locale].totals;
  const row = "flex items-baseline justify-between gap-4";
  return (
    <div>
      <dl className="flex flex-col gap-2.5 tabular-nums">
        <div className={row}><dt>{t.subtotal}</dt><dd><bdi>{money(subtotal, locale)}</bdi></dd></div>
        {discount > 0 && (
          <div className={`${row} text-coral`}><dt>{t.discount}{code && <> (<bdi>{code}</bdi>)</>}</dt><dd><bdi dir="ltr">−</bdi> <bdi>{money(discount, locale)}</bdi></dd></div>
        )}
        <div className={row}><dt>{t.delivery}</dt><dd>{deliveryFee > 0 ? <bdi>{money(deliveryFee, locale)}</bdi> : t.free}</dd></div>
        <div className={`${row} mt-2 border-t pt-4 text-2xl font-semibold`}><dt>{t.total}</dt><dd><bdi>{money(total, locale)}</bdi></dd></div>
      </dl>
      <p className="mt-2 text-sm text-muted-foreground">{t.vat}</p>
    </div>
  );
}
