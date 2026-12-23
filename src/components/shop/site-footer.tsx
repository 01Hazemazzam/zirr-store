import Link from "next/link";
import { pick, type Locale } from "@/lib/i18n";
import { common } from "@/lib/i18n/common";
import { Logo } from "./site-header";

export function SiteFooter({ locale, categories }: { locale: Locale; categories: { slug: string; name_ar: string; name_en: string }[] }) {
  const t = common[locale];
  const link = "py-1.5 text-white/80 transition-colors duration-300 hover:text-white";
  const column = "flex flex-col items-start";
  return (
    <footer className="bg-primary text-white">
      <div className="wrap grid gap-12 py-16 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
        <div className="max-w-sm">
          <Logo locale={locale} className="[--logo-inner:var(--primary)]" />
          <p className="mt-5 leading-relaxed text-white/75">{t.footerNote}</p>
        </div>
        <nav aria-labelledby="f1" className={column}>
          <h2 id="f1" className="mb-2 font-medium">{t.shopHeading}</h2>
          {categories.map((c) => <Link key={c.slug} className={link} href={`/${locale}/shop/${c.slug}`}>{pick(c, "name", locale)}</Link>)}
        </nav>
        <nav aria-labelledby="f2" className={column}>
          <h2 id="f2" className="mb-2 font-medium">{t.helpHeading}</h2>
          <Link className={link} href={`/${locale}/policies`}>{t.policies}</Link>
          <Link className={link} href={`/${locale}/account/orders`}>{t.orders}</Link>
          <Link className={link} href={`/${locale}/account/wishlist`}>{t.wishlist}</Link>
        </nav>
        <nav aria-labelledby="f3" className={column}>
          <h2 id="f3" className="mb-2 font-medium">{t.projectHeading}</h2>
          <Link className={link} href={`/${locale}/about`}>{t.about}</Link>
          <Link className={link} href={`/${locale}/admin/demo`}>{t.adminDemo}</Link>
        </nav>
      </div>
    </footer>
  );
}
