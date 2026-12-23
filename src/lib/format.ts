import type { Locale } from "./i18n";

const tag = { ar: "ar-EG-u-nu-latn", en: "en-GB" } as const;
const TZ = "Africa/Cairo";

export function money(v: number | string, l: Locale, opts: { compact?: boolean } = {}) {
  const n = Number(v);
  const digits = Number.isInteger(n) || opts.compact ? 0 : 2;
  const s = new Intl.NumberFormat("en-US", { minimumFractionDigits: digits, maximumFractionDigits: opts.compact ? 1 : digits, notation: opts.compact ? "compact" : "standard" }).format(n);
  return l === "ar" ? `${s}\u00a0ج.م` : `EGP\u00a0${s}`;
}
export const num = (v: number | string, max = 1) => new Intl.NumberFormat("en-US", { maximumFractionDigits: max }).format(Number(v));
export const day = (v: string | Date, l: Locale, o: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" }) =>
  new Intl.DateTimeFormat(tag[l], { timeZone: TZ, ...o }).format(new Date(v));
export const dateTime = (v: string | Date, l: Locale) => day(v, l, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

/** Today's date in Cairo as YYYY-MM-DD, shifted by some days. */
export function cairoDay(shift = 0, now = new Date()) {
  const s = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  const d = new Date(`${s}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + shift);
  return d.toISOString().slice(0, 10);
}
