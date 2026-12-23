import type { Metadata } from "next";
import Link from "next/link";
import { AccountForm } from "@/components/account/account-form";
import { AccessShell, textLink } from "@/components/account/access-shell";
import { pageLocale } from "@/components/account/session";
import { isLocale } from "@/lib/i18n";
import { account } from "@/lib/i18n/account";
import { requestReset } from "@/server/auth";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ expired?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: account[locale].reset.title, robots: { index: false } } : {};
}

export default async function ResetPage({ params, searchParams }: Props) {
  const locale = await pageLocale(params);
  const { expired } = await searchParams;
  const t = account[locale];
  return (
    <AccessShell title={t.reset.title} intro={t.reset.intro}>
      {expired && <p role="alert" className="mb-6 rounded-lg border border-destructive bg-white p-4 leading-relaxed text-destructive">{t.reset.expired}</p>}
      <AccountForm locale={locale} action={requestReset.bind(null, locale)} submit={t.reset.submit} inputs={[
        { name: "email", label: t.fields.email, type: "email", autoComplete: "email" },
      ]} />
      <Link href={`/${locale}/account/login`} className={`${textLink} mt-3`}>{t.reset.back}</Link>
    </AccessShell>
  );
}
