import { AccountNav } from "@/components/account/account-nav";
import { pageLocale } from "@/components/account/session";
import { account } from "@/lib/i18n/account";
import { getViewer } from "@/lib/supabase/server";

/** Each page under here sends guests to sign in itself, so it can ask to come back to the right place. */
export default async function AccountLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const locale = await pageLocale(params);
  const viewer = await getViewer();
  return (
    <div className="wrap pb-24 pt-24 md:pb-32 md:pt-32">
      {viewer && (
        <>
          <AccountNav locale={locale} />
          {viewer.role === "demo_admin" && <p className="mt-4 rounded-xl bg-oak p-4 leading-relaxed">{account[locale].demo}</p>}
        </>
      )}
      {children}
    </div>
  );
}
