import { ArrowDown, ArrowUp } from "lucide-react";
import { cn } from "@/lib/cn";
import type { Locale } from "@/lib/i18n";
import { analytics } from "@/lib/i18n/analytics";
import { num } from "@/lib/format";
import { change } from "@/lib/analytics/period";

export type MetricProps = { label: string; value: number | null; previous?: number | null; show: (v: number) => string; upIsGood?: boolean | null; note?: string };

export function Delta({ now, before, locale, upIsGood = true }: { now: number | null; before: number | null; locale: Locale; upIsGood?: boolean | null }) {
  const d = change(now, before);
  if (d === null) return null;
  const flat = Math.abs(d) < 0.5;
  const good = upIsGood === null || flat ? null : d > 0 === upIsGood;
  const Icon = d > 0 ? ArrowUp : ArrowDown;
  return (
    <span className={cn("inline-flex items-center gap-1 font-medium tabular-nums", good === null ? "text-muted-foreground" : good ? "text-leaf" : "text-destructive")}>
      {!flat && <Icon aria-hidden className="size-4" />}<bdi>{num(Math.abs(d))}%</bdi><span className="sr-only">{d > 0 ? "+" : "−"} {analytics[locale].versus}</span>
    </span>
  );
}

export function Metric({ label, value, previous = null, show, upIsGood = true, note, locale, big }: MetricProps & { locale: Locale; big?: boolean }) {
  const t = analytics[locale];
  return (
    <div className="flex min-w-0 flex-col gap-1 bg-white p-4 md:p-5">
      <dt className="text-[0.95rem] text-muted-foreground">{label}</dt>
      <dd className="flex flex-1 flex-col gap-1">
        <span className={cn("font-semibold leading-tight", big ? "text-[1.6rem] md:text-3xl" : "text-xl md:text-2xl")}><bdi>{value === null ? "—" : show(value)}</bdi></span>
        {(previous !== null || note) && (
          <span className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
            {previous !== null && <><Delta now={value} before={previous} locale={locale} upIsGood={upIsGood} /><span>{t.previous}: <bdi>{show(previous)}</bdi></span></>}
            {note && <span>{note}</span>}
          </span>
        )}
      </dd>
    </div>
  );
}

export function MetricGrid({ children, className }: { children: React.ReactNode; className?: string }) {
  return <dl className={cn("grid gap-px overflow-hidden rounded-xl border bg-border", className)}>{children}</dl>;
}
