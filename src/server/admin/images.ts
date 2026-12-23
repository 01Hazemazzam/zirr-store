import "server-only";
import type { userDb } from "@/lib/supabase/server";
import { logError } from "./guard";

type Db = Awaited<ReturnType<typeof userDb>>;
export const BUCKET = "product-images";
export const MAX_IMAGES = 8;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** The type from the first bytes, not from the name or what the browser claims. */
export function imageType(b: Uint8Array) {
  const ascii = (from: number, to: number) => String.fromCharCode(...b.slice(from, to));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpg", mime: "image/jpeg" };
  if (b[0] === 0x89 && ascii(1, 4) === "PNG") return { ext: "png", mime: "image/png" };
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return { ext: "webp", mime: "image/webp" };
  if (ascii(4, 8) === "ftyp" && /^avi[fs]$/.test(ascii(8, 12))) return { ext: "avif", mime: "image/avif" };
  return null;
}

/** Deletes uploaded files that no order still shows. Bundled pictures under /img are never touched. */
export async function removeFiles(db: Db, urls: string[]) {
  const mark = `/storage/v1/object/public/${BUCKET}/`;
  const uploaded = urls.filter((u) => u.includes(mark));
  if (!uploaded.length) return;
  const kept = await db.from("order_items").select("image").in("image", uploaded);
  const used = new Set(kept.data?.map((i) => i.image));
  const paths = uploaded.filter((u) => !used.has(u)).map((u) => u.split(mark)[1]);
  if (!paths.length) return;
  const { error } = await db.storage.from(BUCKET).remove(paths);
  if (error) logError("remove_files", error.message);
}
