"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { attributesByCategory, isBoolean, isNumber, uses } from "@/components/admin/attributes";
import { isLocale, type Locale } from "@/lib/i18n";
import type { Database, Json } from "@/lib/database.types";
import { guardWrite, logError } from "./guard";
import { removeFiles } from "./images";
import { fail, invalid, type ActionResult } from "./result";
import { amount, checkbox, optionalAmount, text, values, whole } from "./zod";

type Db = Extract<Awaited<ReturnType<typeof guardWrite>>, { ok: true }>["db"];

const uuid = z.uuid();
const safeLocale = (l: Locale) => (isLocale(l) ? l : "ar");
const done = (href?: string): ActionResult => {
  revalidatePath("/", "layout");
  return { ok: true, href };
};
const broke = (at: string, message: string) => {
  logError(at, message);
  return fail("failed");
};

const versionShape = {
  sku: z.string().trim().min(1, "required").max(40, "too_long").regex(/^[A-Za-z0-9._-]+$/, "bad_sku"),
  variant_ar: text(80, 1),
  variant_en: text(80, 1),
  price: amount(0.01),
  compare_at_price: optionalAmount(0.01),
  cost: optionalAmount(0),
};
const cheaper = (v: { price: number; compare_at_price: number | null }) => v.compare_at_price === null || v.compare_at_price > v.price;
const cheaperError = { path: ["compare_at_price"], message: "compare_le_price" };

const createSchema = z.object({
  name_ar: text(160, 1),
  name_en: text(160, 1),
  slug: z.string().trim().min(1, "required").max(80, "too_long").regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "bad_slug"),
  category_id: z.uuid("required"),
  ...versionShape,
}).refine(cheaper, cheaperError);

/** A new cost is a new history row, so past orders keep what they cost. */
async function recordCost(db: Db, variant: string, cost: number | null) {
  if (cost === null) return null;
  const last = await db.from("product_cost_history").select("unit_cost").eq("variant_id", variant).lte("effective_from", new Date().toISOString()).order("effective_from", { ascending: false }).limit(1).maybeSingle();
  if (last.data && Number(last.data.unit_cost) === cost) return null;
  return (await db.from("product_cost_history").insert({ variant_id: variant, unit_cost: cost })).error;
}

type Version = { sku: string; variant_ar: string; variant_en: string; price: number; compare_at_price: number | null; cost: number | null };

/** A version needs its stock row to be sellable, so a half made one is removed. */
async function addVersion(db: Db, product: string, v: Version, sort: number): Promise<ActionResult | null> {
  const row = await db.from("product_variants").insert({ product_id: product, sku: v.sku, name_ar: v.variant_ar, name_en: v.variant_en, price: v.price, compare_at_price: v.compare_at_price, sort }).select("id").single();
  if (row.error) return row.error.code === "23505" ? fail("check_fields", { sku: "sku_taken" }) : broke("add_version", row.error.message);
  const stock = await db.from("inventory").insert({ variant_id: row.data.id, quantity: 0 });
  const error = stock.error ?? (await recordCost(db, row.data.id, v.cost));
  if (error) {
    await db.from("product_variants").delete().eq("id", row.data.id);
    return broke("add_version_stock", error.message);
  }
  return null;
}

export async function createProduct(locale: Locale, form: FormData): Promise<ActionResult> {
  const g = await guardWrite();
  if (!g.ok) return fail(g.error);
  const p = createSchema.safeParse(values(form));
  if (!p.success) return invalid(p.error);
  const { name_ar, name_en, slug, category_id, ...version } = p.data;
  // Asked first, so a taken SKU does not leave "added, then deleted" in the activity log.
  const taken = await g.db.from("product_variants").select("id").eq("sku", version.sku).maybeSingle();
  if (taken.data) return fail("check_fields", { sku: "sku_taken" });
  const row = await g.db.from("products").insert({ name_ar, name_en, slug, category_id, is_active: false }).select("id").single();
  if (row.error) return row.error.code === "23505" ? fail("check_fields", { slug: "slug_taken" }) : broke("create_product", row.error.message);
  const failed = await addVersion(g.db, row.data.id, version, 0);
  if (failed) {
    await g.db.from("products").delete().eq("id", row.data.id);
    return failed;
  }
  return done(`/${safeLocale(locale)}/admin/products/${row.data.id}`);
}

async function updateProduct(db: Db, id: string, change: Database["public"]["Tables"]["products"]["Update"]): Promise<ActionResult> {
  const { data, error } = await db.from("products").update(change).eq("id", id).select("id");
  if (error) return broke("update_product", error.message);
  return data.length ? done() : fail("not_found");
}

const basicsSchema = z.object({
  name_ar: text(160, 1),
  name_en: text(160, 1),
  category_id: z.uuid("required"),
  tagline_ar: text(200),
  tagline_en: text(200),
  description_ar: text(4000),
  description_en: text(4000),
  is_active: checkbox,
  is_featured: checkbox,
});

export async function saveBasics(id: string, form: FormData): Promise<ActionResult> {
  const g = await guardWrite();
  if (!g.ok) return fail(g.error);
  if (!uuid.safeParse(id).success) return fail("not_found");
  const p = basicsSchema.safeParse(values(form));
  if (!p.success) return invalid(p.error);
  if (p.data.is_active) {
    // The store lists only products with a visible version that has a stock row.
    const sellable = await g.db.from("product_variants").select("id, inventory!inner(variant_id)").eq("product_id", id).eq("is_active", true).limit(1);
    if (!sellable.data?.length) return fail("check_fields", { is_active: "needs_version" });
  }
  return updateProduct(g.db, id, p.data);
}

const specSchema = z.object({ k_ar: text(60, 1), k_en: text(60, 1), v_ar: text(160, 1), v_en: text(160, 1) });

export async function saveSpecs(id: string, form: FormData): Promise<ActionResult> {
  const g = await guardWrite();
  if (!g.ok) return fail(g.error);
  if (!uuid.safeParse(id).success) return fail("not_found");
  const rows: Record<string, string>[] = [];
  for (const [name, value] of form.entries()) {
    const m = /^specs\.(\d{1,2})\.(k_ar|k_en|v_ar|v_en)$/.exec(name);
    if (m && typeof value === "string") (rows[Number(m[1])] ??= {})[m[2]] = value;
  }
  // Empty rows are dropped. The index stays in each error path, so the message lands on the right row.
  const specs: z.infer<typeof specSchema>[] = [];
  const errors: z.core.$ZodIssue[] = [];
  rows.forEach((row, i) => {
    if (!Object.values(row).some((v) => v.trim())) return;
    const p = specSchema.safeParse(row);
    if (p.success) specs.push(p.data);
    else errors.push(...p.error.issues.map((e) => ({ ...e, path: ["specs", i, ...e.path] })));
  });
  if (errors.length) return invalid(new z.ZodError(errors));
  return updateProduct(g.db, id, { specs });
}

export async function saveAttributes(id: string, form: FormData): Promise<ActionResult> {
  const g = await guardWrite();
  if (!g.ok) return fail(g.error);
  if (!uuid.safeParse(id).success) return fail("not_found");
  const now = await g.db.from("products").select("attributes, categories!inner(slug)").eq("id", id).maybeSingle();
  if (!now.data) return fail("not_found");
  const keys = attributesByCategory[now.data.categories.slug] ?? [];
  // Start from what is stored: facts this form does not show stay.
  const next: Record<string, Json> = { ...(now.data.attributes as Record<string, Json>) };
  const raw = values(form);
  const shape = Object.fromEntries(keys.filter(isNumber).map((k) => [k, optionalAmount(0, 100000)]));
  const numbers = z.object(shape).safeParse(Object.fromEntries(keys.filter(isNumber).map((k) => [k, raw[k] ?? ""])));
  if (!numbers.success) return invalid(numbers.error);
  const words = z.object({ keywords: text(400), resolution: text(40) }).safeParse({ keywords: raw.keywords ?? "", resolution: raw.resolution ?? "" });
  if (!words.success) return invalid(words.error);

  for (const k of keys) {
    if (isBoolean(k)) next[k] = raw[k] !== undefined;
    else {
      const v = isNumber(k) ? (numbers.data as Record<string, number | null>)[k] : words.data.resolution;
      if (v === null || v === "") delete next[k];
      else next[k] = v;
    }
  }
  const chosen = z.array(z.enum(uses)).safeParse(form.getAll("uses"));
  if (!chosen.success) return fail("failed");
  next.uses = chosen.data;
  if (words.data.keywords) next.keywords = words.data.keywords;
  else delete next.keywords;
  return updateProduct(g.db, id, { attributes: next });
}

const versionSchema = z.object({ ...versionShape, sort: whole(0, 1000), is_active: checkbox }).refine(cheaper, cheaperError);

/** True when hiding or deleting this version would leave a visible product with nothing to sell. */
async function isLastShown(db: Db, product: string, variant: string) {
  const [p, others] = await Promise.all([
    db.from("products").select("is_active").eq("id", product).maybeSingle(),
    db.from("product_variants").select("id", { count: "exact", head: true }).eq("product_id", product).eq("is_active", true).neq("id", variant),
  ]);
  return Boolean(p.data?.is_active) && !others.count;
}

export async function saveVersion(product: string, variant: string | null, form: FormData): Promise<ActionResult> {
  const g = await guardWrite();
  if (!g.ok) return fail(g.error);
  if (!uuid.safeParse(product).success || (variant && !uuid.safeParse(variant).success)) return fail("not_found");

  if (!variant) {
    const p = z.object(versionShape).refine(cheaper, cheaperError).safeParse(values(form));
    if (!p.success) return invalid(p.error);
    const last = await g.db.from("product_variants").select("sort").eq("product_id", product).order("sort", { ascending: false }).limit(1).maybeSingle();
    return (await addVersion(g.db, product, p.data, (last.data?.sort ?? -1) + 1)) ?? done();
  }

  const p = versionSchema.safeParse(values(form));
  if (!p.success) return invalid(p.error);
  const { variant_ar, variant_en, cost, ...rest } = p.data;
  if (!rest.is_active && (await isLastShown(g.db, product, variant))) return fail("check_fields", { is_active: "last_version" });
  const { data, error } = await g.db.from("product_variants").update({ ...rest, name_ar: variant_ar, name_en: variant_en }).eq("id", variant).eq("product_id", product).select("id");
  if (error) return error.code === "23505" ? fail("check_fields", { sku: "sku_taken" }) : broke("save_version", error.message);
  if (!data.length) return fail("not_found");
  const costError = await recordCost(g.db, variant, cost);
  return costError ? broke("save_cost", costError.message) : done();
}

export async function deleteVersion(product: string, variant: string): Promise<ActionResult> {
  const g = await guardWrite();
  if (!g.ok) return fail(g.error);
  if (!uuid.safeParse(product).success || !uuid.safeParse(variant).success) return fail("not_found");
  // A deleted version would leave old orders unable to return their stock.
  const sold = await g.db.from("order_items").select("id", { count: "exact", head: true }).eq("variant_id", variant);
  if (sold.error) return broke("delete_version", sold.error.message);
  if (sold.count) return fail("has_orders");
  if (await isLastShown(g.db, product, variant)) return fail("last_version");
  const { data, error } = await g.db.from("product_variants").delete().eq("id", variant).eq("product_id", product).select("id");
  if (error) return broke("delete_version", error.message);
  return data.length ? done() : fail("not_found");
}

export async function deleteProduct(locale: Locale, id: string): Promise<ActionResult> {
  const g = await guardWrite();
  if (!g.ok) return fail(g.error);
  if (!uuid.safeParse(id).success) return fail("not_found");
  const sold = await g.db.from("order_items").select("id", { count: "exact", head: true }).eq("product_id", id);
  if (sold.error) return broke("delete_product", sold.error.message);
  if (sold.count) return fail("has_orders");
  const images = await g.db.from("product_images").select("path").eq("product_id", id);
  const { data, error } = await g.db.from("products").delete().eq("id", id).select("id");
  if (error) return broke("delete_product", error.message);
  if (!data.length) return fail("not_found");
  await removeFiles(g.db, images.data?.map((i) => i.path) ?? []);
  return done(`/${safeLocale(locale)}/admin/products`);
}

export async function saveImageText(image: string, form: FormData): Promise<ActionResult> {
  const g = await guardWrite();
  if (!g.ok) return fail(g.error);
  if (!uuid.safeParse(image).success) return fail("not_found");
  const p = z.object({ alt_ar: text(200), alt_en: text(200) }).safeParse(values(form));
  if (!p.success) return invalid(p.error);
  const { data, error } = await g.db.from("product_images").update(p.data).eq("id", image).select("id");
  if (error) return broke("image_text", error.message);
  return data.length ? done() : fail("not_found");
}

export async function moveImage(product: string, image: string, step: -1 | 1): Promise<ActionResult> {
  const g = await guardWrite();
  if (!g.ok) return fail(g.error);
  if (!uuid.safeParse(product).success) return fail("not_found");
  const all = await g.db.from("product_images").select("id").eq("product_id", product).order("sort").order("created_at");
  const order = all.data?.map((i) => i.id) ?? [];
  const at = order.indexOf(image), to = at + (step === -1 ? -1 : 1);
  if (at < 0 || to < 0 || to >= order.length) return fail("not_found");
  [order[at], order[to]] = [order[to], order[at]];
  const results = await Promise.all(order.map((id, sort) => g.db.from("product_images").update({ sort }).eq("id", id).select("id")));
  const failed = results.find((r) => r.error || !r.data?.length);
  return failed ? broke("move_image", failed.error?.message ?? "no row") : done();
}

export async function removeImage(image: string): Promise<ActionResult> {
  const g = await guardWrite();
  if (!g.ok) return fail(g.error);
  if (!uuid.safeParse(image).success) return fail("not_found");
  const { data, error } = await g.db.from("product_images").delete().eq("id", image).select("path");
  if (error) return broke("remove_image", error.message);
  if (!data.length) return fail("not_found");
  await removeFiles(g.db, [data[0].path]);
  return done();
}
