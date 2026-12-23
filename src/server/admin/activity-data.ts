import "server-only";
import type { Locale } from "@/lib/i18n";
import { userDb } from "@/lib/supabase/server";

export const LOG_PER_PAGE = 30;
type Changes = Record<string, unknown>;

export type Detail = { field: string | null; from?: unknown; to: unknown };

/** What changed for edits and status moves, the identifying fields for new and removed rows. */
function summary(action: string, c: Changes): Detail[] {
  const value = c.value as { from?: Changes; to?: Changes } | undefined;
  if (action === "update" && value?.from && value.to) {
    const { from, to } = value;
    return Object.keys(to).filter((k) => JSON.stringify(from[k]) !== JSON.stringify(to[k])).map((field) => ({ field, from: from[field] ?? null, to: to[field] }));
  }
  if (action === "status") return [{ field: "status", from: c.from, to: c.to }];
  if (action === "update") return Object.entries(c).slice(0, 6).map(([field, v]) => ({ field, from: (v as Changes)?.from, to: (v as Changes)?.to }));
  return ["price", "unit_cost", "quantity"].filter((k) => k in c).map((field) => ({ field, to: c[field] }));
}

export async function listActivity(locale: Locale, page: number) {
  const db = await userDb();
  const from = (page - 1) * LOG_PER_PAGE;
  const { data, count, error } = await db.from("audit_log").select("*", { count: "exact" }).order("created_at", { ascending: false }).order("id", { ascending: false }).range(from, from + LOG_PER_PAGE - 1);
  if (error && error.code !== "PGRST103") throw new Error(`activity: ${error.message}`);
  const log = data ?? [];
  const idsOf = (entity: string) => [...new Set(log.filter((r) => r.entity === entity).map((r) => r.entity_id))];
  const actors = [...new Set(log.map((r) => r.actor).filter((a): a is string => !!a))];
  // Pictures and costs are logged under their own ids. Name the product or version they belong to.
  const [pictures, costs] = await Promise.all([
    db.from("product_images").select("id, product_id").in("id", idsOf("product_images")),
    db.from("product_cost_history").select("id, variant_id").in("id", idsOf("product_cost_history")),
  ]);
  const owner = new Map<string, string>([
    ...(pictures.data ?? []).map((p) => [p.id, `products:${p.product_id}`] as const),
    ...(costs.data ?? []).map((c) => [c.id, `product_variants:${c.variant_id}`] as const),
  ]);
  for (const r of log) {
    const c = (r.changes ?? {}) as Changes;
    if (r.entity === "product_images" && c.product_id) owner.set(r.entity_id, `products:${c.product_id}`);
    if (r.entity === "product_cost_history" && c.variant_id) owner.set(r.entity_id, `product_variants:${c.variant_id}`);
  }
  const owned = (table: string) => [...owner.values()].filter((v) => v.startsWith(`${table}:`)).map((v) => v.slice(table.length + 1));
  const [people, products, variants, orders, coupons] = await Promise.all([
    db.from("profiles").select("id, full_name").in("id", actors),
    db.from("products").select("id, name_ar, name_en").in("id", [...idsOf("products"), ...owned("products")]),
    db.from("product_variants").select("id, sku").in("id", [...idsOf("product_variants"), ...idsOf("inventory"), ...owned("product_variants")]),
    db.from("orders").select("id, number").in("id", idsOf("orders")),
    db.from("coupons").select("id, code").in("id", idsOf("coupons")),
  ]);

  const admin = `/${locale}/admin`;
  const name = new Map(people.data?.map((p) => [p.id, p.full_name]));
  const target = new Map<string, { label: string; href?: string }>([
    ...(products.data ?? []).map((p) => [`products:${p.id}`, { label: p[`name_${locale}`], href: `${admin}/products/${p.id}` }] as const),
    ...(variants.data ?? []).flatMap((v) => [[`product_variants:${v.id}`, { label: v.sku }] as const, [`inventory:${v.id}`, { label: v.sku, href: `${admin}/inventory/${v.id}` }] as const]),
    ...(orders.data ?? []).map((o) => [`orders:${o.id}`, { label: o.number, href: `${admin}/orders/${o.id}` }] as const),
    ...(coupons.data ?? []).map((c) => [`coupons:${c.id}`, { label: c.code, href: `${admin}/coupons/${c.id}` }] as const),
  ]);

  return {
    total: count ?? 0,
    rows: log.map((r) => {
      const changes = (r.changes ?? {}) as Changes;
      const fallback = r.entity === "store_settings" ? r.entity_id : String(changes.code ?? changes.sku ?? changes.name_en ?? "");
      return { id: r.id, at: r.created_at, who: r.actor ? (name.get(r.actor) ?? null) : null, action: r.action, entity: r.entity, target: target.get(owner.get(r.entity_id) ?? `${r.entity}:${r.entity_id}`) ?? { label: fallback }, details: summary(r.action, changes) };
    }),
  };
}
