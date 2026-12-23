import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { common } from "@/lib/i18n/common";
import { listCategories, getSettings } from "@/lib/catalog/queries";
import { AssistantProvider } from "@/components/assistant/provider";
import { CartProvider } from "@/components/shop/cart-provider";
import { SiteHeader } from "@/components/shop/site-header";
import { SiteFooter } from "@/components/shop/site-footer";

export const revalidate = 60;

export default async function ShopLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [categories, settings] = await Promise.all([listCategories(), getSettings()]);
  return (
    <CartProvider locale={locale}>
      <AssistantProvider locale={locale} settings={settings.assistant} supportEmail={settings.store.support_email}>
        <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-primary focus:px-5 focus:py-3 focus:text-primary-foreground">
          {common[locale].skip}
        </a>
        <SiteHeader locale={locale} categories={categories} />
        <main id="content" tabIndex={-1} className="w-full max-w-full overflow-x-clip outline-none">{children}</main>
        <SiteFooter locale={locale} categories={categories} />
      </AssistantProvider>
    </CartProvider>
  );
}
