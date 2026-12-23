import type { Metadata } from "next";
import Link from "next/link";
import { AccountForm } from "@/components/account/account-form";
import { AccessShell, textLink } from "@/components/account/access-shell";
import { fromRecoveryLink, pageLocale } from "@/components/account/session";
import { buttonVariants } from "@/components/ui/button";
import { isLocale } from "@/lib/i18n";
import { account } from "@/lib/i18n/account";
import { getViewer } from "@/lib/supabase/server";
import { changePassword } from "@/server/auth";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: account[locale].newPassword.title, robots: { index: false } } : {};
}

export default async function NewPasswordPage({ params }: Props) {
  const locale = await pageLocale(params);
  const viewer = await getViewer();
  const t = account[locale];
  const demo = viewer?.role === "demo_admin";
  const allowed = !!viewer && (demo || (await fromRecoveryLink()));
  return (
    <AccessShell title={t.newPassword.title} intro={t.newPassword.intro}>
      {allowed ? (
        <>
          {demo && <p className="mb-6 leading-relaxed text-coral">{t.demo}</p>}
          <AccountForm locale={locale} action={changePassword} submit={t.newPassword.submit} disabled={demo} clear inputs={[
            { name: "password", label: t.fields.newPassword, type: "password", autoComplete: "new-password", hint: t.fields.passwordHint },
          ]} />
          <Link href={`/${locale}/account`} className={`${textLink} mt-3`}>{t.newPassword.toAccount}</Link>
        </>
      ) : (
        <>
          <p className="text-lg leading-relaxed">{t.newPassword.needLink}</p>
          <Link href={`/${locale}/account/reset`} className={`${buttonVariants({ size: "lg" })} mt-6`}>{t.newPassword.ask}</Link>
        </>
      )}
    </AccessShell>
  );
}
