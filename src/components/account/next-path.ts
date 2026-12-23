import type { Locale } from "@/lib/i18n";

const base = "http://same.invalid";

/** A path on this site to return to after signing in, in the current language. Anything else becomes the account page. */
export function safeNext(value: unknown, locale: Locale): string {
  const home = `/${locale}/account`;
  if (typeof value !== "string" || value.length > 500 || !URL.canParse(value, base)) return home;
  const url = new URL(value, base);
  if (url.origin !== base || !/^\/(ar|en)(\/|$)/.test(url.pathname)) return home;
  if (/^\/(ar|en)\/account\/(login|register|reset|confirm|new-password)/.test(url.pathname)) return home;
  return url.pathname.replace(/^\/(ar|en)/, `/${locale}`) + url.search + url.hash;
}
