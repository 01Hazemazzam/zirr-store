import Link from "next/link";
import { analytics } from "@/lib/i18n/analytics";
import { money, num } from "@/lib/format";
import { findInsights } from "@/lib/analytics/insights";
import { readPeriod } from "@/lib/analytics/period";
import { getReport } from "@/lib/analytics/queries";
import { toSeries } from "@/lib/analytics/series";
import type { Scope } from "@/lib/analytics/types";
import { PageHeader } from "@/components/admin/page";
import { AskBox } from "@/components/analytics/ask-box";
import { Insights } from "@/components/analytics/insights";
import { Metric, MetricGrid } from "@/components/analytics/metric";
import { PeriodBar } from "@/components/analytics/period-bar";
import { TrendChart } from "@/components/analytics/trend-chart";
import { buttonVariants } from "@/components/ui/button";
import { pageLocale, requireStaff } from "@/server/admin/guard";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props) {
  return { title: analytics[await pageLocale(params)].overviewTitle };
}

export default async function OverviewPage({ params, searchParams }: Props) {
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
  const m = (v: number) => money(Math.round(v), locale);
  const query = new URLSearchParams(period.preset ? { p: String(period.preset) } : { from: period.from, to: period.to });
  if (!staff.readOnly && scope !== "all") query.set("scope", scope);
  return (
    <>
      <PageHeader locale={locale} title={t.overviewTitle}><Link href={`/${locale}/admin/analytics?${query}`} className={buttonVariants({ variant: "secondary" })}>{t.openAnalytics}</Link></PageHeader>
      <PeriodBar locale={locale} base={`/${locale}/admin`} period={period} scope={scope} overview={r.overview} canChooseScope={!staff.readOnly} />
      <div className="flex flex-col gap-4 md:gap-6">
        <MetricGrid className="sm:grid-cols-2 xl:grid-cols-4">
          <Metric big locale={locale} label={t.netRevenue} value={c.net_revenue} previous={p?.net_revenue} show={m} />
          <Metric big locale={locale} label={t.grossProfit} value={c.gross_profit} previous={p?.gross_profit} show={m} />
          <Metric big locale={locale} label={t.orders} value={c.orders} previous={p?.orders} show={(v) => num(v)} />
          <Metric big locale={locale} label={t.aov} value={c.aov} previous={p?.aov} show={m} />
        </MetricGrid>
        <Insights items={findInsights(r, locale)} locale={locale} />
        <TrendChart {...toSeries(r.daily)} locale={locale} />
        <AskBox key={`${period.from}${period.to}${scope}`} locale={locale} from={period.from} to={period.to} scope={scope} />
      </div>
    </>
  );
}
