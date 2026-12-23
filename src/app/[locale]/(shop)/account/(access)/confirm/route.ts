import type { EmailOtpType } from "@supabase/supabase-js";
import { notFound, redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { ensureCart } from "@/lib/cart/server";
import { isLocale } from "@/lib/i18n";
import { userDb } from "@/lib/supabase/server";

/** Where the emailed links land. Turns the one-time code into a session, then moves on. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const q = request.nextUrl.searchParams;
  const code = q.get("code");
  const hash = q.get("token_hash");
  const db = await userDb();
  // The default emails carry a code that only works in the browser that asked. A token_hash template works anywhere.
  const { error } = code
    ? await db.auth.exchangeCodeForSession(code)
    : hash
      ? await db.auth.verifyOtp({ token_hash: hash, type: (q.get("type") ?? "recovery") as EmailOtpType })
      : { error: { status: 400, code: "no_code" } };
  if (error) {
    console.error(JSON.stringify({ at: "account.confirm", message: `${error.status ?? ""} ${error.code ?? ""}` }));
    redirect(`/${locale}/account/reset?expired=1`);
  }
  try {
    await ensureCart();
  } catch (e) {
    console.error(JSON.stringify({ at: "account.confirm.cart", message: e instanceof Error ? e.message : String(e) }));
  }
  redirect(q.get("flow") === "signup" || q.get("type") === "signup" ? `/${locale}/account` : `/${locale}/account/new-password`);
}
