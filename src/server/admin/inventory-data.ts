import "server-only";
import { userDb } from "@/lib/supabase/server";
import { normalize } from "@/lib/text";

export const MOVES_PER_PAGE = 20;
export type StockState = "ok" | "low" | "out";

export const stockState = (quantity: number, threshold: number): StockState => (quantity === 0 ? "out" : quantity <= threshold ? "low" : "ok");

const fields = "id, sku, name_ar, name_en, is_active, sort, products!inner(id, name_ar, name_en, is_active), inventory!inner(quantity, low_stock_threshold)";

/** A small catalog, so filtering happens here: the database cannot compare two columns through the API. */
export async function listStock(f: { q?: string; state?: string }) {
  const db = await userDb();
  const { data, error } = await db.from("product_variants").select(fields).limit(1000);
  if (error) throw new Error(`stock: ${error.message}`);
  const q = normalize(f.q?.trim() ?? "");
  const all = data
    .map((v) => ({ ...v, quantity: v.inventory.quantity, threshold: v.inventory.low_stock_threshold, state: stockState(v.inventory.quantity, v.inventory.low_stock_threshold) }))
    .filter((v) => !q || normalize(`${v.products.name_ar} ${v.products.name_en} ${v.sku} ${v.name_ar} ${v.name_en}`).includes(q))
    .sort((a, b) => a.products.name_en.localeCompare(b.products.name_en) || a.sort - b.sort || a.sku.localeCompare(b.sku));
  const counts = { all: all.length, low: all.filter((v) => v.state === "low").length, out: all.filter((v) => v.state === "out").length };
  const state = f.state === "low" || f.state === "out" ? f.state : null;
  return { rows: state ? all.filter((v) => v.state === state) : all, counts, state };
}

export async function getStock(variantId: string, page: number) {
  const db = await userDb();
  const from = (page - 1) * MOVES_PER_PAGE;
  const [variant, moves] = await Promise.all([
    db.from("product_variants").select(fields).eq("id", variantId).maybeSingle(),
    db.from("inventory_movements").select("*, orders(number)", { count: "exact" }).eq("variant_id", variantId).order("created_at", { ascending: false }).order("id", { ascending: false }).range(from, from + MOVES_PER_PAGE - 1),
  ]);
  if (variant.error) throw new Error(`stock: ${variant.error.message}`);
  if (!variant.data) return null;
  const actors = [...new Set((moves.data ?? []).map((m) => m.actor).filter((a): a is string => !!a))];
  const names = actors.length ? await db.from("profiles").select("id, full_name").in("id", actors) : { data: [] };
  return { variant: variant.data, moves: moves.data ?? [], total: moves.count ?? 0, names: new Map((names.data ?? []).map((n) => [n.id, n.full_name])) };
}
