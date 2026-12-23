import { notFound, redirect } from "next/navigation";
import { pick, type Locale } from "@/lib/i18n";
import { common } from "@/lib/i18n/common";
import { fill, plural, resultCount, shop } from "@/lib/i18n/shop";
import { listCategories, listProducts, getSettings } from "@/lib/catalog/queries";
import { catalogHref, PAGE_SIZE, parseParams, type SearchParams } from "./catalog-params";
import { CatalogEmpty } from "./catalog-empty";
import { CatalogShell } from "./catalog-shell";
import { Pagination } from "./pagination";
import { ProductCard } from "./product-card";

export async function CatalogView({ locale, category, searchParams }: { locale: Locale; category: string | null; searchParams: SearchParams }) {
  const t = shop[locale].catalog;
  const params = parseParams(searchParams);
  const [categories, settings] = await Promise.all([listCategories(), getSettings()]);
  const current = category ? categories.find((c) => c.slug === category) : null;
  if (current === undefined) notFound();

  const { items, total } = await listProducts({
    query: params.q, category: category ?? undefined, min: params.min, max: params.max, inStock: params.stock, onSale: params.sale,
    sort: params.sort, limit: PAGE_SIZE, offset: (params.page - 1) * PAGE_SIZE,
  });
  const here = category ? `/${locale}/shop/${category}` : `/${locale}/shop`;
  // A page past the end has no rows to count from, so start again at the first one.
  if (!items.length && params.page > 1) redirect(catalogHref(here, { ...params, page: 1 }));

  return (
    <div className="wrap pb-24 pt-28 md:pb-32 md:pt-36">
      <h1 className="text-4xl font-semibold leading-tight md:text-6xl">{current ? pick(current, "name", locale) : common[locale].shop}</h1>
      <CatalogShell locale={locale} category={category} categories={categories} params={params} summary={total ? plural(total, locale, resultCount[locale]) : resultCount[locale].none}>
        <h2 className="sr-only">{t.results}</h2>
        {items.length ? (
          <>
            <ul className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 md:gap-x-5">
              {items.map((p, i) => (
                <li key={p.id}><ProductCard product={p} locale={locale} priority={i < 2} sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw" className="h-full" /></li>
              ))}
            </ul>
            <Pagination locale={locale} page={params.page} pages={Math.ceil(total / PAGE_SIZE)} href={(page) => catalogHref(here, { ...params, page })} />
          </>
        ) : (
          <CatalogEmpty locale={locale} clearHref={catalogHref(here, {})} assistant={settings.assistant.enabled} question={params.q ? fill(t.emptyQuestion, { q: params.q }) : t.emptyQuestionPlain} />
        )}
      </CatalogShell>
    </div>
  );
}
