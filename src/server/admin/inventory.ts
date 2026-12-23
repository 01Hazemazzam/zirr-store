"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { guardWrite, logError } from "./guard";
import { fail, invalid, type ActionResult } from "./result";
import { text, values, whole } from "./zod";

const id = z.uuid("not_found");
const adjustSchema = z.object({
  variant: id,
  reason: z.enum(["restock", "correction", "damage"], "required"),
  direction: z.enum(["add", "remove"], "required").optional(),
  quantity: whole(1, 10000),
  note: text(240),
}).refine((v) => v.reason !== "correction" || v.direction, { path: ["direction"], message: "required" });

export async function adjustStock(variant: string, form: FormData): Promise<ActionResult> {
  const g = await guardWrite();
  if (!g.ok) return fail(g.error);
  const p = adjustSchema.safeParse({ note: "", ...values(form), variant });
  if (!p.success) return invalid(p.error);
  const { reason, direction, quantity, note } = p.data;
  const remove = reason === "damage" || (reason === "correction" && direction === "remove");
  const { data, error } = await g.db.rpc("admin_adjust_stock", { p_variant: variant, p_delta: remove ? -quantity : quantity, p_reason: reason, p_note: note });
  if (error) {
    logError("adjust_stock", error.message);
    return fail("failed");
  }
  const r = data as { ok: boolean; error?: string };
  if (!r.ok) {
    if (r.error === "below_zero") return fail("check_fields", { quantity: "below_zero" });
    return fail(r.error === "bad_adjustment" ? "bad_adjustment" : "not_found");
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function setThreshold(variant: string, form: FormData): Promise<ActionResult> {
  const g = await guardWrite();
  if (!g.ok) return fail(g.error);
  const p = z.object({ variant: id, threshold: whole(0, 10000) }).safeParse({ ...values(form), variant });
  if (!p.success) return invalid(p.error);
  const { data, error } = await g.db.from("inventory").update({ low_stock_threshold: p.data.threshold }).eq("variant_id", variant).select("variant_id");
  if (error) logError("threshold", error.message);
  if (error || !data?.length) return fail("failed");
  revalidatePath("/", "layout");
  return { ok: true };
}
