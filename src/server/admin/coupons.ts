"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isLocale, type Locale } from "@/lib/i18n";
import { fromCairoLocal } from "./cairo";
import { guardWrite, logError } from "./guard";
import { fail, invalid, type ActionResult } from "./result";
import { amount, checkbox, optionalAmount, optionalWhole, values } from "./zod";

const moment = z.string().default("").transform((v, ctx) => {
  if (!v) return null;
  const d = fromCairoLocal(v);
  if (!d) ctx.addIssue({ code: "custom", message: "bad_date" });
  return d?.toISOString() ?? null;
});

/** The same limits as the checks on the coupons table. */
const schema = z.object({
  code: z.string().trim().toUpperCase().min(1, "required").regex(/^[A-Z0-9_-]{3,24}$/, "bad_code"),
  type: z.enum(["percent", "fixed"], "required"),
  value: amount(0.01),
  max_discount: optionalAmount(0.01),
  min_order: optionalAmount(0),
  starts_at: moment,
  ends_at: moment,
  usage_limit: optionalWhole(1, 1_000_000),
  per_customer_limit: optionalWhole(1, 1000),
  is_active: checkbox,
}).superRefine((v, ctx) => {
  if (v.type === "percent" && v.value > 90) ctx.addIssue({ code: "custom", path: ["value"], message: "percent_max" });
  if (v.starts_at && v.ends_at && v.ends_at <= v.starts_at) ctx.addIssue({ code: "custom", path: ["ends_at"], message: "end_before_start" });
});

export async function saveCoupon(locale: Locale, id: string | null, form: FormData): Promise<ActionResult> {
  const g = await guardWrite();
  if (!g.ok) return fail(g.error);
  const p = schema.safeParse(values(form));
  if (!p.success) return invalid(p.error);
  const row = { ...p.data, min_order: p.data.min_order ?? 0 };

  if (id) {
    if (!z.uuid().safeParse(id).success) return fail("not_found");
    const now = await g.db.from("coupons").select("code, used_count").eq("id", id).maybeSingle();
    if (!now.data) return fail("not_found");
    if (now.data.code !== row.code) {
      const used = await g.db.from("orders").select("id", { count: "exact", head: true }).eq("coupon_id", id);
      if (now.data.used_count > 0 || used.count) return fail("check_fields", { code: "code_locked" });
    }
  }
  const { data, error } = id ? await g.db.from("coupons").update(row).eq("id", id).select("id") : await g.db.from("coupons").insert(row).select("id");
  if (error?.code === "23505") return fail("check_fields", { code: "code_taken" });
  if (error) logError("coupon", error.message);
  if (error || !data?.length) return fail("failed");
  revalidatePath("/", "layout");
  return id ? { ok: true } : { ok: true, href: `/${isLocale(locale) ? locale : "ar"}/admin/coupons` };
}

export async function setCouponActive(id: string, active: boolean): Promise<ActionResult> {
  const g = await guardWrite();
  if (!g.ok) return fail(g.error);
  if (!z.uuid().safeParse(id).success) return fail("not_found");
  const { data, error } = await g.db.from("coupons").update({ is_active: active === true }).eq("id", id).select("id");
  if (error) logError("coupon_active", error.message);
  if (error || !data?.length) return fail("failed");
  revalidatePath("/", "layout");
  return { ok: true };
}
