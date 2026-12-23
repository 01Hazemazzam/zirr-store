import type { Locale } from "@/lib/i18n";
import { common } from "@/lib/i18n/common";
import { money } from "@/lib/format";
import { cn } from "@/lib/cn";

export function Price({ price, was, locale, className }: { price: number; was?: number | null; locale: Locale; className?: string }) {
  return (
    <span className={cn("inline-flex flex-wrap items-baseline gap-x-2 tabular-nums", className)}>
      <bdi className={cn("font-semibold", was && "text-coral")}>{money(price, locale)}</bdi>
      {was ? (
        <span className="text-[0.85em] text-muted-foreground">
          <span className="sr-only">{common[locale].was} </span>
          <s><bdi>{money(was, locale)}</bdi></s>
        </span>
      ) : null}
    </span>
  );
}
