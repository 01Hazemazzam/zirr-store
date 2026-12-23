import "server-only";
import { z } from "zod";
import type { Locale } from "../i18n";
import { getSettings, listProducts, type PublicSettings } from "../catalog/queries";
import { fit, uses, type Use } from "../catalog/recommend";
import type { ProductCardData } from "../catalog/types";
import { publicDb } from "../supabase/public";
import { userDb, type Viewer } from "../supabase/server";
import type { CompareRow, Emit, OrderCard } from "./types";

export const categories = ["laptops", "phones", "tablets", "audio", "monitors", "accessories"] as const;
const slug = z.string().regex(/^[a-z0-9-]{2,60}$/).describe("Product slug exactly as returned by search_products");

export const schemas = {
  search_products: z.object({
    query: z.string().max(80).optional().describe("Product name or feature words. Leave out when category, use or price is enough."),
    category: z.enum(categories).optional(),
    use: z.enum(uses).optional().describe("What the laptop is for. Only affects laptops."),
    min_price: z.number().min(0).max(1_000_000).optional(),
    max_price: z.number().min(0).max(1_000_000).optional().describe("Highest price in EGP"),
    in_stock_only: z.boolean().optional(),
    sort: z.enum(["popular", "newest", "price_asc", "price_desc"]).optional(),
  }),
  get_product_details: z.object({ slug }),
  compare_products: z.object({ slugs: z.array(slug).min(2).max(4) }),
  get_store_policies: z.object({ topic: z.enum(["delivery", "returns", "warranty", "payment", "all"]) }),
  get_customer_order: z.object({ order_number: z.string().regex(/^ZR-\d{4,12}$/i).optional().describe("Like ZR-100123. Leave out for the latest orders.") }),
  get_inventory_availability: z.object({ slug }),
};
type Input<K extends keyof typeof schemas> = z.infer<(typeof schemas)[K]>;

const brief = (p: ProductCardData, l: Locale) => ({
  slug: p.slug, name: p[`name_${l}`], price_egp: p.price, earlier_price_egp: p.compare_at_price, in_stock: p.in_stock, limited_stock: p.is_low,
  category: p.category, summary: p[`tagline_${l}`], facts: Object.fromEntries(Object.entries(p.attributes).filter(([k]) => k !== "keywords")),
});

export function comparison(items: ProductCardData[]): CompareRow[] {
  const labels = new Map<string, string>();
  for (const p of items) for (const s of p.specs) labels.set(s.k_en, s.k_ar);
  return [...labels].map(([en, ar]) => ({
    label_en: en, label_ar: ar,
    values: items.map((p) => { const s = p.specs.find((x) => x.k_en === en); return s ? `${s.v_ar}\u0000${s.v_en}` : null; }),
  }));
}

/** The six things the assistant can do. The AI and basic mode both use them, and nothing else touches data. */
export function createToolbox({ viewer, locale, emit }: { viewer: Viewer | null; locale: Locale; emit: Emit }) {
  const bySlug = async (s: string) => (await listProducts({ limit: 48 })).items.find((p) => p.slug === s);

  return {
    async search_products(i: Input<"search_products">) {
      const { items, total } = await listProducts({ query: i.query, category: i.category ?? (i.use ? "laptops" : undefined), min: i.min_price, max: i.max_price, inStock: i.in_stock_only, sort: i.sort, limit: 24 });
      const use = i.use as Use | undefined;
      const found = use && !i.sort ? [...items].sort((a, b) => Number(b.in_stock) - Number(a.in_stock) || fit(b, use) - fit(a, use)) : items;
      const powerful = found.filter((p) => Number(p.attributes.gpu) > 0);
      const shown = ((use === "gaming" || use === "design") && powerful.length ? powerful : found).slice(0, 4);
      if (shown.length) emit("products", { items: shown });
      return { total, products: shown.map((p) => brief(p, locale)), note: total ? undefined : "Nothing matched. Say so and suggest changing the budget or the kind of product." };
    },

    async get_product_details({ slug: s }: Input<"get_product_details">) {
      const p = await bySlug(s);
      if (!p) return { error: "product_not_found" };
      const { data } = await publicDb().from("products").select(`description_ar, description_en, product_variants(id, name_ar, name_en, price, is_active)`).eq("slug", s).single();
      emit("products", { items: [p] });
      return {
        ...brief(p, locale), description: data?.[`description_${locale}`],
        specs: Object.fromEntries(p.specs.map((x) => [x[`k_${locale}`], x[`v_${locale}`]])),
        versions: (data?.product_variants ?? []).map((v: { name_ar: string; name_en: string; price: number }) => ({ name: v[`name_${locale}`], price_egp: v.price })),
      };
    },

    async compare_products({ slugs }: Input<"compare_products">) {
      const { items } = await listProducts({ limit: 48 });
      const found = [...new Set(slugs)].map((s) => items.find((p) => p.slug === s)).filter((p) => p !== undefined);
      if (found.length < 2) return { error: "need_two_known_products" };
      const rows = comparison(found);
      emit("compare", { items: found, rows });
      return { products: found.map((p) => brief(p, locale)), rows: rows.map((r) => ({ spec: r[`label_${locale}`], values: r.values.map((v) => v?.split("\u0000")[locale === "ar" ? 0 : 1] ?? null) })) };
    },

    async get_store_policies({ topic }: Input<"get_store_policies">) {
      const s: PublicSettings = await getSettings();
      const all = {
        delivery: { standard_egp: s.delivery.standard, express_egp: s.delivery.express, free_standard_from_egp: s.delivery.free_from, standard_working_days: s.delivery.standard_days, express_working_days: s.delivery.express_days, areas: s.policies[`areas_${locale}`] },
        returns: { days: s.policies.returns_days, inspect_before_paying: s.policies.inspect_before_pay },
        warranty: { months_by_category: s.policies.warranty_months },
        payment: { methods: s.payments.cod ? ["cash on delivery"] : [], cards: "not available yet" },
      };
      return { demo_store: true, ...(topic === "all" ? all : { [topic]: all[topic] }) };
    },

    async get_customer_order({ order_number }: Input<"get_customer_order">) {
      if (!viewer) return { error: "sign_in_required" };
      const db = await userDb();
      // The filter on user_id matters: staff can read more orders than their own.
      let q = db.from("orders").select("id, number, status, total, placed_at, order_items(name_ar, name_en, quantity)").eq("user_id", viewer.id).order("placed_at", { ascending: false }).limit(3);
      if (order_number) q = q.eq("number", order_number.toUpperCase());
      const { data, error } = await q;
      if (error) throw new Error(error.message);
      if (!data.length) return { error: order_number ? "order_not_found_for_this_customer" : "no_orders_yet" };
      const items: OrderCard[] = data.map((o) => ({ id: o.id, number: o.number, status: o.status, total: o.total, placed_at: o.placed_at, items: o.order_items }));
      emit("orders", { items });
      return { orders: items.map((o) => ({ number: o.number, status: o.status, total_egp: o.total, placed_at: o.placed_at, items: o.items.map((x) => `${x.quantity} x ${x[`name_${locale}`]}`) })) };
    },

    async get_inventory_availability({ slug: s }: Input<"get_inventory_availability">) {
      const db = publicDb();
      const { data } = await db.from("products").select("id, name_ar, name_en, product_variants(id, name_ar, name_en)").eq("slug", s).maybeSingle();
      if (!data) return { error: "product_not_found" };
      const variants = data.product_variants as { id: string; name_ar: string; name_en: string }[];
      const { data: rows } = await db.from("variant_availability").select("variant_id, in_stock, is_low").in("variant_id", variants.map((v) => v.id));
      const p = await bySlug(s);
      if (p) emit("products", { items: [p] });
      return { product: data[`name_${locale}`], versions: variants.map((v) => { const r = rows?.find((x: { variant_id: string | null }) => x.variant_id === v.id); return { name: v[`name_${locale}`], in_stock: r?.in_stock ?? false, limited_stock: r?.is_low ?? false }; }) };
    },
  };
}
export type Toolbox = ReturnType<typeof createToolbox>;
