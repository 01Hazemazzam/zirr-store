import { money, num } from "../format";
import type { Locale } from "../i18n";
import { analytics } from "../i18n/analytics";
import { findInsights } from "./insights";
import { change } from "./period";
import type { Report } from "./types";

export type Fact = { id: string; label: string; value: string };

/** Every figure the business assistant may use, already computed and formatted. */
export function snapshot(r: Report, l: Locale): Fact[] {
  const t = analytics[l];
  const { current: c, previous: p, previous_complete: ok } = r.overview;
  const facts: Fact[] = [{ id: "period", label: t.period, value: `${r.overview.from} – ${r.overview.to}` }];
  const add = (id: string, label: string, now: number | null, before: number | null, show: (v: number) => string) => {
    if (now === null) return;
    facts.push({ id, label, value: show(now) });
    if (ok && before !== null) {
      facts.push({ id: `${id}_previous`, label: `${label}، ${t.previous}`.replace("،", l === "ar" ? "،" : ","), value: show(before) });
      const d = change(now, before);
      if (d !== null) facts.push({ id: `${id}_change`, label: `${label}${l === "ar" ? "، " : ", "}${t.changeLabel}`, value: `${d > 0 ? "+" : ""}${num(d)}%` });
    }
  };
  const m = (v: number) => money(v, l), n = (v: number) => num(v, 1), pc = (v: number) => `${num(v)}%`;
  add("placed_value", t.placedValue, c.placed_value, p.placed_value, m);
  add("net_revenue", t.netRevenue, c.net_revenue, p.net_revenue, m);
  add("gross_profit", t.grossProfit, c.gross_profit, p.gross_profit, m);
  add("gross_margin", t.margin, c.gross_margin_pct, null, pc);
  add("orders", t.orders, c.orders, p.orders, n);
  add("aov", t.aov, c.aov, p.aov, m);
  add("units", t.units, c.units, p.units, n);
  add("customers", t.customers, c.customers, p.customers, n);
  add("returning_rate", t.returning, c.returning_rate_pct, null, pc);
  add("discounts", t.discounts, c.discounts, p.discounts, m);
  add("refunds", t.refunds, c.refunds, p.refunds, m);
  add("refusal_rate", t.refusal, c.refusal_rate_pct, null, pc);
  const label = (x: { label_ar: string; label_en: string }) => (l === "ar" ? x.label_ar : x.label_en);
  r.products.slice(0, 10).forEach((x, i) => facts.push({ id: `product_${i + 1}`, label: label(x), value: `${m(x.value)} · ${n(x.units)} ${t.unitsShort}${ok ? ` · ${t.previous} ${m(x.previous_value)}` : ""}` }));
  r.categories.forEach((x) => facts.push({ id: `category_${x.key}`, label: label(x), value: `${m(x.value)}${ok ? ` · ${t.previous} ${m(x.previous_value)}` : ""}` }));
  r.stock.filter((x) => x.state !== "ok").slice(0, 14).forEach((x) => facts.push({ id: `stock_${x.sku}`, label: l === "ar" ? `مخزون ${x.name_ar}، ${x.variant_ar}` : `Stock of ${x.name_en}, ${x.variant_en}`, value: `${n(x.quantity)} · ${t.states[x.state]}${x.days_left !== null ? ` · ${n(x.days_left)} ${t.days}` : ""}` }));
  findInsights(r, l, 12).forEach((x) => facts.push({ id: `finding_${x.id}`, label: x.title, value: x.advice }));
  return facts;
}
