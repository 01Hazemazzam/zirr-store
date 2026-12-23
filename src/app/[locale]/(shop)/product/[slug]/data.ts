import "server-only";
import { cache } from "react";
import type { Spec } from "@/lib/catalog/types";
import { publicDb } from "@/lib/supabase/public";

export type Variant = {
  id: string; sku: string; name_ar: string; name_en: string;
  price: number; compare_at_price: number | null;
  in_stock: boolean; is_low: boolean; max: number;
};

/** One visible product with its versions. Read as an anonymous visitor, so hidden products are 404 for everyone. */
export const getProduct = cache(async (slug: string) => {
  const db = publicDb();
  const { data: p, error } = await db
    .from("products")
    .select("id, slug, name_ar, name_en, tagline_ar, tagline_en, description_ar, description_en, specs, categories(slug, name_ar, name_en), product_images(path, alt_ar, alt_en, sort), product_variants(id, sku, name_ar, name_en, price, compare_at_price, sort, is_active)")
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();
  if (error) throw new Error(`product: ${error.message}`);
  if (!p) return null;
  const listed = p.product_variants.filter((v) => v.is_active);
  if (!listed.length || !p.categories) return null;
  const stock = await db.from("variant_availability").select("variant_id, in_stock, is_low, max_quantity").in("variant_id", listed.map((v) => v.id));
  if (stock.error) throw new Error(`availability: ${stock.error.message}`);
  const variants: Variant[] = listed
    .sort((a, b) => a.sort - b.sort || a.price - b.price)
    .map((v) => {
      const s = stock.data.find((x) => x.variant_id === v.id);
      return { id: v.id, sku: v.sku, name_ar: v.name_ar, name_en: v.name_en, price: v.price, compare_at_price: v.compare_at_price, in_stock: s?.in_stock ?? false, is_low: s?.is_low ?? false, max: s?.max_quantity ?? 0 };
    });
  return {
    id: p.id, slug: p.slug, name_ar: p.name_ar, name_en: p.name_en, tagline_ar: p.tagline_ar, tagline_en: p.tagline_en,
    description_ar: p.description_ar, description_en: p.description_en,
    specs: p.specs as unknown as Spec[],
    category: p.categories,
    images: [...p.product_images].sort((a, b) => a.sort - b.sort),
    variants,
  };
});

/** The same choice the catalog card makes, so the price does not change on the way in. */
export const defaultVariant = (variants: Variant[]) => [...variants].sort((a, b) => Number(b.in_stock) - Number(a.in_stock) || a.price - b.price)[0];
