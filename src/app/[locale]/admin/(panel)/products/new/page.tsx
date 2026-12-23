import type { Metadata } from "next";
import { pick } from "@/lib/i18n";
import { productsText } from "@/lib/i18n/admin";
import { PageHeader, Panel } from "@/components/admin/page";
import { NewProductForm } from "@/components/admin/product-forms";
import { pageLocale, requireStaff } from "@/server/admin/guard";
import { listCategoryOptions } from "@/server/admin/products-data";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: productsText[await pageLocale(params)].newTitle };
}

export default async function NewProduct({ params }: Props) {
  const locale = await pageLocale(params);
  const staff = await requireStaff(locale);
  const t = productsText[locale];
  const categories = await listCategoryOptions();
  return (
    <div className="max-w-4xl">
      <PageHeader locale={locale} title={t.newTitle} note={t.newLead} back={{ href: `/${locale}/admin/products`, label: t.title }} />
      <Panel>
        <NewProductForm locale={locale} readOnly={staff.readOnly} categories={categories.map((c) => ({ id: c.id, name: pick(c, "name", locale) }))} />
      </Panel>
    </div>
  );
}
