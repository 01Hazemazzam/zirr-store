import "server-only";
import type { ProductCardData } from "@/lib/catalog/types";
import { userDb } from "@/lib/supabase/server";

// Staff can read other people's rows through row level security, so every read here also filters by the owner.

function must<T>(at: string, { data, error }: { data: T; error: { message: string } | null }) {
  if (error) throw new Error(`${at}: ${error.message}`);
  return data;
}

export async function getProfile(userId: string) {
  return must("profile", await (await userDb()).from("profiles").select("full_name, phone").eq("id", userId).maybeSingle());
}

export async function getAddresses(userId: string) {
  return must("addresses", await (await userDb())
    .from("addresses")
    .select("id, label, full_name, phone, governorate, city, street, notes, is_default")
    .eq("user_id", userId)
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: false })) ?? [];
}

export async function getOrders(userId: string) {
  return must("orders", await (await userDb())
    .from("orders")
    .select("id, number, status, placed_at, total, order_items(id, name_ar, name_en, image)")
    .eq("user_id", userId)
    .order("placed_at", { ascending: false })) ?? [];
}

/** Null when the number is unknown or belongs to someone else. Staff notes are not selected. */
export async function getOrder(userId: string, number: string) {
  if (!/^ZR-\d{1,12}$/.test(number)) return null;
  return must("order", await (await userDb())
    .from("orders")
    .select("id, number, status, placed_at, contact_name, phone, email, governorate, city, street, address_notes, delivery_method, subtotal, discount, delivery_fee, total, coupon_code, order_items(id, name_ar, name_en, variant_ar, variant_en, image, quantity, line_total), payments(status), order_events(to_status, created_at)")
    .eq("user_id", userId)
    .eq("number", number)
    .maybeSingle());
}

/** Saved products, newest first. One that was hidden since has no `product`. */
export async function getWishlist(userId: string): Promise<{ id: string; product: ProductCardData | null }[]> {
  const db = await userDb();
  const list = must("wishlist", await db.from("wishlists").select("id").eq("user_id", userId).maybeSingle());
  if (!list) return [];
  const items = must("wishlist items", await db
    .from("wishlist_items")
    .select("product_id, products(slug, name_ar, name_en, tagline_ar, tagline_en, is_active, created_at, product_images(path, sort), product_variants(id, price, compare_at_price, sort, is_active))")
    .eq("wishlist_id", list.id)
    .order("created_at", { ascending: false })) ?? [];
  const variantIds = items.flatMap((i) => i.products?.product_variants.map((v) => v.id) ?? []);
  const stock = variantIds.length ? must("availability", await db.from("variant_availability").select("variant_id, in_stock, is_low").in("variant_id", variantIds)) ?? [] : [];

  return items.map((i) => {
    const p = i.products;
    const variants = (p?.product_variants ?? []).filter((v) => v.is_active).map((v) => ({ ...v, stock: stock.find((s) => s.variant_id === v.id) }));
    // The same version the catalog card shows: in stock first, then cheapest.
    const v = variants.sort((a, b) => Number(!!b.stock?.in_stock) - Number(!!a.stock?.in_stock) || a.price - b.price || a.sort - b.sort)[0];
    if (!p?.is_active || !v) return { id: i.product_id, product: null };
    const images = [...p.product_images].sort((a, b) => a.sort - b.sort);
    const inStock = variants.some((x) => x.stock?.in_stock);
    return {
      id: i.product_id,
      product: {
        id: i.product_id, slug: p.slug, name_ar: p.name_ar, name_en: p.name_en, tagline_ar: p.tagline_ar, tagline_en: p.tagline_en,
        category: "", category_ar: "", category_en: "", attributes: {}, specs: [],
        image: images[0]?.path ?? null, image_2: images[1]?.path ?? null,
        price: v.price, compare_at_price: v.compare_at_price, variant_id: v.id, variant_count: variants.length,
        in_stock: inStock, is_low: inStock && variants.every((x) => x.stock?.is_low || !x.stock?.in_stock), is_featured: false, created_at: p.created_at,
      },
    };
  });
}
