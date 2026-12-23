import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";
import { locales } from "@/lib/i18n";

export default function robots(): MetadataRoute.Robots {
  const hidden = ["/admin", "/account", "/cart", "/checkout", "/order/"];
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", ...locales.flatMap((l) => hidden.map((p) => `/${l}${p}`))] },
    sitemap: new URL("/sitemap.xml", siteUrl()).toString(),
  };
}
