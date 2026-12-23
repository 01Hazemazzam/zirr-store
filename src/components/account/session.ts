import "server-only";
import { notFound, redirect } from "next/navigation";
import { isLocale, type Locale } from "@/lib/i18n";
import { getViewer, userDb, type Viewer } from "@/lib/supabase/server";

export async function pageLocale(params: Promise<{ locale: string }>): Promise<Locale> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return locale;
}

/** Call in every private page: a layout does not run again on client navigation. */
export async function requireViewer(locale: Locale, path: string): Promise<Viewer> {
  return (await getViewer()) ?? redirect(`/${locale}/account/login?next=${encodeURIComponent(`/${locale}${path}`)}`);
}

/** Did this session start from an emailed link in the last hour? Only then may a password change skip the old one. */
export async function fromRecoveryLink(): Promise<boolean> {
  const { data } = await (await userDb()).auth.getClaims();
  const amr = data?.claims.amr ?? [];
  const since = Date.now() / 1000 - 3600;
  return amr.some((m) => typeof m !== "string" && (m.method === "otp" || m.method === "recovery") && m.timestamp > since);
}
