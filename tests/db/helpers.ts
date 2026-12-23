import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { parse } from "../../scripts/env-file";

export const env = parse(readFileSync(".env.local", "utf8"));
const url = env.NEXT_PUBLIC_SUPABASE_URL;
if (!/127\.0\.0\.1|localhost/.test(url)) throw new Error("These tests write data. Run them only against a local database.");
const options = { auth: { persistSession: false, autoRefreshToken: false } };
export const system = createClient(url, env.SUPABASE_SECRET_KEY, options);
export const guest = () => createClient(url, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, options);

export async function signIn(email: string, password: string) {
  const db = guest();
  const { data, error } = await db.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return { db, id: data.user.id };
}
export const admin = () => signIn(env.ADMIN_EMAIL, env.ADMIN_PASSWORD);
export const demoAdmin = () => signIn(env.DEMO_ADMIN_EMAIL, env.DEMO_ADMIN_PASSWORD);

export async function customer() {
  const email = `t-${randomUUID()}@test.local`;
  const { error } = await system.auth.admin.createUser({ email, password: "correct-horse-9", email_confirm: true });
  if (error) throw error;
  return signIn(email, "correct-horse-9");
}

export const contact = { full_name: "Test Person", phone: "01000000000", governorate: "Cairo", city: "Nasr City", street: "1 Test Street", email: "" };

/** A throwaway product, so tests never disturb the demo stock. */
export async function product(quantity: number, price = 1000, cost: number | null = 600) {
  const slug = `test-${randomUUID().slice(0, 8)}`;
  const { data: c } = await system.from("categories").select("id").limit(1).single();
  const p = await system.from("products").insert({ category_id: c!.id, slug, name_ar: "اختبار", name_en: "Test" }).select("id").single();
  if (p.error) throw p.error;
  const v = await system.from("product_variants").insert({ product_id: p.data.id, sku: slug, name_ar: "أ", name_en: "A", price }).select("id").single();
  if (v.error) throw v.error;
  await system.from("inventory").insert({ variant_id: v.data.id, quantity });
  if (cost !== null) await system.from("product_cost_history").insert({ variant_id: v.data.id, unit_cost: cost, effective_from: "2020-01-01" });
  return { id: p.data.id as string, variant: v.data.id as string, slug };
}
export async function cart(items: [string, number][], user?: string) {
  const { data, error } = await system.from("carts").insert({ user_id: user ?? null }).select("token").single();
  if (error) throw error;
  for (const [variant, quantity] of items) await must(system.rpc("cart_set_item", { p_token: data.token, p_variant: variant, p_quantity: quantity }));
  return data.token as string;
}
export async function must<T>(q: PromiseLike<{ data: T; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return data;
}
export type Placed = { ok: boolean; error?: string; id: string; number: string; access_token: string; total: number; replayed: boolean };
export const order = (token: string, user: string | null = null, extra: Record<string, unknown> = {}) =>
  must(system.rpc("place_order", { p_token: token, p_user: user, p_contact: contact, p_method: "standard", p_payment: "cod", p_idempotency: randomUUID(), p_locale: "en", p_expected_total: null, ...extra })) as Promise<Placed>;
export const stock = async (variant: string) => (await must(system.from("inventory").select("quantity").eq("variant_id", variant).single()) as { quantity: number }).quantity;
export type Db = SupabaseClient;
