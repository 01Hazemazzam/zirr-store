import { cairoDay } from "../format";

export const presets = [7, 30, 90] as const;
export type Period = { from: string; to: string; days: number; preset: number | null };
const isDay = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);
const length = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86400_000) + 1;

/** Reads ?p=30 or ?from=&to=. Presets end yesterday, so an unfinished day never looks like a drop. */
export function readPeriod(q: { p?: string; from?: string; to?: string }): Period {
  if (isDay(q.from) && isDay(q.to) && q.from <= q.to && length(q.from, q.to) <= 366) return { from: q.from, to: q.to, days: length(q.from, q.to), preset: null };
  const preset = presets.find((x) => String(x) === q.p) ?? 30;
  return { from: cairoDay(-preset), to: cairoDay(-1), days: preset, preset };
}

/** Percent change, or null when there is nothing to compare with. */
export const change = (now: number | null, before: number | null) => (now === null || before === null || before <= 0 ? null : ((now - before) / before) * 100);
