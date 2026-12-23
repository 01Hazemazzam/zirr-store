export const locales = ["ar", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "ar";

export const isLocale = (v: unknown): v is Locale => v === "ar" || v === "en";
export const dir = (l: Locale) => (l === "ar" ? "rtl" : "ltr");
export const other = (l: Locale): Locale => (l === "ar" ? "en" : "ar");

/** Picks the right column of a bilingual row: pick(row, "name", "ar") reads row.name_ar. */
export function pick<K extends string>(row: { [P in `${K}_ar` | `${K}_en`]: string }, key: K, l: Locale): string {
  return row[`${key}_${l}` as const];
}

/** Defines a dictionary whose two languages must have the same keys. */
export const dictionary = <T extends Record<string, unknown>>(d: { ar: T; en: { [K in keyof T]: T[K] extends string ? string : T[K] } }) => d as { ar: T; en: T };
