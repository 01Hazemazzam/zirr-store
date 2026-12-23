import "server-only";
import { latinDigits } from "@/lib/text";

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function readQuery(searchParams: SearchParams) {
  const raw = await searchParams;
  return Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, (Array.isArray(v) ? v[0] : v)?.slice(0, 100)])) as Record<string, string | undefined>;
}

export const pageNumber = (v: string | undefined) => Math.min(Math.max(Math.trunc(Number(v)) || 1, 1), 100000);

/** Text that is safe inside a PostgREST filter: no separators, quotes or wildcards. */
export const searchTerm = (v: string | undefined) => latinDigits(v ?? "").replace(/[,()"'%*_\\:]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
