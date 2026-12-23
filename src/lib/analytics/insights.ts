import { money, num } from "../format";
import type { Locale } from "../i18n";
import { change } from "./period";
import type { Report } from "./types";

export type Metric = { label: string; value: string };
export type Insight = { id: string; tone: "act" | "watch" | "good"; title: string; advice: string; metrics: Metric[]; link: { path: string; label: string } | null };

const pct = (v: number) => `${num(Math.abs(v), 0)}%`;

/**
 * Turns the report into ranked findings, most urgent first. Plain rules, no AI:
 * each rule has a minimum sample, and each finding carries the figures behind it.
 */
export function findInsights(r: Report, l: Locale, limit = 6): Insight[] {
  const ar = l === "ar";
  const t = (a: string, e: string) => (ar ? a : e);
  const m = (v: number) => money(Math.round(v), l);
  const out: (Insight & { weight: number })[] = [];
  const { current: c, previous: p, previous_complete: comparable } = r.overview;
  const name = (x: { name_ar: string; name_en: string; variant_ar: string; variant_en: string }) => (ar ? `${x.name_ar}، ${x.variant_ar}` : `${x.name_en}, ${x.variant_en}`);
  const stockLink = { path: "/inventory", label: t("افتح المخزون", "Open inventory") };
  const price = new Map(r.products.map((x) => [x.key, x.units ? x.value / x.units : 0]));

  // Stock that will run out before a normal two-week reorder.
  for (const s of r.stock.filter((x) => x.daily_rate !== null && x.quantity > 0 && x.days_left !== null && x.days_left < 14)) {
    const atRisk = Math.max(0, 14 - s.days_left!) * s.daily_rate! * (price.get(s.slug) ?? 0);
    out.push({
      id: `soon-${s.sku}`, tone: "act", weight: 100 + atRisk / 1000,
      title: t(`${name(s)} هيخلص خلال ${num(s.days_left!, 0)} يوم تقريبًا`, `${name(s)} runs out in about ${num(s.days_left!, 0)} days`),
      advice: t("اطلب كمية جديدة دلوقتي لو التوريد بياخد أسبوعين.", "Reorder now if your supplier needs two weeks."),
      metrics: [{ label: t("المتبقي", "On hand"), value: num(s.quantity, 0) }, { label: t("مبيعات آخر 30 يوم", "Sold in 30 days"), value: num(s.units_30d, 0) }], link: stockLink,
    });
  }
  // Out of stock although people were buying the product.
  for (const s of r.stock.filter((x) => x.quantity === 0)) {
    const product = r.products.find((x) => x.key === s.slug);
    if (!product || product.units < 5) continue;
    out.push({
      id: `out-${s.sku}`, tone: "act", weight: 90 + product.value / 10000,
      title: t(`${name(s)} غير متوفر والمنتج عليه طلب`, `${name(s)} is out of stock while the product sells`),
      advice: t("رجّع الكمية، أو أخفي النسخة لحد ما ترجع.", "Restock it, or hide the version until it returns."),
      metrics: [{ label: t("وحدات المنتج في الفترة", "Units of this product"), value: num(product.units, 0) }, { label: t("قيمة طلبات المنتج", "Ordered value"), value: m(product.value) }], link: stockLink,
    });
  }

  if (comparable && p.orders >= 20 && c.orders >= 10) {
    const value = change(c.placed_value, p.placed_value)!;
    if (Math.abs(value) >= 10) {
      const orders = change(c.orders, p.orders) ?? 0, aov = change(c.aov, p.aov) ?? 0;
      const byOrders = Math.abs(orders) >= Math.abs(aov);
      const up = value > 0;
      out.push({
        id: "value", tone: up ? "good" : "act", weight: up ? 40 : 95,
        title: t(`قيمة الطلبات ${up ? "زادت" : "قلّت"} ${pct(value)}`, `Ordered value is ${up ? "up" : "down"} ${pct(value)}`),
        advice: byOrders
          ? t(`السبب الأكبر عدد الطلبات (${orders > 0 ? "زاد" : "قل"} ${pct(orders)})، مش متوسط قيمة الطلب.`, `The larger cause is the number of orders (${orders > 0 ? "up" : "down"} ${pct(orders)}), not the size of each order.`)
          : t(`السبب الأكبر متوسط قيمة الطلب (${aov > 0 ? "زاد" : "قل"} ${pct(aov)})، مش عدد الطلبات.`, `The larger cause is the size of each order (${aov > 0 ? "up" : "down"} ${pct(aov)}), not the number of orders.`),
        metrics: [{ label: t("الفترة دي", "This period"), value: m(c.placed_value) }, { label: t("الفترة السابقة", "Previous period"), value: m(p.placed_value) }], link: null,
      });
    }
    for (const g of r.categories) {
      const d = change(g.value, g.previous_value);
      if (d === null || d > -25 || g.previous_value < p.placed_value * 0.04) continue;
      const lost = g.previous_value - g.value;
      out.push({
        id: `category-${g.key}`, tone: "watch", weight: 60 + lost / 10000,
        title: t(`${g.label_ar}: القيمة أقل ${pct(d)} من الفترة السابقة`, `${g.label_en}: ${pct(d)} less than the previous period`),
        advice: t("راجع السعر والتوفر وترتيب المنتجات في القسم ده قبل ما تعمل خصم.", "Check price, stock and placement in this category before you discount it."),
        metrics: [{ label: t("الفترة دي", "This period"), value: m(g.value) }, { label: t("الفترة السابقة", "Previous period"), value: m(g.previous_value) }], link: { path: `/products?category=${g.key}`, label: t("افتح منتجات القسم", "Open its products") },
      });
    }
    const rising = r.products.filter((x) => x.units >= 10 && x.previous_value > 0 && change(x.value, x.previous_value)! >= 40).sort((a, b) => b.value - b.previous_value - (a.value - a.previous_value))[0];
    if (rising) {
      out.push({
        id: `rising-${rising.key}`, tone: "good", weight: 45,
        title: t(`${rising.label_ar} بيكبر بسرعة: زيادة ${pct(change(rising.value, rising.previous_value)!)}`, `${rising.label_en} is growing fast: up ${pct(change(rising.value, rising.previous_value)!)}`),
        advice: t("خليه ظاهر في الصفحة الرئيسية، وتأكد إن الكمية تكفي.", "Keep it on the homepage and make sure stock can follow."),
        metrics: [{ label: t("وحدات", "Units"), value: num(rising.units, 0) }, { label: t("قيمة الطلبات", "Ordered value"), value: m(rising.value) }], link: null,
      });
    }
  }

  if (c.refusal_rate_pct !== null && c.refusal_rate_pct >= 8) {
    out.push({
      id: "refusal", tone: "watch", weight: 70 + c.refusal_rate_pct,
      title: t(`${num(c.refusal_rate_pct)}% من الشحنات اترفضت عند الاستلام`, `${num(c.refusal_rate_pct)}% of shipped orders were refused at the door`),
      advice: t("كلّم العميل لتأكيد الطلب قبل الشحن، خصوصًا الطلبات الكبيرة.", "Call to confirm before shipping, large orders first."),
      metrics: [{ label: t("مرفوض", "Refused"), value: num(c.refused_after_shipping, 0) }, { label: t("تم شحنه", "Shipped"), value: num(c.shipped, 0) }], link: { path: "/orders?status=cancelled", label: t("افتح الطلبات الملغية", "Open cancelled orders") },
    });
  }
  const slow = r.stock.filter((x) => x.state === "slow" && (x.stock_cost ?? 0) > 0);
  if (slow.length) {
    const tied = slow.reduce((s, x) => s + (x.stock_cost ?? 0), 0);
    out.push({
      id: "slow", tone: "watch", weight: 55 + tied / 50000,
      title: t(`${m(tied)} مجمدة في مخزون ما اتباعش من 30 يوم`, `${m(tied)} is tied up in stock with no sale in 30 days`),
      advice: t(`ابدأ بـ ${name(slow[0])}: صور أوضح، أو عرض مع منتج مطلوب، قبل ما تشتري كمية جديدة.`, `Start with ${name(slow[0])}: better placement, or a bundle with a popular product, before you buy more.`),
      metrics: [{ label: t("نسخ راكدة", "Slow versions"), value: num(slow.length, 0) }, { label: t("وحدات", "Units"), value: num(slow.reduce((s, x) => s + x.quantity, 0), 0) }], link: stockLink,
    });
  }
  return out.sort((a, b) => b.weight - a.weight).slice(0, limit).map(({ weight, ...x }) => { void weight; return x; });
}
