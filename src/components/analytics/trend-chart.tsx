"use client";

import { useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from "recharts";
import type { Locale } from "@/lib/i18n";
import { analytics } from "@/lib/i18n/analytics";
import { day, money, num } from "@/lib/format";
import type { Point } from "@/lib/analytics/series";
import { Panel } from "@/components/admin/page";
import { Button } from "@/components/ui/button";
import { Body, Head, Table, Td, Th, Tr } from "@/components/ui/table";

// Checked for colour vision and contrast on white: first is the money that arrived, second is what was ordered.
const colors = { net: "#0a5a94", placed: "#d9674f" } as const;

export function TrendChart({ points, weekly, locale }: { points: Point[]; weekly: boolean; locale: Locale }) {
  const t = analytics[locale];
  const [table, setTable] = useState(false);
  const rtl = locale === "ar";
  const short = (d: string) => day(d, locale, { day: "numeric", month: "short" });
  const names = { net: t.netRevenue, placed: t.placedValue };
  const Tip = ({ active, payload, label }: TooltipContentProps) => {
    if (!active || !payload?.length) return null;
    const p = payload[0].payload as Point;
    return (
      <div dir={rtl ? "rtl" : "ltr"} className="rounded-lg border bg-white px-3.5 py-2.5 text-sm shadow-lg">
        <p className="mb-1 font-semibold">{weekly ? `${t.week} ` : ""}{short(String(label))}</p>
        {(["net", "placed"] as const).map((k) => <p key={k} className="flex items-center gap-2"><span aria-hidden className="h-0.5 w-4 rounded" style={{ background: colors[k] }} />{names[k]}<bdi className="ms-auto ps-4 font-medium tabular-nums">{money(Math.round(p[k]), locale)}</bdi></p>)}
        <p className="flex items-center gap-2 text-muted-foreground"><span aria-hidden className="w-4" />{t.orders}<bdi className="ms-auto ps-4 tabular-nums">{num(p.orders)}</bdi></p>
      </div>
    );
  };
  return (
    <Panel title={t.chartTitle} note={`${t.chartNote} ${weekly ? t.weekly : t.daily}.`} actions={<Button size="sm" variant="secondary" onClick={() => setTable(!table)}>{table ? t.asChart : t.asTable}</Button>} flush={table}>
      {table ? (
        <div className="max-h-96 overflow-y-auto">
          <Table>
            <Head><Th>{weekly ? t.week : t.date}</Th><Th>{t.netRevenue}</Th><Th>{t.placedValue}</Th><Th>{t.orders}</Th></Head>
            <Body>{[...points].reverse().map((p) => <Tr key={p.day}><Td wide className="font-medium">{short(p.day)}</Td><Td label={t.netRevenue}><bdi>{money(Math.round(p.net), locale)}</bdi></Td><Td label={t.placedValue}><bdi>{money(Math.round(p.placed), locale)}</bdi></Td><Td label={t.orders}>{num(p.orders)}</Td></Tr>)}</Body>
          </Table>
        </div>
      ) : (
        <>
          <ul className="mb-3 flex flex-wrap gap-x-6 gap-y-1 text-[0.95rem]">{(["net", "placed"] as const).map((k) => <li key={k} className="flex items-center gap-2"><span aria-hidden className="h-0.5 w-5 rounded" style={{ background: colors[k] }} />{names[k]}</li>)}</ul>
          <div dir="ltr" className="h-64 md:h-80" role="group" aria-label={t.chartTitle}>
            <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 700, height: 300 }}>
              <LineChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
                <CartesianGrid vertical={false} stroke="#e4e8eb" />
                <XAxis dataKey="day" reversed={rtl} tickFormatter={short} tickLine={false} axisLine={{ stroke: "#cbd3d8" }} minTickGap={36} tick={{ fill: "#53636d", fontSize: 13 }} tickMargin={8} />
                <YAxis orientation={rtl ? "right" : "left"} width={48} tickFormatter={(v: number) => new Intl.NumberFormat("en-US", { notation: "compact" }).format(v)} tickLine={false} axisLine={false} tick={{ fill: "#53636d", fontSize: 13 }} />
                <Tooltip content={Tip} cursor={{ stroke: "#53636d", strokeWidth: 1 }} isAnimationActive={false} />
                <Line dataKey="placed" name={names.placed} stroke={colors.placed} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" dot={false} activeDot={{ r: 5, stroke: "#fff", strokeWidth: 2 }} isAnimationActive={false} />
                <Line dataKey="net" name={names.net} stroke={colors.net} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" dot={false} activeDot={{ r: 5, stroke: "#fff", strokeWidth: 2 }} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </Panel>
  );
}
