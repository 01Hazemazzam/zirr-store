import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { common } from "@/lib/i18n/common";
import { shop } from "@/lib/i18n/shop";
import { CatalogView } from "@/components/shop/catalog-view";
import type { SearchParams } from "@/components/shop/catalog-params";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<SearchParams> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: common[locale].shop, description: shop[locale].catalog.description, alternates: { canonical: `/${locale}/shop`, languages: { ar: "/ar/shop", en: "/en/shop" } } };
}

export default async function ShopPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <CatalogView locale={locale} category={null} searchParams={await searchParams} />;
}
