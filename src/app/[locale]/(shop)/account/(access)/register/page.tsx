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
import { signUp } from "@/server/auth";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ next?: string | string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: account[locale].register.title, robots: { index: false } } : {};
}

export default async function RegisterPage({ params, searchParams }: Props) {
  const locale = await pageLocale(params);
  const next = safeNext((await searchParams).next, locale);
  // A visitor of the admin demo counts as a guest here, so they can sign in to their own account.
  if (await getShopper()) redirect(next);
  const t = account[locale];
  return (
    <AccessShell title={t.register.title} intro={t.register.intro}>
      <AccountForm locale={locale} action={signUp.bind(null, locale, next)} submit={t.register.submit} inputs={[
        { name: "full_name", label: t.fields.full_name, autoComplete: "name", maxLength: 120 },
        { name: "email", label: t.fields.email, type: "email", autoComplete: "email" },
        { name: "password", label: t.fields.password, type: "password", autoComplete: "new-password", hint: t.fields.passwordHint },
      ]} />
      <p className="mt-6 border-t pt-4">
        {t.register.haveAccount} <Link href={`/${locale}/account/login?next=${encodeURIComponent(next)}`} className={textLink}>{t.register.signIn}</Link>
      </p>
    </AccessShell>
  );
}
