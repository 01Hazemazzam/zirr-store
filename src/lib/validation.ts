import { z } from "zod";
import { governorates } from "./governorates";
import { latinDigits } from "./text";

export const id = z.uuid();
export const quantity = z.number().int().min(0).max(10);
export const couponCode = z.string().trim().min(1).max(24);

/** Accepts Arabic digits, spaces and dashes. An Egyptian mobile or an international number. */
export const phone = z
  .string()
  .max(30)
  .transform((v) => latinDigits(v).replace(/[\s\-().]/g, ""))
  .pipe(z.string().regex(/^(01[0125][0-9]{8}|(\+|00)[0-9]{8,15})$/, "phone"))
  .transform((v) => (v.startsWith("00") ? `+${v.slice(2)}` : v));

const text = (min: number, max: number, key: string) => z.string().trim().min(min, key).max(max, "too_long");

export const checkout = z.object({
  locale: z.enum(["ar", "en"]),
  idempotencyKey: id,
  expectedTotal: z.number().min(0),
  method: z.enum(["standard", "express"]),
  payment: z.string().max(20),
  saveAddress: z.boolean(),
  full_name: text(2, 120, "full_name"),
  phone,
  email: z.union([z.literal(""), z.string().trim().max(200).pipe(z.email("email"))]),
  governorate: z.enum(governorates.map((g) => g.en), "governorate"),
  city: text(2, 80, "city"),
  street: text(3, 240, "street"),
  notes: z.string().trim().max(240, "too_long"),
});
// The form holds plain strings; the schema is what narrows them.
export type CheckoutInput = Omit<z.input<typeof checkout>, "governorate"> & { governorate: string };

/** The first error key of each field. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) out[String(issue.path[0])] ??= issue.message;
  return out;
}
