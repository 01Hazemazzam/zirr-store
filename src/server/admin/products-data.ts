import "server-only";
import { userDb } from "@/lib/supabase/server";
import { normalize } from "@/lib/text";
import type { Attributes, Spec } from "@/lib/catalog/types";

export async function listCategoryOptions() {
  const db = await userDb();
  const { data, error } = await db.from("categories").select("id, slug, name_ar, name_en").order("sort");
  if (error) throw new Error(`categories: ${error.message}`);
  return data;
}

export async function listAdminProducts(f: { q?: string; category?: string; status?: string }) {
  const db = await userDb();
  const { data, error } = await db.from("products")
    .select("id, slug, name_ar, name_en, is_active, is_featured, categories!inner(slug, name_ar, name_en), product_variants(sku, price, is_active, inventory(quantity)), product_images(path, sort)")
    .order("created_at", { ascending: false }).order("name_en").limit(1000);
  if (error) throw new Error(`products: ${error.message}`);
  const q = normalize(f.q?.trim() ?? "");
  return data
    .filter((p) => !f.category || p.categories.slug === f.category)
    .filter((p) => (f.status === "visible" ? p.is_active : f.status === "hidden" ? !p.is_active : true))
    .filter((p) => !q || normalize(`${p.name_ar} ${p.name_en} ${p.product_variants.map((v) => v.sku).join(" ")}`).includes(q))
    .map((p) => {
      const shown = p.product_variants.filter((v) => v.is_active);
      const prices = (shown.length ? shown : p.product_variants).map((v) => v.price);
      return {
        ...p,
        price: prices.length ? Math.min(...prices) : null,
        ranged: new Set(prices).size > 1,
        stock: p.product_variants.reduce((n, v) => n + (v.inventory?.quantity ?? 0), 0),
        image: [...p.product_images].sort((a, b) => a.sort - b.sort)[0]?.path ?? null,
      };
    });
}

export async function getAdminProduct(id: string) {
  const db = await userDb();
  const { data: p, error } = await db.from("products")
    .select("*, categories!inner(slug), product_images(*), product_variants(*, inventory(quantity), product_cost_history(unit_cost, effective_from))")
    .eq("id", id).maybeSingle();
  if (error) throw new Error(`product: ${error.message}`);
  if (!p) return null;
  const ordered = await db.from("order_items").select("variant_id").eq("product_id", id).limit(10000);
  const sold = new Set((ordered.data ?? []).map((i) => i.variant_id));
  const now = Date.now();
  return {
    ...p,
    specs: p.specs as unknown as Spec[],
    attributes: p.attributes as unknown as Attributes,
    hasOrders: sold.size > 0,
    images: [...p.product_images].sort((a, b) => a.sort - b.sort || a.created_at.localeCompare(b.created_at)),
    variants: [...p.product_variants]
      .sort((a, b) => a.sort - b.sort || a.price - b.price || a.sku.localeCompare(b.sku))
      .map((v) => ({
        ...v,
        stock: v.inventory?.quantity ?? 0,
        cost: v.product_cost_history.filter((c) => Date.parse(c.effective_from) <= now).sort((a, b) => b.effective_from.localeCompare(a.effective_from))[0]?.unit_cost ?? null,
        hasOrders: sold.has(v.id),
      })),
  };
}
export type AdminProduct = NonNullable<Awaited<ReturnType<typeof getAdminProduct>>>;
