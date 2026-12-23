import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import { analytics } from "@/lib/i18n/analytics";
import { cn } from "@/lib/cn";
import { cairoDay, day } from "@/lib/format";
import { presets, type Period } from "@/lib/analytics/period";
import type { Overview, Scope } from "@/lib/analytics/types";
import { withQuery } from "@/components/admin/filters";
import { Button } from "@/components/ui/button";
import { control } from "@/components/ui/input";

/** One row above everything it controls. The choice lives in the address. */
export function PeriodBar({ locale, base, period, scope, overview, canChooseScope }: { locale: Locale; base: string; period: Period; scope: Scope; overview: Overview; canChooseScope: boolean }) {
  const t = analytics[locale];
  const range = (a: string, b: string) => `${day(a, locale, { day: "numeric", month: "short" })} – ${day(b, locale, { day: "numeric", month: "short", year: "numeric" })}`;
  const kept = scope === "all" ? undefined : scope;
  const date = "h-11 w-auto min-w-32 flex-1 px-2 sm:flex-none sm:px-3";
  return (
    <div className="mb-4 rounded-xl border bg-white p-3 md:mb-6 md:px-4">
      <div className="flex flex-wrap items-center gap-2">
        <nav aria-label={t.period} className="flex rounded-full bg-secondary p-1 max-sm:w-full">
          {presets.map((n) => (
            <Link key={n} href={withQuery(base, { p: String(n), scope: kept })} aria-current={period.preset === n ? "true" : undefined} className={cn("flex min-h-10 items-center justify-center rounded-full px-4 text-[0.95rem] max-sm:flex-1 max-sm:px-2", period.preset === n ? "bg-white font-semibold shadow-sm" : "text-muted-foreground hover:text-foreground")}>{t.lastDays.replace("{n}", String(n))}</Link>
          ))}
        </nav>
        <form key={`${period.from}${period.to}${scope}`} action={base} className="flex flex-wrap items-center gap-2 max-sm:w-full lg:ms-auto">
          <input aria-label={t.from} type="date" name="from" required defaultValue={period.from} max={cairoDay()} className={cn(control, date)} />
          <span aria-hidden>–</span>
          <input aria-label={t.to} type="date" name="to" required defaultValue={period.to} max={cairoDay()} className={cn(control, date)} />
          {canChooseScope && (
            <select aria-label={t.scope} name="scope" defaultValue={scope} className={cn(control, "h-11 w-auto pe-2 max-sm:flex-1")}>
              <option value="all">{t.scopeAll}</option><option value="real">{t.scopeReal}</option><option value="demo">{t.scopeDemo}</option>
            </select>
          )}
          <Button type="submit" variant="secondary" className="max-sm:flex-1">{t.apply}</Button>
        </form>
      </div>
      <p className="mt-2.5 text-sm text-muted-foreground">
        <span className="font-medium text-foreground">{range(overview.from, overview.to)}</span>{". "}
        {overview.previous_complete ? t.compared.replace("{from} – {to}", range(overview.previous_from, overview.previous_to)) : t.noComparison}{". "}
        {scope !== "real" && (overview.has_real && scope === "all" ? t.mixedData : t.demoData)}
      </p>
    </div>
  );
}
