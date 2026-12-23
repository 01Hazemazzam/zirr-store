"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { Json } from "@/lib/database.types";
import { guardWrite, logError } from "./guard";
import { fail, invalid, type ActionResult } from "./result";
import { amount, checkbox, text, values, whole } from "./zod";

export type SettingsGroup = "delivery" | "policies" | "store" | "assistant";

const days = { standard_min: whole(0, 60), standard_max: whole(0, 60), express_min: whole(0, 60), express_max: whole(0, 60) };
const categories = ["laptops", "phones", "tablets", "audio", "monitors", "accessories"] as const;
const lines = z.string().default("").transform((v) => v.split(/\r?\n/).map((s) => s.trim()).filter(Boolean)).pipe(z.array(z.string()).max(6, "too_long").refine((all) => all.every((s) => s.length <= 120), "too_long"));

const groups = {
  delivery: z.object({ standard: amount(0, 100000), express: amount(0, 100000), free_from: amount(0), ...days }).superRefine((v, ctx) => {
    for (const k of ["standard", "express"] as const) if (v[`${k}_min`] > v[`${k}_max`]) ctx.addIssue({ code: "custom", path: [`${k}_max`], message: "days_order" });
  }).transform(({ standard_min, standard_max, express_min, express_max, ...v }) => ({ ...v, standard_days: [standard_min, standard_max], express_days: [express_min, express_max] })),
  policies: z.object({ returns_days: whole(0, 365), inspect_before_pay: checkbox, areas_ar: text(200, 2), areas_en: text(200, 2), ...Object.fromEntries(categories.map((c) => [`warranty_${c}`, whole(0, 120)])) })
    .transform((v) => {
      const all = v as Record<string, unknown>;
      return { returns_days: v.returns_days, inspect_before_pay: v.inspect_before_pay, areas_ar: v.areas_ar, areas_en: v.areas_en, warranty_months: Object.fromEntries(categories.map((c) => [c, all[`warranty_${c}`] as number])) };
    }),
  store: z.object({
    support_email: z.union([z.literal(""), z.string().trim().max(120, "too_long").pipe(z.email("bad_email"))], "bad_email"),
    support_phone: z.string().trim().regex(/^(\+?[0-9 ]{5,20})?$/, "bad_phone"),
  }),
  assistant: z.object({ enabled: checkbox, suggestions_ar: lines, suggestions_en: lines }),
};

export async function saveSettings(group: SettingsGroup, form: FormData): Promise<ActionResult> {
  const g = await guardWrite();
  if (!g.ok) return fail(g.error);
  if (!Object.hasOwn(groups, group)) return fail("not_found");
  const p = groups[group].safeParse(values(form));
  if (!p.success) return invalid(p.error);
  const now = await g.db.from("store_settings").select("value").eq("key", group).maybeSingle();
  if (now.error) {
    logError("settings", now.error.message);
    return fail("failed");
  }
  // Keys this form does not show are kept.
  const value = { ...(now.data?.value as Record<string, Json> | undefined), ...p.data } as Json;
  const { data, error } = await g.db.from("store_settings").upsert({ key: group, value, is_public: true }).select("key");
  if (error) logError("settings", error.message);
  if (error || !data?.length) return fail("failed");
  revalidatePath("/", "layout");
  return { ok: true };
}
