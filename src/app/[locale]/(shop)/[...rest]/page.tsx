import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { shop } from "@/lib/i18n/shop";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: shop[locale].problem.notFoundTitle } : {};
}

/** Any address the store does not have, so it gets the store's own 404 in the right language. */
export default function Unknown() {
  notFound();
}
