import "server-only";
import { notFound, redirect } from "next/navigation";
import { isLocale, type Locale } from "@/lib/i18n";
import { getViewer, userDb, type Viewer } from "@/lib/supabase/server";

export type Staff = Viewer & { role: "admin" | "demo_admin"; readOnly: boolean };

export async function pageLocale(params: Promise<{ locale: string }>): Promise<Locale> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return locale;
}

async function staff(): Promise<Staff | null> {
  const v = await getViewer();
  if (!v || v.role === "customer") return null;
  return { ...v, role: v.role, readOnly: v.role !== "admin" };
}

/** For pages. Call it in every page too: a layout does not run again on client navigation. */
export async function requireStaff(locale: Locale): Promise<Staff> {
  return (await staff()) ?? redirect(`/${locale}/admin/login`);
}

/** For every write. Refuses the demo account before any table is touched. */
export async function guardWrite() {
  const s = await staff();
  if (!s) return { ok: false as const, error: "not_allowed" as const };
  if (s.readOnly) return { ok: false as const, error: "read_only" as const };
  return { ok: true as const, db: await userDb(), viewer: s };
}

export function logError(at: string, message: string) {
  console.error(JSON.stringify({ at: `admin.${at}`, message }));
}
