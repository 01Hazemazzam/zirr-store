"use server";

import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { headers } from "next/headers";
import { z } from "zod";
import { safeNext } from "@/components/account/next-path";
import type { FormResult, FormValues } from "@/components/account/result";
import { fromRecoveryLink } from "@/components/account/session";
import { ensureCart, forgetCart } from "@/lib/cart/server";
import { siteUrl, supabaseKey, supabaseUrl } from "@/lib/env";
import { isLocale, type Locale } from "@/lib/i18n";
import { systemDb } from "@/lib/supabase/admin";
import { getViewer, userDb } from "@/lib/supabase/server";
import { fieldErrors } from "@/lib/validation";

const email = z.string("email").trim().toLowerCase().max(200, "email").pipe(z.email("email"));
// The auth server hashes at most 72 bytes, and Arabic letters take two.
const newPassword = z.string("weak_password").min(8, "weak_password").refine((v) => Buffer.byteLength(v) <= 72, "too_long");

const signInInput = z.object({ email, password: z.string("password").min(1, "password").max(200, "password") });
const signUpInput = z.object({ full_name: z.string("full_name").trim().min(2, "full_name").max(120, "too_long"), email, password: newPassword });
const passwordInput = z.object({ current: z.string().max(200, "current").optional(), password: newPassword });

const lang = (l: unknown): Locale => (isLocale(l) ? l : "ar");
const hash = (v: string) => createHash("sha256").update(v).digest("hex").slice(0, 24);
const invalid = (e: z.ZodError): FormResult => ({ ok: false, error: "invalid", fields: fieldErrors(e) });
const fail = (error: string): FormResult => ({ ok: false, error });

/** Messages from the auth server may name the person, so only status and code are logged. */
function log(at: string, e: unknown) {
  const x = e as { status?: number; code?: string; message?: string };
  console.error(JSON.stringify({ at, message: x?.status || x?.code ? `${x.status ?? ""} ${x.code ?? ""}`.trim() : (x?.message ?? String(e)) }));
}

const visitor = async () => hash((await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "local");

async function allowed(key: string, limit: number, seconds: number) {
  const { data, error } = await systemDb().rpc("hit_rate_limit", { p_key: key, p_limit: limit, p_window_seconds: seconds });
  if (error) throw new Error(`rate limit: ${error.message}`);
  return data;
}

/** The guest cart joins the account. A failure must not undo the sign-in. */
async function joinCart() {
  try {
    await ensureCart();
  } catch (e) {
    log("auth.cart", e);
  }
}

export async function signIn(locale: Locale, next: string, values: FormValues): Promise<FormResult> {
  const parsed = signInInput.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);
  try {
    const ip = await visitor();
    if (!(await allowed(`login:${hash(ip + parsed.data.email)}`, 10, 900)) || !(await allowed(`login-ip:${ip}`, 30, 900))) return fail("too_many");
    const { error } = await (await userDb()).auth.signInWithPassword(parsed.data);
    if (error) {
      if (error.status === 429) return fail("too_many");
      if (error.code === "invalid_credentials" || error.code === "email_not_confirmed") return fail("bad_credentials");
      throw error;
    }
    await joinCart();
    return { ok: true, to: safeNext(next, lang(locale)) };
  } catch (e) {
    log("auth.signIn", e);
    return fail("failed");
  }
}

export async function signUp(locale: Locale, next: string, values: FormValues): Promise<FormResult> {
  const parsed = signUpInput.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);
  const l = lang(locale);
  const d = parsed.data;
  try {
    if (!(await allowed(`signup:${await visitor()}`, 10, 3600))) return fail("too_many");
    const { data, error } = await (await userDb()).auth.signUp({
      email: d.email,
      password: d.password,
      options: { data: { full_name: d.full_name, locale: l }, emailRedirectTo: `${siteUrl()}/${l}/account/confirm?flow=signup` },
    });
    if (error) {
      if (error.status === 429) return fail("too_many");
      if (error.code === "user_already_exists" || error.code === "email_exists") return { ok: false, error: "invalid", fields: { email: "exists" } };
      if (error.code === "weak_password") return { ok: false, error: "invalid", fields: { password: "weak_password" } };
      throw error;
    }
    // A hosted project may ask for the email to be confirmed first.
    if (!data.session) return { ok: true, message: "confirm_email" };
    await joinCart();
    return { ok: true, to: safeNext(next, l) };
  } catch (e) {
    log("auth.signUp", e);
    return fail("failed");
  }
}

export async function signOut(locale: Locale): Promise<FormResult> {
  try {
    // This device only: every visitor shares the demo account.
    const { error } = await (await userDb()).auth.signOut({ scope: "local" });
    if (error) throw error;
    await forgetCart();
    return { ok: true, to: `/${lang(locale)}` };
  } catch (e) {
    log("auth.signOut", e);
    return fail("failed");
  }
}

/** Answers the same whether or not the email has an account. */
export async function requestReset(locale: Locale, values: FormValues): Promise<FormResult> {
  const parsed = z.object({ email }).safeParse(values);
  if (!parsed.success) return invalid(parsed.error);
  const address = parsed.data.email;
  const sent: FormResult = { ok: true, message: "reset_sent" };
  try {
    if (!(await allowed(`reset:${await visitor()}`, 5, 3600))) return fail("too_many");
    if (address === process.env.DEMO_ADMIN_EMAIL?.toLowerCase()) return sent;
    if (!(await allowed(`reset-email:${hash(address)}`, 3, 3600))) return sent;
    const { error } = await (await userDb()).auth.resetPasswordForEmail(address, { redirectTo: `${siteUrl()}/${lang(locale)}/account/confirm` });
    if (error) log("auth.reset", error);
    return sent;
  } catch (e) {
    log("auth.reset", e);
    return fail("failed");
  }
}

/** Checked on a separate client, so the person's own session is not touched. */
async function isCurrentPassword(address: string, password: string) {
  const db = createClient(supabaseUrl(), supabaseKey(), { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await db.auth.signInWithPassword({ email: address, password });
  if (error) {
    if (error.code === "invalid_credentials") return false;
    if (error.status === 429) return "too_many";
    throw error;
  }
  await db.auth.signOut({ scope: "local" });
  return true;
}

/** Changes the password. The old one is required unless the person came from an emailed reset link. */
export async function changePassword(values: FormValues): Promise<FormResult> {
  try {
    const viewer = await getViewer();
    if (!viewer) return fail("sign_in");
    if (viewer.role === "demo_admin") return fail("read_only");
    const parsed = passwordInput.safeParse(values);
    if (!parsed.success) return invalid(parsed.error);
    const { current } = parsed.data;
    if (current === undefined) {
      // No current password: only the reset page does that, and only an emailed link may.
      if (!(await fromRecoveryLink())) return fail("expired");
    } else {
      if (!(await allowed(`password:${viewer.id}`, 10, 900))) return fail("too_many");
      const right = !!current && !!viewer.email && (await isCurrentPassword(viewer.email, current));
      if (right === "too_many") return fail("too_many");
      if (!right) return { ok: false, error: "invalid", fields: { current: "current" } };
    }
    const db = await userDb();
    const { error } = await db.auth.updateUser({ password: parsed.data.password });
    if (error) {
      if (error.status === 429) return fail("too_many");
      if (error.code === "same_password") return { ok: false, error: "invalid", fields: { password: "same_password" } };
      if (error.code === "weak_password") return { ok: false, error: "invalid", fields: { password: "weak_password" } };
      throw error;
    }
    const others = await db.auth.signOut({ scope: "others" });
    if (others.error) log("auth.password.others", others.error);
    return { ok: true, message: "password_changed" };
  } catch (e) {
    log("auth.password", e);
    return fail("failed");
  }
}
