import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { shop } from "@/lib/i18n/shop";
import { readCart } from "@/lib/cart/server";
import { getSettings } from "@/lib/catalog/queries";
import { getViewer, userDb } from "@/lib/supabase/server";
import { CheckoutForm, type SavedAddress } from "@/components/shop/checkout-form";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: shop[locale].checkout.title, robots: { index: false } } : {};
}

/** What we already know about a signed-in customer. The shared demo account counts as a guest. */
async function customer() {
  const viewer = await getViewer();
  if (!viewer || viewer.role === "demo_admin") return null;
  const db = await userDb();
  const [addresses, profile] = await Promise.all([
    db.from("addresses").select("id, label, full_name, phone, governorate, city, street, notes").eq("user_id", viewer.id).order("is_default", { ascending: false }).order("created_at", { ascending: false }),
    db.from("profiles").select("full_name, phone").eq("id", viewer.id).maybeSingle(),
  ]);
  if (addresses.error) throw new Error(`addresses: ${addresses.error.message}`);
  return { email: viewer.email ?? "", full_name: profile.data?.full_name ?? "", phone: profile.data?.phone ?? "", addresses: addresses.data as SavedAddress[] };
}

export default async function CheckoutPage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [standard, express, settings, who] = await Promise.all([readCart("standard"), readCart("express"), getSettings(), customer()]);
  return (
    <div className="wrap pb-24 pt-28 md:pb-32 md:pt-36">
      <h1 className="text-4xl font-semibold leading-tight md:text-6xl">{shop[locale].checkout.title}</h1>
      <CheckoutForm locale={locale} carts={{ standard, express }} delivery={settings.delivery} customer={who} idempotencyKey={crypto.randomUUID()} />
    </div>
  );
}
