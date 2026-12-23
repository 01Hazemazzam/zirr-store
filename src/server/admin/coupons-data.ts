import "server-only";
import { userDb } from "@/lib/supabase/server";
import type { Database } from "@/lib/database.types";

export type Coupon = Database["public"]["Tables"]["coupons"]["Row"];
export type CouponState = "stateActive" | "stateOff" | "stateExpired" | "stateScheduled" | "stateUsedUp";

export function couponState(c: Coupon, now = Date.now()): CouponState {
  if (!c.is_active) return "stateOff";
  if (c.ends_at && Date.parse(c.ends_at) <= now) return "stateExpired";
  if (c.usage_limit !== null && c.used_count >= c.usage_limit) return "stateUsedUp";
  if (c.starts_at && Date.parse(c.starts_at) > now) return "stateScheduled";
  return "stateActive";
}

export async function listCoupons() {
  const db = await userDb();
  const { data, error } = await db.from("coupons").select("*").order("created_at", { ascending: false }).order("code");
  if (error) throw new Error(`coupons: ${error.message}`);
  return data.map((c) => ({ ...c, state: couponState(c) }));
}

export async function getCoupon(id: string, demoOnly: boolean) {
  const db = await userDb();
  let orders = db.from("orders").select("id, number, status, total, discount, placed_at").eq("coupon_id", id).order("placed_at", { ascending: false }).limit(20);
  if (demoOnly) orders = orders.eq("is_demo", true);
  const [coupon, used] = await Promise.all([db.from("coupons").select("*").eq("id", id).maybeSingle(), orders]);
  if (coupon.error) throw new Error(`coupon: ${coupon.error.message}`);
  return coupon.data ? { coupon: coupon.data, orders: used.data ?? [] } : null;
}
