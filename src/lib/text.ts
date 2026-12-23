const digits: Record<string, string> = Object.fromEntries([..."٠١٢٣٤٥٦٧٨٩"].map((d, i) => [d, String(i)]));
export const latinDigits = (s: string) => s.replace(/[٠-٩]/g, (d) => digits[d]);

/** The same normalisation as the database function normalize_text, plus digits. */
export const normalize = (s: string) =>
  latinDigits(s).replace(/[\u064B-\u065F\u0670\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي").toLowerCase();
