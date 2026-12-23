"use server";

import { refresh, revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormResult, FormValues } from "@/components/account/result";
import { isLocale, type Locale } from "@/lib/i18n";
import { getViewer, userDb } from "@/lib/supabase/server";
import { checkout, fieldErrors, id, phone } from "@/lib/validation";

const profileInput = z.object({
  full_name: z.string("full_name").trim().min(2, "full_name").max(120, "too_long"),
  phone: z.union([z.string().trim().length(0).transform(() => null), phone], "phone"),
});
const addressInput = checkout
  .pick({ full_name: true, phone: true, governorate: true, city: true, street: true, notes: true })
  .extend({ label: z.string().trim().max(40, "too_long") });

const fail = (error: string): FormResult => ({ ok: false, error });
const invalid = (e: z.ZodError): FormResult => ({ ok: false, error: "invalid", fields: fieldErrors(e) });

type Writer = { db: Awaited<ReturnType<typeof userDb>>; userId: string };

/** Every write goes through here, so the shared demo account is refused before anything is touched. */
async function write(at: string, run: (w: Writer) => Promise<FormResult>): Promise<FormResult> {
  try {
    const viewer = await getViewer();
    if (!viewer) return fail("sign_in");
    if (viewer.role === "demo_admin") return fail("read_only");
    return await run({ db: await userDb(), userId: viewer.id });
  } catch (e) {
    console.error(JSON.stringify({ at, message: e instanceof Error ? e.message : String(e) }));
    return fail("failed");
  }
}

function must<T>({ data, error }: { data: T; error: { message: string } | null }) {
  if (error) throw new Error(error.message);
  return data;
}

export async function updateProfile(values: FormValues): Promise<FormResult> {
  return write("account.profile", async ({ db, userId }) => {
    const parsed = profileInput.safeParse(values);
    if (!parsed.success) return invalid(parsed.error);
    must(await db.from("profiles").update(parsed.data).eq("id", userId));
    refresh();
    return { ok: true, message: "saved" };
  });
}

/** Adds an address, or changes the one with this id. */
export async function saveAddress(locale: Locale, addressId: string | null, values: FormValues): Promise<FormResult> {
  return write("account.address.save", async ({ db, userId }) => {
    const parsed = addressInput.safeParse(values);
    if (!parsed.success) return invalid(parsed.error);
    if (addressId === null) {
      const existing = must(await db.from("addresses").select("id").eq("user_id", userId).limit(1));
      must(await db.from("addresses").insert({ ...parsed.data, user_id: userId, is_default: !existing?.length }));
    } else {
      if (!id.safeParse(addressId).success) return fail("not_found");
      const changed = must(await db.from("addresses").update(parsed.data).eq("id", addressId).eq("user_id", userId).select("id"));
      if (!changed?.length) return fail("not_found");
    }
    return { ok: true, to: `/${isLocale(locale) ? locale : "ar"}/account/addresses` };
  });
}

export async function setDefaultAddress(addressId: string): Promise<FormResult> {
  return write("account.address.default", async ({ db, userId }) => {
    if (!id.safeParse(addressId).success) return fail("not_found");
    // The database function clears the old default first, so make sure the new one is really theirs.
    const own = must(await db.from("addresses").select("id").eq("id", addressId).eq("user_id", userId).maybeSingle());
    if (!own) return fail("not_found");
    must(await db.rpc("set_default_address", { p_address: addressId }));
    refresh();
    return { ok: true };
  });
}

export async function deleteAddress(addressId: string): Promise<FormResult> {
  return write("account.address.delete", async ({ db, userId }) => {
    if (!id.safeParse(addressId).success) return fail("not_found");
    const gone = must(await db.from("addresses").delete().eq("id", addressId).eq("user_id", userId).select("is_default"));
    if (gone?.[0]?.is_default) {
      const next = must(await db.from("addresses").select("id").eq("user_id", userId).order("created_at", { ascending: false }).limit(1).maybeSingle());
      if (next) must(await db.rpc("set_default_address", { p_address: next.id }));
    }
    refresh();
    return { ok: true };
  });
}

export async function cancelOrder(orderId: string): Promise<FormResult> {
  return write("account.order.cancel", async ({ db }) => {
    if (!id.safeParse(orderId).success) return fail("not_found");
    const r = must(await db.rpc("cancel_my_order", { p_order: orderId })) as { ok: boolean; error?: string };
    // A refusal must not re-render the page: the button that shows the reason would go with it.
    if (!r.ok) return fail(r.error === "too_late_to_cancel" ? "too_late" : "not_found");
    // Stock went back, so the storefront must show it.
    revalidatePath("/", "layout");
    return { ok: true };
  });
}
