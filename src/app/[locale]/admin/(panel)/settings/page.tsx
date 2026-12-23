import type { Metadata } from "next";
import { pick } from "@/lib/i18n";
import { settingsText } from "@/lib/i18n/admin";
import { userDb } from "@/lib/supabase/server";
import type { PublicSettings } from "@/lib/catalog/queries";
import { PageHeader } from "@/components/admin/page";
import { SettingsForms } from "@/components/admin/settings-forms";
import { pageLocale, requireStaff } from "@/server/admin/guard";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: settingsText[await pageLocale(params)].title };
}

export default async function Settings({ params }: Props) {
  const locale = await pageLocale(params);
  const staff = await requireStaff(locale);
  const db = await userDb();
  // Read straight from the table, not the cached storefront copy.
  const [settings, categories] = await Promise.all([db.from("store_settings").select("key, value"), db.from("categories").select("slug, name_ar, name_en").order("sort")]);
  if (settings.error || categories.error) throw new Error(`settings: ${(settings.error ?? categories.error)?.message}`);
  const all = { delivery: {}, policies: {}, store: {}, assistant: {}, ...Object.fromEntries(settings.data.map((r) => [r.key, r.value])) } as unknown as PublicSettings;
  const t = settingsText[locale];
  return (
    <>
      <PageHeader locale={locale} title={t.title} note={t.lead} />
      <SettingsForms locale={locale} readOnly={staff.readOnly} settings={all} categories={categories.data.map((c) => ({ slug: c.slug, name: pick(c, "name", locale) }))} />
    </>
  );
}
