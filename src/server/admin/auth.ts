"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { isLocale, type Locale } from "@/lib/i18n";
import { systemDb } from "@/lib/supabase/admin";
import { userDb } from "@/lib/supabase/server";
import { logError } from "./guard";

export type AccessError = "bad_credentials" | "not_staff" | "too_many" | "demo_unavailable" | "failed";
export type AccessState = { error?: AccessError; fields?: { email?: "required" | "bad_email"; password?: "required" }; email?: string };

async function withinLimit(scope: string, limit: number, seconds: number) {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "local";
  const { data, error } = await systemDb().rpc("hit_rate_limit", { p_key: `${scope}:${ip}`, p_limit: limit, p_window_seconds: seconds });
  if (error) logError("rate_limit", error.message);
  return data !== false;
}

/** Signs in and keeps the session only when the account is staff. */
async function enter(email: string, password: string): Promise<AccessError | null> {
  const db = await userDb();
  const { data, error } = await db.auth.signInWithPassword({ email, password });
  if (error || !data.user) return "bad_credentials";
  const roles = await db.from("user_roles").select("role").eq("user_id", data.user.id);
  if (roles.error) {
    logError("roles", roles.error.message);
    await db.auth.signOut({ scope: "local" });
    return "failed";
  }
  if (!roles.data.some((r) => r.role === "admin" || r.role === "demo_admin")) {
    await db.auth.signOut({ scope: "local" });
    return "not_staff";
  }
  return null;
}

const loginSchema = z.object({
  email: z.string().trim().min(1, "required").pipe(z.email("bad_email")),
  password: z.string().min(1, "required").max(200, "required"),
});

export async function signIn(locale: Locale, _prev: AccessState, form: FormData): Promise<AccessState> {
  const email = String(form.get("email") ?? "");
  const parsed = loginSchema.safeParse({ email, password: form.get("password") ?? "" });
  if (!parsed.success) {
    const f = z.flattenError(parsed.error).fieldErrors;
    return { email, fields: { email: f.email?.[0] as "required" | "bad_email" | undefined, password: f.password ? "required" : undefined } };
  }
  if (!(await withinLimit("admin-login", 30, 900))) return { email, error: "too_many" };
  const failed = await enter(parsed.data.email, parsed.data.password);
  if (failed) return { email, error: failed };
  redirect(`/${isLocale(locale) ? locale : "ar"}/admin`);
}

export async function signInDemo(locale: Locale): Promise<AccessState> {
  const email = process.env.DEMO_ADMIN_EMAIL, password = process.env.DEMO_ADMIN_PASSWORD;
  if (!email || !password) return { error: "demo_unavailable" };
  if (!(await withinLimit("admin-demo", 40, 600))) return { error: "too_many" };
  const failed = await enter(email, password);
  if (failed) return { error: failed === "failed" ? "failed" : "demo_unavailable" };
  redirect(`/${isLocale(locale) ? locale : "ar"}/admin`);
}

export async function signOut(locale: Locale): Promise<void> {
  const db = await userDb();
  // Local only: every visitor shares the demo account, so one sign-out must not end the others.
  await db.auth.signOut({ scope: "local" });
  redirect(`/${isLocale(locale) ? locale : "ar"}/admin/login`);
}
