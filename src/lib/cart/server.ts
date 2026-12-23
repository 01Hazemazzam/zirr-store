import "server-only";
import { cookies } from "next/headers";
import { systemDb } from "../supabase/admin";
import { getViewer } from "../supabase/server";
import { emptyCart, type CartSummary, type DeliveryMethod } from "./types";

const COOKIE = "cart";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function cartToken(): Promise<string | null> {
  const v = (await cookies()).get(COOKIE)?.value;
  return v && uuid.test(v) ? v : null;
}
async function remember(token: string) {
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && !process.env.NEXT_PUBLIC_SITE_URL?.startsWith("http://localhost"), path: "/", maxAge: 60 * 60 * 24 * 60 });
}

/** Finds or creates the cart. Call only from a server action or route handler, because it may set a cookie. */
export async function ensureCart(): Promise<string> {
  const db = systemDb();
  const [token, viewer] = [await cartToken(), await getViewer()];
  // The demo admin account is shared by every visitor, so it shops as a guest.
  if (viewer && viewer.role !== "demo_admin") {
    const { data, error } = await db.rpc("cart_claim", { p_token: token ?? crypto.randomUUID(), p_user: viewer.id });
    if (error || !data) throw new Error(`cart_claim: ${error?.message}`);
    if (data !== token) await remember(data);
    return data;
  }
  if (token) {
    const { data } = await db.from("carts").select("token").eq("token", token).is("user_id", null).maybeSingle();
    if (data) return token;
  }
  const { data, error } = await db.from("carts").insert({}).select("token").single();
  if (error) throw new Error(`cart: ${error.message}`);
  await remember(data.token);
  return data.token;
}

export async function readCart(method: DeliveryMethod = "standard"): Promise<CartSummary> {
  const token = await cartToken();
  if (!token) return emptyCart;
  const { data, error } = await systemDb().rpc("cart_summary", { p_token: token, p_method: method });
  if (error) throw new Error(`cart_summary: ${error.message}`);
  return (data as unknown as CartSummary) ?? emptyCart;
}

export async function forgetCart() {
  (await cookies()).delete(COOKIE);
}
