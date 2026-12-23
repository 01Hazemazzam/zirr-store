import { governorateName } from "@/lib/governorates";
import { analytics } from "@/lib/i18n/analytics";
import { money, num } from "@/lib/format";
import { readPeriod } from "@/lib/analytics/period";
import { getReport } from "@/lib/analytics/queries";
import { toSeries } from "@/lib/analytics/series";
import type { Scope } from "@/lib/analytics/types";
import { PageHeader, Panel } from "@/components/admin/page";
import { Breakdown } from "@/components/analytics/breakdown";
import { Metric, MetricGrid } from "@/components/analytics/metric";
import { PeriodBar } from "@/components/analytics/period-bar";
import { Stock } from "@/components/analytics/stock";
import { TrendChart } from "@/components/analytics/trend-chart";
import { pageLocale, requireStaff } from "@/server/admin/guard";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props) {
  return { title: analytics[await pageLocale(params)].analyticsTitle };
}

export default async function AnalyticsPage({ params, searchParams }: Props) {
  const locale = await pageLocale(params);
  const staff = await requireStaff(locale);
  const q = await searchParams;
  const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
  const period = readPeriod({ p: one(q.p), from: one(q.from), to: one(q.to) });
  const scope: Scope = staff.readOnly ? "demo" : one(q.scope) === "real" ? "real" : one(q.scope) === "demo" ? "demo" : "all";
  const r = await getReport(period, scope);
  const { current: c, previous, previous_complete } = r.overview;
  const p = previous_complete ? previous : null;
  const t = analytics[locale];
  const m = (v: number) => money(Math.round(v), locale), n = (v: number) => num(v), pct = (v: number) => `${num(v)}%`;
  const k = r.customers;
  const buckets: [string, number][] = [[t.oneOrder, k.one_order], [t.twoThree, k.two_three], [t.fourPlus, k.four_plus]];
  return (
    <>
      <PageHeader locale={locale} title={t.analyticsTitle} />
      <PeriodBar locale={locale} base={`/${locale}/admin/analytics`} period={period} scope={scope} overview={r.overview} canChooseScope={!staff.readOnly} />
      <div className="flex flex-col gap-4 md:gap-6">
        <MetricGrid className="grid-cols-2 lg:grid-cols-4">
          <Metric locale={locale} label={t.netRevenue} value={c.net_revenue} previous={p?.net_revenue} show={m} />
          <Metric locale={locale} label={t.grossProfit} value={c.gross_profit} previous={p?.gross_profit} show={m} note={c.gross_margin_pct === null ? undefined : `${t.margin}: ${pct(c.gross_margin_pct)}`} />
          <Metric locale={locale} label={t.placedValue} value={c.placed_value} previous={p?.placed_value} show={m} />
          <Metric locale={locale} label={t.orders} value={c.orders} previous={p?.orders} show={n} />
          <Metric locale={locale} label={t.aov} value={c.aov} previous={p?.aov} show={m} />
          <Metric locale={locale} label={t.units} value={c.units} previous={p?.units} show={n} />
          <Metric locale={locale} label={t.customers} value={c.customers} previous={p?.customers} show={n} note={`${t.newCustomers} ${n(c.new_customers)}, ${t.returning} ${n(c.returning_customers)}`} />
          <Metric locale={locale} label={t.refusal} value={c.refusal_rate_pct} show={pct} note={`${n(c.refused_after_shipping)} / ${n(c.shipped)}`} />
        </MetricGrid>
        {c.lines_without_cost > 0 && <p className="text-[0.95rem] text-muted-foreground">{t.missingCost.replace("{n}", n(c.lines_without_cost))}</p>}
        <TrendChart {...toSeries(r.daily)} locale={locale} />
        <Breakdown title={t.topProducts} note={t.productsNote} head={t.product} rows={r.products} compare={!!p} locale={locale} />
        <div className="grid items-start gap-4 md:gap-6 xl:grid-cols-2">
          <Breakdown title={t.byCategory} head={t.category} rows={r.categories} compare={!!p} locale={locale} href={(x) => `/${locale}/admin/products?category=${x.key}`} />
          <Breakdown title={t.byGovernorate} head={t.governorate} rows={r.governorates} compare={!!p} locale={locale} units={false} max={6} label={(x) => governorateName(x.key, locale)} />
        </div>
        <Stock rows={r.stock} locale={locale} />
        <div className="grid items-start gap-4 md:gap-6 xl:grid-cols-2">
          <Panel title={t.customersTitle} note={t.customersNote}>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-5">
              {([[t.customers, n(k.customers)], [t.repeatRate, k.repeat_rate_pct === null ? "—" : pct(k.repeat_rate_pct)], [t.perCustomer, k.orders_per_customer === null ? "—" : num(k.orders_per_customer, 2)], [t.avgDelivered, k.avg_delivered_value === null ? "—" : m(k.avg_delivered_value)]] as const).map(([a, b]) => <div key={a}><dt className="text-[0.95rem] text-muted-foreground">{a}</dt><dd className="text-xl font-semibold"><bdi>{b}</bdi></dd></div>)}
            </dl>
            <h3 className="mt-6 text-[0.95rem] text-muted-foreground">{t.ordersPer}</h3>
            <ul className="mt-2 flex flex-col gap-2.5">
              {buckets.map(([label, v]) => <li key={label} className="grid grid-cols-[6rem_1fr_3rem] items-center gap-3"><span>{label}</span><span aria-hidden className="h-2.5"><span className="block h-full rounded-e-[4px] bg-sea" style={{ width: `${k.customers ? Math.max(1, (v / k.customers) * 100) : 0}%` }} /></span><span className="text-end tabular-nums">{n(v)}</span></li>)}
            </ul>
          </Panel>
          <Breakdown title={t.byCoupon} head={t.coupon} rows={r.coupons} compare={!!p} locale={locale} units={false} />
        </div>
        <Panel title={t.definitions}>
          <dl className="grid gap-x-10 gap-y-4 md:grid-cols-2">
            {([[t.netRevenue, t.helpNet], [t.grossProfit, t.helpProfit], [t.placedValue, t.helpPlaced], [t.orders, t.helpOrders], [t.aov, t.helpAov]] as const).map(([a, b]) => <div key={a}><dt className="font-semibold">{a}</dt><dd className="mt-0.5 leading-relaxed text-muted-foreground">{b}</dd></div>)}
          </dl>
        </Panel>
      </div>
    </>
  );
}
