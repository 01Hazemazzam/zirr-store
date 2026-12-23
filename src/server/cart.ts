"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { ensureCart, readCart } from "@/lib/cart/server";
import { systemDb } from "@/lib/supabase/admin";
import { couponCode, id, quantity } from "@/lib/validation";

export type CartResult =
  | { ok: true; count: number; quantity: number }
  | { ok: false; error: "out_of_stock" | "limited_stock"; count: number; available: number }
  | { ok: false; error: "failed" };
export type CouponResult = { ok: true } | { ok: false; error: string; minOrder?: number };

const line = z.object({ variantId: id, quantity });

function log(at: string, e: unknown) {
  console.error(JSON.stringify({ at, message: e instanceof Error ? e.message : String(e) }));
}

async function write(input: unknown, add: boolean): Promise<CartResult> {
  const parsed = line.safeParse(input);
  if (!parsed.success) return { ok: false, error: "failed" };
  try {
    const token = await ensureCart();
    const { data, error } = await systemDb().rpc("cart_set_item", { p_token: token, p_variant: parsed.data.variantId, p_quantity: parsed.data.quantity, p_add: add });
    if (error) throw new Error(`cart_set_item: ${error.message}`);
    const r = data as { ok: boolean; error?: "out_of_stock" | "limited_stock"; quantity?: number; available?: number };
    const { count } = await readCart();
    refresh();
    return r.ok ? { ok: true, count, quantity: r.quantity ?? 0 } : { ok: false, error: r.error ?? "out_of_stock", count, available: r.available ?? 0 };
  } catch (e) {
    log("cart.write", e);
    return { ok: false, error: "failed" };
  }
}

export async function addToCart(input: { variantId: string; quantity: number }) {
  return write(input, true);
}

/** Sets the quantity of one line. Zero removes it. */
export async function setCartQuantity(input: { variantId: string; quantity: number }) {
  return write(input, false);
}

async function coupon(code: string): Promise<CouponResult> {
  try {
    const token = await ensureCart();
    const { data, error } = await systemDb().rpc("cart_set_coupon", { p_token: token, p_code: code });
    if (error) throw new Error(`cart_set_coupon: ${error.message}`);
    const r = data as { ok: boolean; error?: string; min_order?: number };
    refresh();
    return r.ok ? { ok: true } : { ok: false, error: r.error ?? "failed", minOrder: r.min_order };
  } catch (e) {
    log("cart.coupon", e);
    return { ok: false, error: "failed" };
  }
}

export async function applyCoupon(input: { code: string }): Promise<CouponResult> {
  const parsed = couponCode.safeParse(input?.code);
  return parsed.success ? coupon(parsed.data) : { ok: false, error: "required" };
}

export async function removeCoupon(): Promise<CouponResult> {
  return coupon("");
}
