import { MockLanguageModelV4 } from "ai/test";
import type { LanguageModel } from "ai";
import { describe, expect, it } from "vitest";
import { askBasic, askWithModel } from "@/lib/analytics/ask";
import { findInsights } from "@/lib/analytics/insights";
import { change, readPeriod } from "@/lib/analytics/period";
import { toSeries } from "@/lib/analytics/series";
import { snapshot } from "@/lib/analytics/snapshot";
import type { StockRow } from "@/lib/analytics/types";
import { recommend } from "@/lib/catalog/recommend";
import { products, report } from "./fixtures";

const stock = (over: Partial<StockRow>): StockRow => ({ variant_id: "v", product_id: "p", slug: "hams-h1", sku: "H1", name_ar: "همس", name_en: "Hams H1", variant_ar: "أساسية", variant_en: "Standard", quantity: 6, low_stock_threshold: 5, units_30d: 36, daily_rate: 1.2, days_left: 5, state: "soon", stock_cost: 1000, last_sold_at: null, ...over });
const ids = (r: Parameters<typeof findInsights>[0]) => findInsights(r, "en", 20).map((x) => x.id);

describe("insights", () => {
  it("names the larger cause of a drop", () => {
    const [x] = findInsights(report({ placed_value: 700_000, orders: 72, aov: 9722 }), "en");
    expect(x).toMatchObject({ id: "value", tone: "act", title: "Ordered value is down 30%" });
    expect(x.advice).toContain("number of orders (down 28%)");
  });
  it("stays quiet on small samples, small changes and incomplete history", () => {
    expect(ids(report({ placed_value: 950_000 }))).toEqual([]);
    expect(ids(report({ placed_value: 300_000, orders: 6 }, { orders: 8 }))).toEqual([]);
    const young = report({ placed_value: 300_000 });
    young.overview.previous_complete = false;
    expect(ids(young)).toEqual([]);
  });
  it("warns about stock that runs out, not about stock without a sales rate", () => {
    expect(ids(report({}, {}, { stock: [stock({}), stock({ sku: "X", days_left: null, daily_rate: null })] }))).toEqual(["soon-H1"]);
  });
  it("reports a high refusal rate with its figures", () => {
    const x = findInsights(report({ refusal_rate_pct: 12, refused_after_shipping: 12, shipped: 100 }), "en")[0];
    expect(x.id).toBe("refusal");
    expect(x.metrics.map((m) => m.value)).toEqual(["12", "100"]);
  });
  it("gives every finding at least one figure in both languages", () => {
    for (const l of ["ar", "en"] as const) for (const x of findInsights(report({ placed_value: 500_000, refusal_rate_pct: 20 }, {}, { stock: [stock({}), stock({ sku: "S", state: "slow", days_left: null, daily_rate: null })] }), l)) expect(x.metrics.length).toBeGreaterThan(0);
  });
});

describe("periods and series", () => {
  it("rejects impossible dates", () => {
    expect(readPeriod({ from: "2026-02-30", to: "2026-03-02" }).preset).toBe(30);
    expect(readPeriod({ from: "2026-03-05", to: "2026-03-01" }).preset).toBe(30);
    expect(readPeriod({ from: "2026-03-01", to: "2026-03-05" })).toMatchObject({ days: 5, preset: null });
  });
  it("has no percent change without a base", () => { expect(change(5, 0)).toBeNull(); expect(change(null, 5)).toBeNull(); expect(change(15, 10)).toBe(50); });
  it("makes only full weeks for long ranges", () => {
    const daily = Array.from({ length: 90 }, (_, i) => ({ day: new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10), orders: 1, placed_value: 10, net_revenue: 5 }));
    const s = toSeries(daily);
    expect(s.weekly).toBe(true);
    expect(s.points).toHaveLength(12);
    expect(s.points.every((p) => p.orders === 7 && p.placed === 70)).toBe(true);
  });
});

describe("business assistant", () => {
  const facts = snapshot(report({ placed_value: 700_000, orders: 72, aov: 9722 }), "en");
  const replying = (o: object) => new MockLanguageModelV4({ doGenerate: async () => ({ content: [{ type: "text", text: JSON.stringify(o) }], finishReason: { unified: "stop", raw: "stop" }, usage: { inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 1, text: 1, reasoning: 0 } }, warnings: [] }) }) as LanguageModel;
  it("accepts an answer that only quotes known figures", async () => {
    const a = await askWithModel(replying({ points: ["Ordered value is EGP 700,000, a change of -30%."], used: ["placed_value"] }), "why?", facts, "en");
    expect(a).toMatchObject({ mode: "ai", facts: [{ id: "placed_value" }] });
  });
  it("throws away an answer with a new number or without a source", async () => {
    expect(await askWithModel(replying({ points: ["You will earn EGP 812,345 next month."], used: ["placed_value"] }), "why?", facts, "en")).toBeNull();
    expect(await askWithModel(replying({ points: ["Sales fell."], used: [] }), "why?", facts, "en")).toBeNull();
  });
  it("explains a drop without AI, in both languages", () => {
    expect(askBasic("why did sales drop?", facts, "en").points[0]).toContain("down 30%");
    const ar = askBasic("ليه المبيعات قلت؟", snapshot(report({ placed_value: 700_000, orders: 72, aov: 9722 }), "ar"), "ar");
    expect(ar.points[0]).toContain("30%");
    expect(ar.facts.length).toBeGreaterThan(0);
  });
});

describe("laptop recommendation", () => {
  it("never goes over the budget silently", () => {
    expect(recommend(products, "study", 30000)?.best.slug).toBe("nawa-mini-13");
    expect(recommend(products, "gaming", 60000)?.best.slug).toBe("sahm-16");
    expect(recommend(products, "gaming", 40000)).toMatchObject({ overBudget: true, missingGpu: true });
    expect(recommend(products.map((p) => ({ ...p, in_stock: false })), "study", 90000)).toBeNull();
  });
});
