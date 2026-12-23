import "server-only";
import { cache } from "react";
import { publicDb } from "../supabase/public";
import type { ProductCardData } from "./types";

export const sorts = ["popular", "newest", "price_asc", "price_desc"] as const;
export type Sort = (typeof sorts)[number];
export type CatalogFilter = { query?: string; category?: string; min?: number; max?: number; inStock?: boolean; onSale?: boolean; sort?: Sort; limit?: number; offset?: number };

export async function listProducts(f: CatalogFilter = {}): Promise<{ items: ProductCardData[]; total: number }> {
  const { data, error } = await publicDb().rpc("catalog", {
    p_query: f.query || undefined, p_category: f.category || undefined, p_min: f.min, p_max: f.max,
    p_in_stock: f.inStock ?? false, p_on_sale: f.onSale ?? false, p_sort: f.sort ?? "popular", p_limit: f.limit ?? 12, p_offset: f.offset ?? 0,
  });
  if (error) throw new Error(`catalog: ${error.message}`);
  return { items: (data ?? []) as unknown as ProductCardData[], total: Number(data?.[0]?.total_count ?? 0) };
}

export const listCategories = cache(async () => {
  const { data, error } = await publicDb().from("categories").select("id, slug, name_ar, name_en").order("sort");
  if (error) throw new Error(`categories: ${error.message}`);
  return data;
});

export type Delivery = { standard: number; express: number; free_from: number; standard_days: [number, number]; express_days: [number, number] };
export type Policies = { returns_days: number; warranty_months: Record<string, number>; inspect_before_pay: boolean; areas_ar: string; areas_en: string };
export type StoreInfo = { name_ar: string; name_en: string; support_email: string; support_phone: string };
export type AssistantSettings = { enabled: boolean; suggestions_ar: string[]; suggestions_en: string[] };
export type PublicSettings = { delivery: Delivery; policies: Policies; store: StoreInfo; assistant: AssistantSettings; payments: { cod: boolean } };

export const getSettings = cache(async (): Promise<PublicSettings> => {
  const { data, error } = await publicDb().from("store_settings").select("key, value").eq("is_public", true);
  if (error) throw new Error(`settings: ${error.message}`);
  return Object.fromEntries(data.map((r) => [r.key, r.value])) as unknown as PublicSettings;
});
