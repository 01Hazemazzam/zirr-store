"use server";

import { refresh } from "next/cache";
import { getViewer, userDb } from "@/lib/supabase/server";
import { id } from "@/lib/validation";

export type WishlistResult = { ok: true; saved: boolean } | { ok: false; error: "sign_in" | "read_only" | "failed" };

async function wishlistId(userId: string, create: boolean) {
  const db = await userDb();
  const find = () => db.from("wishlists").select("id").eq("user_id", userId).maybeSingle();
  const found = await find();
  if (found.error) throw new Error(`wishlist: ${found.error.message}`);
  if (found.data || !create) return found.data?.id ?? null;
  const made = await db.from("wishlists").insert({ user_id: userId }).select("id").single();
  if (!made.error) return made.data.id;
  // Another request created it first.
  const again = await find();
  if (again.data) return again.data.id;
  throw new Error(`wishlist: ${made.error.message}`);
}

/** Saves the product to the signed-in person's wishlist, or takes it out. */
export async function toggleWishlist(productId: string): Promise<WishlistResult> {
  if (!id.safeParse(productId).success) return { ok: false, error: "failed" };
  try {
    const viewer = await getViewer();
    if (!viewer) return { ok: false, error: "sign_in" };
    if (viewer.role === "demo_admin") return { ok: false, error: "read_only" };
    const list = await wishlistId(viewer.id, true);
    const db = await userDb();
    const removed = await db.from("wishlist_items").delete().eq("wishlist_id", list!).eq("product_id", productId).select("product_id");
    if (removed.error) throw new Error(`wishlist remove: ${removed.error.message}`);
    if (removed.data.length) {
      refresh();
      return { ok: true, saved: false };
    }
    const added = await db.from("wishlist_items").insert({ wishlist_id: list!, product_id: productId });
    if (added.error && added.error.code !== "23505") throw new Error(`wishlist add: ${added.error.message}`);
    refresh();
    return { ok: true, saved: true };
  } catch (e) {
    console.error(JSON.stringify({ at: "wishlist.toggle", message: e instanceof Error ? e.message : String(e) }));
    return { ok: false, error: "failed" };
  }
}

/** Takes the product out. Unlike the toggle, pressing twice cannot put it back. */
export async function removeFromWishlist(productId: string): Promise<WishlistResult> {
  if (!id.safeParse(productId).success) return { ok: false, error: "failed" };
  try {
    const viewer = await getViewer();
    if (!viewer) return { ok: false, error: "sign_in" };
    if (viewer.role === "demo_admin") return { ok: false, error: "read_only" };
    const list = await wishlistId(viewer.id, false);
    if (list) {
      const { error } = await (await userDb()).from("wishlist_items").delete().eq("wishlist_id", list).eq("product_id", productId);
      if (error) throw new Error(`wishlist remove: ${error.message}`);
    }
    refresh();
    return { ok: true, saved: false };
  } catch (e) {
    console.error(JSON.stringify({ at: "wishlist.remove", message: e instanceof Error ? e.message : String(e) }));
    return { ok: false, error: "failed" };
  }
}

export async function isWishlisted(productId: string): Promise<boolean> {
  if (!id.safeParse(productId).success) return false;
  // The heart is an extra. Its failure must never take the product page down.
  try {
    const viewer = await getViewer();
    if (!viewer) return false;
    const list = await wishlistId(viewer.id, false);
    if (!list) return false;
    const { data, error } = await (await userDb()).from("wishlist_items").select("product_id").eq("wishlist_id", list).eq("product_id", productId).maybeSingle();
    if (error) throw new Error(`wishlist read: ${error.message}`);
    return !!data;
  } catch (e) {
    console.error(JSON.stringify({ at: "wishlist.read", message: e instanceof Error ? e.message : String(e) }));
    return false;
  }
}
