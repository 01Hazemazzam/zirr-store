import type { Sort } from "@/lib/catalog/queries";
import { latinDigits } from "@/lib/text";

export const PAGE_SIZE = 12;
// The same list as in the catalog queries, which only the server may import.
export const sortOptions = ["popular", "newest", "price_asc", "price_desc"] as const satisfies readonly Sort[];

export type SearchParams = Record<string, string | string[] | undefined>;
export type CatalogParams = { q: string; min?: number; max?: number; stock: boolean; sale: boolean; sort: Sort; page: number };

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/** A price typed with either kind of digits. Anything else counts as not set. */
export function price(v: string) {
  const s = latinDigits(v).replace(/[,\s٬]/g, "");
  return /^\d{1,7}$/.test(s) ? Number(s) : undefined;
}

export function parseParams(sp: SearchParams): CatalogParams {
  let [min, max] = [price(first(sp.min)), price(first(sp.max))];
  if (min !== undefined && max !== undefined && min > max) [min, max] = [max, min];
  const sort = sortOptions.find((s) => s === first(sp.sort)) ?? "popular";
  const page = Math.min(Math.max(Math.trunc(Number(first(sp.page))) || 1, 1), 1000);
  return { q: first(sp.q).trim().slice(0, 100), min, max, stock: first(sp.stock) === "1", sale: first(sp.sale) === "1", sort, page };
}

/** The address of a result list. Defaults are left out so shared links stay short. */
export function catalogHref(base: string, p: Partial<CatalogParams>) {
  const s = new URLSearchParams();
  if (p.q) s.set("q", p.q);
  if (p.min !== undefined) s.set("min", String(p.min));
  if (p.max !== undefined) s.set("max", String(p.max));
  if (p.stock) s.set("stock", "1");
  if (p.sale) s.set("sale", "1");
  if (p.sort && p.sort !== "popular") s.set("sort", p.sort);
  if (p.page && p.page > 1) s.set("page", String(p.page));
  const q = s.toString();
  return q ? `${base}?${q}` : base;
}
