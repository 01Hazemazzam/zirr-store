import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import type { FormError } from "@/lib/i18n/admin";
import { guardWrite, logError } from "@/server/admin/guard";
import { BUCKET, imageType, MAX_IMAGE_BYTES, MAX_IMAGES, removeFiles } from "@/server/admin/images";

const no = (error: FormError, status = 400) => NextResponse.json({ ok: false, error }, { status });

/** A route instead of a server action: actions accept 1 MB, product pictures may be 5 MB. */
export async function POST(request: NextRequest) {
  // Server actions check the origin themselves. A route has to do it.
  if (URL.parse(request.headers.get("origin") ?? "")?.host !== request.headers.get("host")) return no("not_allowed", 403);
  const g = await guardWrite();
  if (!g.ok) return no(g.error, 403);
  if (Number(request.headers.get("content-length")) > MAX_IMAGE_BYTES + 100_000) return no("file_size", 413);

  const form = await request.formData().catch(() => null);
  const product = z.uuid().safeParse(form?.get("product"));
  const file = form?.get("file");
  if (!form || !product.success) return no("not_found");
  if (!(file instanceof File) || file.size === 0) return no("no_file");
  if (file.size > MAX_IMAGE_BYTES) return no("file_size", 413);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = imageType(bytes);
  if (!type) return no("file_type", 415);

  const exists = await g.db.from("products").select("id").eq("id", product.data).maybeSingle();
  if (!exists.data) return no("not_found", 404);
  const have = await g.db.from("product_images").select("sort").eq("product_id", product.data);
  if ((have.data?.length ?? 0) >= MAX_IMAGES) return no("too_many_images");

  const path = `${product.data}/${crypto.randomUUID()}.${type.ext}`;
  const up = await g.db.storage.from(BUCKET).upload(path, bytes, { contentType: type.mime, cacheControl: "31536000" });
  if (up.error) {
    logError("upload", up.error.message);
    return no("failed", 500);
  }
  const url = g.db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  const alt = (k: string) => String(form.get(k) ?? "").trim().slice(0, 200);
  const row = await g.db.from("product_images").insert({ product_id: product.data, path: url, alt_ar: alt("alt_ar"), alt_en: alt("alt_en"), sort: Math.max(-1, ...(have.data ?? []).map((i) => i.sort)) + 1 });
  if (row.error) {
    logError("upload_row", row.error.message);
    await removeFiles(g.db, [url]);
    return no("failed", 500);
  }
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true });
}
