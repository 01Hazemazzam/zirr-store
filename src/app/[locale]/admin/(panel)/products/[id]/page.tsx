import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { z } from "zod";
import { pick } from "@/lib/i18n";
import { form, productsText } from "@/lib/i18n/admin";
import { money, num } from "@/lib/format";
import { buttonVariants } from "@/components/ui/button";
import { Badge, PageHeader, Panel } from "@/components/admin/page";
import { attributesByCategory } from "@/components/admin/attributes";
import { Confirm } from "@/components/admin/confirm";
import { BasicsForm, VersionForm } from "@/components/admin/product-forms";
import { AttributesForm, SpecsForm } from "@/components/admin/product-details";
import { ProductImages } from "@/components/admin/product-images";
import { pageLocale, requireStaff } from "@/server/admin/guard";
import { deleteProduct, deleteVersion } from "@/server/admin/products";
import { getAdminProduct, listCategoryOptions } from "@/server/admin/products-data";

type Props = { params: Promise<{ locale: string; id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await pageLocale(params);
  return { title: productsText[locale].title };
}

export default async function EditProduct({ params }: Props) {
  const locale = await pageLocale(params);
  const staff = await requireStaff(locale);
  const { id } = await params;
  const p = z.uuid().safeParse(id).success ? await getAdminProduct(id) : null;
  if (!p) notFound();
  const categories = await listCategoryOptions();
  const t = productsText[locale];
  const readOnly = staff.readOnly;

  return (
    <div className="max-w-4xl">
      <PageHeader locale={locale} title={pick(p, "name", locale)} note={p.is_active ? undefined : t.hiddenNotice} back={{ href: `/${locale}/admin/products`, label: t.title }}>
        <Badge tone={p.is_active ? "green" : "grey"}>{p.is_active ? t.visible : t.hidden}</Badge>
        {p.is_active && <a href={`/${locale}/product/${p.slug}`} className={buttonVariants({ variant: "secondary" })}>{t.viewInStore}</a>}
      </PageHeader>

      <div className="flex flex-col gap-4">
        <Panel title={t.basics}>
          <BasicsForm locale={locale} id={p.id} product={p} readOnly={readOnly} save={`${form[locale].save} ${t.basics}`} categories={categories.map((c) => ({ id: c.id, name: pick(c, "name", locale) }))} />
        </Panel>

        <Panel title={t.versions} note={t.versionHint} flush>
          {p.variants.map((v) => (
            <details key={v.id} open={p.variants.length === 1} className="group border-t">
              <summary className="flex min-h-14 list-none flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 hover:bg-muted md:px-5 [&::-webkit-details-marker]:hidden">
                <ChevronDown aria-hidden className="size-4 shrink-0 transition-transform group-open:rotate-180" />
                <span className="font-medium">{pick(v, "name", locale)}</span>
                <bdi className="text-sm text-muted-foreground">{v.sku}</bdi>
                <bdi className="tabular-nums">{money(v.price, locale)}</bdi>
                <span className={`text-sm ${v.stock === 0 ? "text-coral" : "text-muted-foreground"}`}>{t.units.replace("{n}", num(v.stock))}</span>
                {!v.is_active && <Badge>{t.hidden}</Badge>}
              </summary>
              <div className="px-4 pb-5 pt-2 md:px-5">
                <VersionForm locale={locale} productId={p.id} variantId={v.id} version={v} readOnly={readOnly} />
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Link href={`/${locale}/admin/inventory/${v.id}`} className={buttonVariants({ variant: "secondary" })}>{t.manageStock}</Link>
                  {v.hasOrders ? (
                    <p className="text-sm text-muted-foreground">{t.versionHasOrders}</p>
                  ) : p.variants.length > 1 ? (
                    <Confirm locale={locale} readOnly={readOnly} trigger={t.deleteVersion} triggerVariant="quiet" triggerClassName="text-destructive" title={t.deleteVersionTitle.replace("{n}", v.sku)} text={t.deleteVersionText} confirm={t.deleteVersion} action={deleteVersion.bind(null, p.id, v.id)} />
                  ) : null}
                </div>
              </div>
            </details>
          ))}
          <details className="group border-t">
            <summary className="flex min-h-14 list-none items-center gap-2 px-4 font-medium text-sea hover:bg-muted md:px-5 [&::-webkit-details-marker]:hidden">
              <ChevronDown aria-hidden className="size-4 transition-transform group-open:rotate-180" />{t.addVersion}
            </summary>
            <div className="px-4 pb-5 pt-2 md:px-5"><VersionForm locale={locale} productId={p.id} variantId={null} readOnly={readOnly} /></div>
          </details>
        </Panel>

        <Panel title={t.images}><ProductImages locale={locale} productId={p.id} images={p.images} readOnly={readOnly} /></Panel>
        <Panel title={t.specs} note={t.specsHint}><SpecsForm locale={locale} id={p.id} specs={p.specs} readOnly={readOnly} /></Panel>
        <Panel title={t.attributes} note={t.attributesHint}><AttributesForm locale={locale} id={p.id} keys={attributesByCategory[p.categories.slug] ?? []} attributes={p.attributes} readOnly={readOnly} /></Panel>

        <Panel title={t.remove}>
          {p.hasOrders ? (
            <p className="text-muted-foreground">{t.productHasOrders}</p>
          ) : (
            <Confirm locale={locale} readOnly={readOnly} explain trigger={t.deleteProduct} triggerClassName="text-destructive" title={t.deleteTitle.replace("{n}", pick(p, "name", locale))} text={t.deleteText} confirm={t.deleteProduct} action={deleteProduct.bind(null, locale, p.id)} />
          )}
        </Panel>
      </div>
    </div>
  );
}
