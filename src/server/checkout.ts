"use server";

import { createHash } from "node:crypto";
import { refresh } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cartToken, ensureCart } from "@/lib/cart/server";
import { getPaymentProvider } from "@/lib/payments";
import { systemDb } from "@/lib/supabase/admin";
import { getViewer, userDb } from "@/lib/supabase/server";
import { checkout, fieldErrors, type CheckoutInput } from "@/lib/validation";

export type StockProblem = { variant_id: string; name_ar: string; name_en: string; available: number };
export type CheckoutResult =
  | { ok: false; error: "invalid"; fields: Record<string, string> }
  | { ok: false; error: "stock_changed"; items: StockProblem[] }
  | { ok: false; error: string; minOrder?: number };

type Placed = { ok: boolean; error?: string; id: string; number: string; access_token: string; total: number; replayed: boolean; items?: StockProblem[]; min_order?: number };

type Address = { full_name: string; phone: string; governorate: string; city: string; street: string; notes: string };

/** Saving is a convenience. It must never fail an order that is already placed. */
async function saveNewAddress(userId: string, a: Address) {
  try {
    const db = await userDb();
    const { data, error } = await db.from("addresses").select("id, phone, governorate, city, street").eq("user_id", userId);
    if (error) throw new Error(error.message);
    if (data.some((x) => x.phone === a.phone && x.governorate === a.governorate && x.city === a.city && x.street === a.street)) return;
    const added = await db.from("addresses").insert({ user_id: userId, is_default: data.length === 0, ...a });
    if (added.error) throw new Error(added.error.message);
  } catch (e) {
    console.error(JSON.stringify({ at: "checkout.address", message: e instanceof Error ? e.message : String(e) }));
  }
}

/** Places the order. Redirects to the order page on success, so it only returns when something went wrong. */
export async function placeOrder(input: CheckoutInput): Promise<CheckoutResult> {
  const parsed = checkout.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid", fields: fieldErrors(parsed.error) };
  const d = parsed.data;
  const provider = getPaymentProvider(d.payment);
  if (!provider) return { ok: false, error: "payment_unavailable" };

  let next: string;
  try {
    const viewer = await getViewer();
    // The demo admin account is shared, so its orders are guest orders.
    const userId = viewer && viewer.role !== "demo_admin" ? viewer.id : null;
    const db = systemDb();

    const who = userId ?? createHash("sha256").update((await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "local").digest("hex").slice(0, 24);
    const limit = await db.rpc("hit_rate_limit", { p_key: `order:${who}`, p_limit: 10, p_window_seconds: 3600 });
    if (limit.error) throw new Error(`rate limit: ${limit.error.message}`);
    if (!limit.data) return { ok: false, error: "rate_limited" };

    // A retry must reach the database even with no cart left, so it can answer with the order already made.
    const token = userId ? await ensureCart() : ((await cartToken()) ?? crypto.randomUUID());
    const { data, error } = await db.rpc("place_order", {
      p_token: token,
      p_user: userId as string,
      p_contact: { full_name: d.full_name, phone: d.phone, email: d.email, governorate: d.governorate, city: d.city, street: d.street, notes: d.notes },
      p_method: d.method,
      p_payment: provider.id,
      p_idempotency: d.idempotencyKey,
      p_locale: d.locale,
      p_expected_total: d.expectedTotal,
    });
    if (error) throw new Error(`place_order: ${error.message}`);
    const r = data as unknown as Placed;
    if (!r.ok) {
      // A browser that signed out still holds the account's cart token. Give it a cart of its own.
      if (r.error === "cart_empty") await ensureCart();
      refresh();
      if (r.error === "stock_changed") return { ok: false, error: "stock_changed", items: r.items ?? [] };
      return { ok: false, error: r.error ?? "failed", minOrder: r.min_order };
    }

    if (userId && d.saveAddress && !r.replayed) {
      await saveNewAddress(userId, { full_name: d.full_name, phone: d.phone, governorate: d.governorate, city: d.city, street: d.street, notes: d.notes });
    }
    const { redirectUrl } = await provider.start({ id: r.id, number: r.number, total: r.total, accessToken: r.access_token });
    next = redirectUrl ?? `/${d.locale}/order/${r.access_token}`;
  } catch (e) {
    console.error(JSON.stringify({ at: "checkout.place", message: e instanceof Error ? e.message : String(e) }));
    return { ok: false, error: "failed" };
  }
  refresh();
  redirect(next);
}
