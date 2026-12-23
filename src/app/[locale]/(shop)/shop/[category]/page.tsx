import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale, pick } from "@/lib/i18n";
import { fill, shop } from "@/lib/i18n/shop";
import { listCategories } from "@/lib/catalog/queries";
import { CatalogView } from "@/components/shop/catalog-view";
import type { SearchParams } from "@/components/shop/catalog-params";

type Props = { params: Promise<{ locale: string; category: string }>; searchParams: Promise<SearchParams> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, category } = await params;
  if (!isLocale(locale)) return {};
  const found = (await listCategories()).find((c) => c.slug === category);
  if (!found) return { title: shop[locale].problem.notFoundTitle };
  const name = pick(found, "name", locale);
  return {
    title: name,
    description: fill(shop[locale].catalog.categoryDescription, { name }),
    alternates: { canonical: `/${locale}/shop/${category}`, languages: { ar: `/ar/shop/${category}`, en: `/en/shop/${category}` } },
  };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { locale, category } = await params;
  if (!isLocale(locale)) notFound();
  return <CatalogView locale={locale} category={category} searchParams={await searchParams} />;
}
