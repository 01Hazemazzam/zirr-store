import type { Metadata } from "next";
import { getWishlist } from "@/components/account/data";
import { Empty, pageTitle } from "@/components/account/empty";
import { pageLocale, requireViewer } from "@/components/account/session";
import { WishlistRemove } from "@/components/account/wishlist-remove";
import { ProductCard } from "@/components/shop/product-card";
import { isLocale, pick } from "@/lib/i18n";
import { account } from "@/lib/i18n/account";
import { fill } from "@/lib/i18n/shop";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: account[locale].wishlist.title, robots: { index: false } } : {};
}

export default async function WishlistPage({ params }: Props) {
  const locale = await pageLocale(params);
  const viewer = await requireViewer(locale, "/account/wishlist");
  const items = await getWishlist(viewer.id);
  const t = account[locale].wishlist;
  const demo = viewer.role === "demo_admin";
  return (
    <>
      <h1 className={pageTitle}>{t.title}</h1>
      {!items.length ? (
        <Empty title={t.emptyTitle} text={t.emptyText} href={`/${locale}/shop`} action={t.browse} />
      ) : (
        <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
          {items.map((i) => (
            <li key={i.id} className="flex min-w-0 flex-col">
              {i.product ? (
                <ProductCard product={i.product} locale={locale} className="flex-1" />
              ) : (
                <p className="flex aspect-square items-center justify-center rounded-xl bg-muted p-4 text-center text-muted-foreground">{t.gone}</p>
              )}
              <WishlistRemove locale={locale} productId={i.id} label={fill(t.removeName, { name: i.product ? pick(i.product, "name", locale) : t.gone })} disabled={demo} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
