import type { Locale } from "../i18n";
import { money } from "../format";
import type { ProductCardData } from "./types";

export const uses = ["study", "work", "travel", "design", "gaming"] as const;
export type Use = (typeof uses)[number];

const n = (p: ProductCardData, k: string) => (typeof p.attributes[k] === "number" ? (p.attributes[k] as number) : 0);
const needsGpu = (u: Use) => u === "design" || u === "gaming";

/** How well a laptop suits a use, from its recorded specs only. */
export function fit(p: ProductCardData, use: Use): number {
  const listed = Array.isArray(p.attributes.uses) && p.attributes.uses.includes(use) ? 3 : 0;
  const light = Math.max(0, 2.4 - n(p, "kg"));
  const battery = n(p, "battery_h") / 6;
  const memory = Math.min(n(p, "ram"), 32) / 16;
  const gpu = n(p, "gpu") / 2;
  switch (use) {
    case "travel": return listed + light * 3 + battery * 1.5;
    case "study": return listed + light * 1.5 + battery + memory;
    case "work": return listed + battery + memory * 2 + light;
    case "design": return listed + gpu * 1.5 + memory * 2;
    case "gaming": return listed + gpu * 3 + memory;
  }
}

export type Recommendation = { best: ProductCardData; alt: ProductCardData | null; overBudget: boolean; missingGpu: boolean };

/** Picks the best laptop within budget. Says so when nothing fits instead of hiding it. */
export function recommend(all: ProductCardData[], use: Use, budget: number): Recommendation | null {
  const laptops = all.filter((p) => p.category === "laptops" && p.in_stock);
  if (!laptops.length) return null;
  const inBudget = laptops.filter((p) => p.price <= budget);
  const suitable = needsGpu(use) ? inBudget.filter((p) => n(p, "gpu") > 0) : inBudget;
  const rank = (list: ProductCardData[]) => [...list].sort((a, b) => fit(b, use) - fit(a, use) || a.price - b.price);
  if (suitable.length) {
    const [best, alt] = rank(suitable);
    const cheaper = rank(inBudget.filter((p) => p.id !== best.id && p.price < best.price))[0];
    return { best, alt: cheaper ?? alt ?? null, overBudget: false, missingGpu: false };
  }
  const pool = needsGpu(use) ? laptops.filter((p) => n(p, "gpu") > 0) : laptops;
  const best = [...(pool.length ? pool : laptops)].sort((a, b) => a.price - b.price)[0];
  return { best, alt: rank(inBudget)[0] ?? null, overBudget: best.price > budget, missingGpu: needsGpu(use) && inBudget.length > 0 };
}

/** One sentence that gives the reason, built from recorded specs. */
export function reason(r: Recommendation, use: Use, budget: number, l: Locale): string {
  const p = r.best;
  const kg = n(p, "kg"), h = n(p, "battery_h"), ram = n(p, "ram"), gpu = n(p, "gpu");
  if (r.overBudget) {
    const b = money(budget, l), price = money(p.price, l);
    if (r.missingGpu) return l === "ar" ? `لا يوجد لابتوب ببطاقة رسومات منفصلة في حدود ${b}. الأقرب سعره ${price}.` : `No laptop under ${b} has dedicated graphics. The closest costs ${price}.`;
    return l === "ar" ? `لا يوجد لابتوب متوفر في حدود ${b}. الأقرب سعره ${price}.` : `No laptop in stock costs ${b} or less. The closest costs ${price}.`;
  }
  const ar: Record<Use, string> = {
    travel: `للسفر: وزنه ${kg} كجم بس${h ? `، وبطاريته حتى ${h} ساعة بعيد عن الشاحن` : ""}.`,
    study: `للدراسة: وزنه ${kg} كجم فسهل تشيله كل يوم${h ? `، وبطاريته حتى ${h} ساعة` : ""}.`,
    work: `للشغل: ${ram} جيجابايت ذاكرة للبرامج المفتوحة مع بعض${h ? `، وبطارية حتى ${h} ساعة` : ""}.`,
    design: `للتصميم: بطاقة رسومات منفصلة ${gpu} جيجابايت، و${ram} جيجابايت ذاكرة للملفات الكبيرة.`,
    gaming: `للألعاب: بطاقة رسومات منفصلة ${gpu} جيجابايت. في المقابل وزنه ${kg} كجم${h ? ` وبطاريته حتى ${h} ساعة` : ""}.`,
  };
  const en: Record<Use, string> = {
    travel: `For travel: only ${kg} kg to carry${h ? `, and up to ${h} hours away from a charger` : ""}.`,
    study: `For study: at ${kg} kg it is easy to carry every day${h ? `, and the battery lasts up to ${h} hours` : ""}.`,
    work: `For work: ${ram} GB of memory for many open programs${h ? `, and up to ${h} hours of battery` : ""}.`,
    design: `For design: dedicated ${gpu} GB graphics, and ${ram} GB of memory for large files.`,
    gaming: `For gaming: dedicated ${gpu} GB graphics. In return it weighs ${kg} kg${h ? ` and lasts up to ${h} hours` : ""}.`,
  };
  return (l === "ar" ? ar : en)[use];
}
