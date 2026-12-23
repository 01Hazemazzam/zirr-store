import Image from "next/image";
import Link from "next/link";
import { pick, type Locale } from "@/lib/i18n";
import { common } from "@/lib/i18n/common";
import type { ProductCardData } from "@/lib/catalog/types";
import { cn } from "@/lib/cn";
import { Price } from "./price";

export function ProductCard({ product: p, locale, sizes = "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw", priority, className, children }: { product: ProductCardData; locale: Locale; sizes?: string; priority?: boolean; className?: string; children?: React.ReactNode }) {
  const t = common[locale];
  return (
    <article className={cn("group relative flex flex-col", className)}>
      <div className="relative aspect-square overflow-hidden rounded-xl bg-wall">
        {p.image && <Image src={p.image} alt="" fill sizes={sizes} preload={priority} className={cn("object-cover transition-transform duration-700 ease-out group-hover:scale-105", !p.in_stock && "opacity-60")} />}
      </div>
      <div className="flex flex-1 flex-col gap-1 pt-4">
        <h3 className="text-lg font-medium leading-snug">
          <Link href={`/${locale}/product/${p.slug}`} className="after:absolute after:inset-0 after:content-['']">{pick(p, "name", locale)}</Link>
        </h3>
        <p className="text-[0.95rem] leading-relaxed text-muted-foreground">{pick(p, "tagline", locale)}</p>
        <div className="mt-auto flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 pt-2">
          <Price price={p.price} was={p.compare_at_price} locale={locale} />
          {!p.in_stock ? <span className="text-sm text-muted-foreground">{t.outOfStock}</span> : p.is_low ? <span className="text-sm text-coral">{t.lowStock}</span> : null}
        </div>
      </div>
      {children}
    </article>
  );
}
