import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { common } from "@/lib/i18n/common";
import { fill, shop } from "@/lib/i18n/shop";
import { cn } from "@/lib/cn";

export function Pagination({ locale, page, pages, href }: { locale: Locale; page: number; pages: number; href: (page: number) => string }) {
  if (pages < 2) return null;
  const t = shop[locale].catalog;
  const [Back, Forward] = locale === "ar" ? [ArrowRight, ArrowLeft] : [ArrowLeft, ArrowRight];
  const shown = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1);
  const item = "inline-flex size-11 items-center justify-center rounded-full tabular-nums transition-colors duration-300";
  return (
    <nav aria-label={t.pages} className="mt-14 flex flex-wrap items-center justify-center gap-1.5">
      {page > 1 && <Link href={href(page - 1)} className={cn(item, "hover:bg-secondary")} aria-label={common[locale].previous}><Back aria-hidden className="size-5" /></Link>}
      {shown.map((n, i) => (
        <span key={n} className="flex items-center gap-1.5">
          {i > 0 && n - shown[i - 1] > 1 && <span aria-hidden>…</span>}
          <Link href={href(n)} aria-label={fill(t.page, { n })} aria-current={n === page ? "page" : undefined} className={cn(item, n === page ? "bg-primary text-primary-foreground" : "hover:bg-secondary")}>{n}</Link>
        </span>
      ))}
      {page < pages && <Link href={href(page + 1)} className={cn(item, "hover:bg-secondary")} aria-label={common[locale].next}><Forward aria-hidden className="size-5" /></Link>}
    </nav>
  );
}
