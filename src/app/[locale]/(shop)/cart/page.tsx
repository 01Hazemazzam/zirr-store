import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { shop } from "@/lib/i18n/shop";
import { readCart } from "@/lib/cart/server";
import { getSettings } from "@/lib/catalog/queries";
import { CartView } from "@/components/shop/cart-view";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: shop[locale].cart.title, robots: { index: false } } : {};
}

export default async function CartPage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [cart, settings] = await Promise.all([readCart(), getSettings()]);
  const freeGap = Math.max(settings.delivery.free_from - (cart.subtotal - cart.discount), 0);
  return (
    <div className="wrap pb-24 pt-28 md:pb-32 md:pt-36">
      <h1 className="text-4xl font-semibold leading-tight md:text-6xl">{shop[locale].cart.title}</h1>
      <CartView locale={locale} cart={cart} freeGap={freeGap} />
    </div>
  );
}
