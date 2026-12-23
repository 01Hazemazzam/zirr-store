import type { Metadata } from "next";
import { AccountForm } from "@/components/account/account-form";
import { getProfile } from "@/components/account/data";
import { pageTitle } from "@/components/account/empty";
import { pageLocale, requireViewer } from "@/components/account/session";
import { isLocale } from "@/lib/i18n";
import { account } from "@/lib/i18n/account";
import { updateProfile } from "@/server/account";
import { changePassword } from "@/server/auth";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: account[locale].profile.title, robots: { index: false } } : {};
}

export default async function ProfilePage({ params }: Props) {
  const locale = await pageLocale(params);
  const viewer = await requireViewer(locale, "/account");
  const profile = await getProfile(viewer.id);
  const t = account[locale];
  const demo = viewer.role === "demo_admin";
  const heading = "text-2xl font-semibold md:text-3xl";
  return (
    <>
      <h1 className={pageTitle}>{t.profile.title}</h1>
      <div className="mt-10 grid items-start gap-14 lg:grid-cols-2 lg:gap-20">
        <section aria-labelledby="details">
          <h2 id="details" className={heading}>{t.profile.details}</h2>
          <p className="mt-4">
            <span className="block font-medium">{t.profile.email}</span>
            <bdi dir="ltr" className="break-all text-muted-foreground">{viewer.email}</bdi>
          </p>
          <AccountForm locale={locale} action={updateProfile} submit={t.profile.save} disabled={demo} className="mt-5" inputs={[
            { name: "full_name", label: t.fields.full_name, autoComplete: "name", maxLength: 120, defaultValue: profile?.full_name ?? "" },
            { name: "phone", label: t.fields.phone, type: "tel", autoComplete: "tel", optional: true, hint: t.fields.phoneHint, defaultValue: profile?.phone ?? "" },
          ]} />
        </section>
        <section aria-labelledby="password-title">
          <h2 id="password-title" className={heading}>{t.profile.password}</h2>
          <AccountForm locale={locale} action={changePassword} submit={t.profile.passwordSubmit} disabled={demo} clear className="mt-5" inputs={[
            { name: "current", label: t.fields.current, type: "password", autoComplete: "current-password" },
            { name: "password", label: t.fields.newPassword, type: "password", autoComplete: "new-password", hint: t.fields.passwordHint },
          ]} />
        </section>
      </div>
    </>
  );
}
