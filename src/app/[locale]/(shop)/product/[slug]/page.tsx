import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale, pick } from "@/lib/i18n";
import { common } from "@/lib/i18n/common";
import { fill, shop } from "@/lib/i18n/shop";
import { getSettings, listProducts } from "@/lib/catalog/queries";
import { siteUrl } from "@/lib/env";
import { money } from "@/lib/format";
import { ProductBuy } from "@/components/shop/product-buy";
import { ProductCard } from "@/components/shop/product-card";
import { ProductGallery } from "@/components/shop/product-gallery";
import { isWishlisted } from "@/server/wishlist";
import { defaultVariant, getProduct } from "./data";

type Props = { params: Promise<{ locale: string; slug: string }>; searchParams: Promise<{ v?: string | string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const p = await getProduct(slug);
  if (!p) return { title: shop[locale].problem.notFoundTitle };
  const title = pick(p, "name", locale);
  const description = pick(p, "tagline", locale) || pick(p, "description", locale).slice(0, 160);
  return {
    title,
    description,
    alternates: { canonical: `/${locale}/product/${slug}`, languages: { ar: `/ar/product/${slug}`, en: `/en/product/${slug}` } },
    openGraph: { title, description, images: p.images.slice(0, 1).map((i) => i.path) },
  };
}

export default async function ProductPage({ params, searchParams }: Props) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const p = await getProduct(slug);
  if (!p) notFound();
  const t = shop[locale].product;
  const wanted = (await searchParams).v;
  const initial = p.variants.find((v) => v.sku === wanted) ?? defaultVariant(p.variants);
  const [settings, saved, sameKind] = await Promise.all([getSettings(), isWishlisted(p.id), listProducts({ category: p.category.slug, limit: 5 })]);
  const related = sameKind.items.filter((x) => x.id !== p.id).slice(0, 4);
  const name = pick(p, "name", locale);
  const { delivery, policies } = settings;
  const warranty = policies.warranty_months[p.category.slug];
  const days = (d: [number, number]) => (locale === "ar" ? `${d[0]} إلى ${d[1]}` : `${d[0]} to ${d[1]}`);

  const facts = [
    fill(t.deliveryStandard, { days: days(delivery.standard_days), fee: money(delivery.standard, locale) }),
    fill(t.deliveryFree, { amount: money(delivery.free_from, locale) }),
    fill(t.deliveryExpress, { days: days(delivery.express_days), fee: money(delivery.express, locale) }),
    fill(t.returns, { n: policies.returns_days }),
    ...(warranty ? [fill(t.warranty, { n: warranty })] : []),
    t.cod,
    ...(policies.inspect_before_pay ? [t.inspect] : []),
  ];

  const url = new URL(`/${locale}/product/${p.slug}`, siteUrl()).toString();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    description: pick(p, "description", locale) || pick(p, "tagline", locale),
    image: p.images.map((i) => new URL(i.path, siteUrl()).toString()),
    category: pick(p.category, "name", locale),
    url,
    offers: p.variants.map((v) => ({
      "@type": "Offer",
      sku: v.sku,
      name: pick(v, "name", locale),
      price: v.price,
      priceCurrency: "EGP",
      availability: v.in_stock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url: `${url}?v=${encodeURIComponent(v.sku)}`,
    })),
  };

  const crumbs = [
    { href: `/${locale}/shop`, label: common[locale].shop },
    { href: `/${locale}/shop/${p.category.slug}`, label: pick(p.category, "name", locale) },
  ];

  return (
    <div className="wrap pb-24 pt-24 md:pb-32 md:pt-32">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav aria-label={t.breadcrumb} className="mb-3 md:mb-5">
        <ol className="flex flex-wrap items-center gap-x-2 text-muted-foreground">
          {crumbs.map((c) => (
            <li key={c.href} className="flex items-center gap-2">
              <Link href={c.href} className="inline-flex min-h-11 items-center underline-offset-4 hover:text-foreground hover:underline">{c.label}</Link>
              <span aria-hidden>/</span>
            </li>
          ))}
          <li aria-current="page" className="text-foreground">{name}</li>
        </ol>
      </nav>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-14">
        <ProductGallery locale={locale} images={p.images.map((i) => ({ path: i.path, alt: pick(i, "alt", locale) || name }))} />
        <ProductBuy
          key={p.id}
          locale={locale}
          product={{ id: p.id, name, tagline: pick(p, "tagline", locale) }}
          variants={p.variants}
          initialSku={initial.sku}
          saved={saved}
        />
      </div>

      <div className="mt-20 grid grid-cols-1 gap-14 md:mt-32 lg:grid-cols-2 lg:gap-20">
        <div>
          <h2 className="text-3xl font-semibold md:text-4xl">{t.description}</h2>
          <p className="mt-5 max-w-prose whitespace-pre-line text-lg leading-relaxed md:text-xl md:leading-relaxed">{pick(p, "description", locale)}</p>
          <div className="mt-10 rounded-2xl bg-oak p-6 md:p-8">
            <h2 className="text-2xl font-semibold">{t.delivery}</h2>
            <ul className="mt-4 flex flex-col gap-2.5 leading-relaxed">
              {facts.map((f) => <li key={f}>{f}</li>)}
            </ul>
            <Link href={`/${locale}/policies`} className="mt-3 inline-flex min-h-11 items-center text-sea underline underline-offset-4">{t.allPolicies}</Link>
          </div>
        </div>
        {p.specs.length > 0 && (
          <div>
            <h2 className="text-3xl font-semibold md:text-4xl">{t.specs}</h2>
            <dl className="mt-5 divide-y border-y">
              {p.specs.map((s) => (
                <div key={s.k_en} className="grid grid-cols-[minmax(7rem,2fr)_3fr] gap-4 py-4">
                  <dt className="text-muted-foreground">{pick(s, "k", locale)}</dt>
                  <dd className="font-medium">{pick(s, "v", locale)}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>

      {related.length > 0 && (
        <section className="mt-20 md:mt-32">
          <h2 className="mb-8 text-3xl font-semibold md:text-4xl">{t.related}</h2>
          <ul className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-4 md:gap-x-5">
            {related.map((r) => <li key={r.id}><ProductCard product={r} locale={locale} className="h-full" /></li>)}
          </ul>
        </section>
      )}
    </div>
  );
}
