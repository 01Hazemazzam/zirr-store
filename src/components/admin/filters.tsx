import Link from "next/link";
import { Search } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { list } from "@/lib/i18n/admin";
import { cn } from "@/lib/cn";
import { num } from "@/lib/format";
import { buttonVariants } from "@/components/ui/button";
import { control } from "@/components/ui/input";

export type Query = Record<string, string | undefined>;

export function withQuery(base: string, q: Query) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) if (v) p.set(k, v);
  const s = p.toString();
  return s ? `${base}?${s}` : base;
}

type Option = { value: string; label: string };

/** A plain GET form: the filters live in the address, so reload, back and sharing keep them. */
export function FilterBar({ locale, action, q, searchLabel, selects = [], keep = {} }: { locale: Locale; action: string; q: Query; searchLabel: string; selects?: { name: string; label: string; options: Option[] }[]; keep?: Query }) {
  const t = list[locale];
  const dirty = Boolean(q.q) || selects.some((s) => q[s.name]) || Object.values(keep).some(Boolean);
  return (
    <form key={JSON.stringify(q)} action={action} role="search" className="flex flex-wrap items-center gap-2 border-b p-3 md:px-5">
      {Object.entries(keep).map(([k, v]) => v && <input key={k} type="hidden" name={k} value={v} />)}
      <label className="relative min-w-0 flex-[1_1_16rem]">
        <span className="sr-only">{searchLabel}</span>
        <Search aria-hidden className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input type="search" name="q" defaultValue={q.q} placeholder={searchLabel} className={cn(control, "h-11 ps-9")} />
      </label>
      {selects.map((s) => (
        <label key={s.name} className="flex-[1_1_9rem] md:flex-none">
          <span className="sr-only">{s.label}</span>
          <select name={s.name} defaultValue={q[s.name] ?? ""} className={cn(control, "h-11 pe-2")}>
            {s.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
      ))}
      <button type="submit" className={buttonVariants({ variant: "secondary" })}>{t.apply}</button>
      {dirty && <Link href={action} className={buttonVariants({ variant: "quiet" })}>{t.clear}</Link>}
    </form>
  );
}

export function Chips({ items, label }: { label: string; items: { href: string; label: string; on: boolean; count?: number }[] }) {
  return (
    <nav aria-label={label} className="no-bar flex gap-1 overflow-x-auto border-b px-3 py-2 md:px-5">
      {items.map((c) => (
        <Link key={c.href} href={c.href} aria-current={c.on ? "page" : undefined} className={cn("inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[0.95rem] whitespace-nowrap hover:bg-secondary", c.on && "bg-primary text-primary-foreground hover:bg-primary")}>
          {c.label}
          {c.count !== undefined && <span className={cn("text-sm tabular-nums text-muted-foreground", c.on && "text-primary-foreground/80")}>{num(c.count)}</span>}
        </Link>
      ))}
    </nav>
  );
}

export function Pagination({ locale, page, size, total, href }: { locale: Locale; page: number; size: number; total: number; href: (page: number) => string }) {
  const t = list[locale];
  const pages = Math.max(1, Math.ceil(total / size));
  const link = buttonVariants({ variant: "secondary" });
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3 md:px-5">
      <p className="text-sm text-muted-foreground">{t.results.replace("{n}", num(total))} · {t.page.replace("{page}", String(page)).replace("{pages}", String(pages))}</p>
      {pages > 1 && (
        <div className="flex gap-2">
          {page > 1 && <Link className={link} href={href(page - 1)}>{t.previous}</Link>}
          {page < pages && <Link className={link} href={href(page + 1)}>{t.next}</Link>}
        </div>
      )}
    </div>
  );
}
