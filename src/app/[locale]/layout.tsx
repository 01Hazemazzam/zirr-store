import type { Metadata, Viewport } from "next";
import { Alexandria, Outfit } from "next/font/google";
import { notFound } from "next/navigation";
import { dir, isLocale, locales } from "@/lib/i18n";
import { siteUrl } from "@/lib/env";
import "../globals.css";

const outfit = Outfit({ subsets: ["latin"], variable: "--font-latin", display: "swap", adjustFontFallback: false });
const alexandria = Alexandria({ subsets: ["arabic"], variable: "--font-arabic", display: "swap" });

export const metadata: Metadata = { metadataBase: new URL(siteUrl()), title: { default: "Zirr", template: "%s | Zirr" } };
export const viewport: Viewport = { themeColor: "#e6dacd", width: "device-width", initialScale: 1 };
export const generateStaticParams = () => locales.map((locale) => ({ locale }));

export default async function RootLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  // Outfit first in both languages, so digits and Latin names match. Arabic letters fall through to Alexandria.
  const fonts = { "--font-body": "var(--font-latin), var(--font-arabic)" } as React.CSSProperties;
  return (
    <html lang={locale} dir={dir(locale)} className={`${outfit.variable} ${alexandria.variable}`} style={fonts}>
      <body>{children}</body>
    </html>
  );
}
