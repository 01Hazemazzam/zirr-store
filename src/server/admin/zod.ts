import "server-only";
import { z } from "zod";
import { latinDigits } from "@/lib/text";

/** Form values are strings. Every message below is a dictionary key. */
export const text = (max: number, min = 0) => z.string("required").trim().max(max, "too_long").refine((v) => v.length >= min, { error: (i) => (i.input ? "too_short" : "required") });

const digits = z.string("required").transform((v) => latinDigits(v).replace(/[,٬\s]/g, "").replace("٫", "."));

function numeric(pattern: RegExp, min: number, max: number) {
  return z.string().min(1, "required").regex(pattern, "bad_number").transform(Number).pipe(z.number().min(min, "out_of_range").max(max, "out_of_range"));
}
/** Empty means "none". Not a union: that would replace the field's message with a generic one. */
function optional(schema: z.ZodType<number, string>) {
  return digits.transform((v, ctx) => {
    if (v === "") return null;
    const r = schema.safeParse(v);
    if (r.success) return r.data;
    ctx.addIssue({ code: "custom", message: r.error.issues[0].message });
    return z.NEVER;
  });
}

export const whole = (min: number, max: number) => digits.pipe(numeric(/^\d+$/, min, max));
export const optionalWhole = (min: number, max: number) => optional(numeric(/^\d+$/, min, max));
export const amount = (min: number, max = 10_000_000) => digits.pipe(numeric(/^\d+(\.\d{1,2})?$/, min, max));
export const optionalAmount = (min: number, max = 10_000_000) => optional(numeric(/^\d+(\.\d{1,2})?$/, min, max));
export const checkbox = z.string().optional().transform((v) => v !== undefined);

export const values = (form: FormData) => Object.fromEntries([...form.entries()].filter((e): e is [string, string] => typeof e[1] === "string"));
