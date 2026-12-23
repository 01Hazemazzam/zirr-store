import type { z } from "zod";
import type { FormError } from "@/lib/i18n/admin";

export type ActionResult =
  | { ok: true; href?: string }
  | { ok: false; error: FormError; fields?: Record<string, FormError> };

export const fail = (error: FormError, fields?: Record<string, FormError>): ActionResult => ({ ok: false, error, fields });

/** Zod messages are dictionary keys. Field names are the issue path joined with dots. */
export function invalid(error: z.ZodError): ActionResult {
  const fields: Record<string, FormError> = {};
  for (const i of error.issues) fields[i.path.join(".")] ??= i.message as FormError;
  return fail("check_fields", fields);
}
