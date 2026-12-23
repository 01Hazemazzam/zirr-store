import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountForm } from "@/components/account/account-form";
import { AccessShell, textLink } from "@/components/account/access-shell";
import { safeNext } from "@/components/account/next-path";
import { pageLocale } from "@/components/account/session";
import { isLocale } from "@/lib/i18n";
import { account } from "@/lib/i18n/account";
import { getShopper } from "@/lib/supabase/server";
import { signIn } from "@/server/auth";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ next?: string | string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: account[locale].login.title, robots: { index: false } } : {};
}

export default async function LoginPage({ params, searchParams }: Props) {
  const locale = await pageLocale(params);
  const next = safeNext((await searchParams).next, locale);
  // A visitor of the admin demo counts as a guest here, so they can sign in to their own account.
  if (await getShopper()) redirect(next);
  const t = account[locale];
  const carry = `?next=${encodeURIComponent(next)}`;
  return (
    <AccessShell title={t.login.title} intro={t.login.intro}>
      <AccountForm locale={locale} action={signIn.bind(null, locale, next)} submit={t.login.submit} inputs={[
        { name: "email", label: t.fields.email, type: "email", autoComplete: "email" },
        { name: "password", label: t.fields.password, type: "password", autoComplete: "current-password" },
      ]} />
      <Link href={`/${locale}/account/reset`} className={`${textLink} mt-3`}>{t.login.forgot}</Link>
      <p className="mt-4 border-t pt-4">
        {t.login.noAccount} <Link href={`/${locale}/account/register${carry}`} className={textLink}>{t.login.create}</Link>
      </p>
    </AccessShell>
  );
}
