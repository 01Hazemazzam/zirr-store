"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { guardWrite, logError } from "./guard";
import { fail, invalid, type ActionResult } from "./result";

const schema = z.object({
  order: z.uuid("not_found"),
  to: z.enum(["confirmed", "processing", "shipped", "delivered", "cancelled", "refunded"], "failed"),
  note: z.string().trim().max(500, "too_long"),
  restock: z.enum(["yes", "no"], "required").optional(),
}).refine((v) => v.to !== "refunded" || v.restock, { path: ["restock"], message: "required" });

export async function setOrderStatus(order: string, to: string, form: FormData): Promise<ActionResult> {
  const g = await guardWrite();
  if (!g.ok) return fail(g.error);
  const p = schema.safeParse({ order, to, note: form.get("note") ?? "", restock: form.get("restock") ?? undefined });
  if (!p.success) return invalid(p.error);
  const { data, error } = await g.db.rpc("admin_set_order_status", { p_order: p.data.order, p_to: p.data.to, p_note: p.data.note, p_restock: p.data.restock === "yes" });
  if (error) {
    logError("order_status", error.message);
    return fail("failed");
  }
  const r = data as { ok: boolean; error?: string };
  if (!r.ok) return fail(r.error === "status_not_allowed" ? "status_not_allowed" : "not_found");
  revalidatePath("/", "layout");
  return { ok: true };
}
