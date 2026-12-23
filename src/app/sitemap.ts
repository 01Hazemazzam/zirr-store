import type { MetadataRoute } from "next";
import { listCategories, listProducts } from "@/lib/catalog/queries";
import { siteUrl } from "@/lib/env";
import { locales } from "@/lib/i18n";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [categories, first] = await Promise.all([listCategories(), listProducts({ limit: 48 })]);
  const products = first.items;
  for (let offset = 48; offset < first.total; offset += 48) products.push(...(await listProducts({ limit: 48, offset })).items);
  const paths = ["", "/shop", ...categories.map((c) => `/shop/${c.slug}`), ...products.map((p) => `/product/${p.slug}`), "/policies", "/about"];
  const url = (path: string) => new URL(path, siteUrl()).toString();
  return paths.flatMap((path) => locales.map((locale) => ({ url: url(`/${locale}${path}`), alternates: { languages: { ar: url(`/ar${path}`), en: url(`/en${path}`) } } })));
}
