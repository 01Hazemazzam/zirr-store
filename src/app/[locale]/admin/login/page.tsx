import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { access } from "@/lib/i18n/admin";
import { getViewer } from "@/lib/supabase/server";
import { AccessShell } from "@/components/admin/access-shell";
import { LoginForm } from "@/components/admin/access-forms";
import { pageLocale } from "@/server/admin/guard";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: access[await pageLocale(params)].loginTitle };
}

export default async function Login({ params }: Props) {
  const locale = await pageLocale(params);
  const viewer = await getViewer();
  if (viewer && viewer.role !== "customer") redirect(`/${locale}/admin`);
  const t = access[locale];
  return (
    <AccessShell locale={locale} path="/admin/login" title={t.loginTitle} lead={t.loginLead}>
      <LoginForm locale={locale} />
      <p className="mt-6 border-t pt-4 text-center">
        <Link href={`/${locale}/admin/demo`} className="inline-flex min-h-11 items-center font-medium text-sea underline underline-offset-4">{t.tryDemo}</Link>
      </p>
    </AccessShell>
  );
}
