"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { ChevronDown, Search, SlidersHorizontal, X } from "lucide-react";
import { pick, type Locale } from "@/lib/i18n";
import { common } from "@/lib/i18n/common";
import { shop } from "@/lib/i18n/shop";
import { cn } from "@/lib/cn";
import { Button } from "../ui/button";
import { catalogHref, price, sortOptions, type CatalogParams } from "./catalog-params";

type Category = { slug: string; name_ar: string; name_en: string };
type Filters = Pick<CatalogParams, "stock" | "sale"> & { min: string; max: string };

/** State that follows the URL, so back and reload show what the address says. */
function useFromUrl<T>(value: T) {
  const [state, setState] = useState(value);
  const [seen, setSeen] = useState(JSON.stringify(value));
  if (seen !== JSON.stringify(value)) {
    setSeen(JSON.stringify(value));
    setState(value);
  }
  return [state, setState] as const;
}

const field = "h-11 w-full rounded-full border border-input bg-white px-4 text-base";

function FilterFields({ locale, value, onChange }: { locale: Locale; value: Filters; onChange: (v: Filters, now: boolean) => void }) {
  const t = shop[locale].catalog;
  const id = useId();
  return (
    <div className="flex flex-col gap-7">
      <fieldset>
        <legend className="mb-3 font-medium">{t.price}</legend>
        <div className="grid grid-cols-2 gap-3">
          {(["min", "max"] as const).map((k) => (
            <div key={k}>
              <label htmlFor={`${id}${k}`} className="mb-1 block text-sm text-muted-foreground">{t[k]}</label>
              <input id={`${id}${k}`} name={k} inputMode="numeric" autoComplete="off" dir="ltr" value={value[k]} onChange={(e) => onChange({ ...value, [k]: e.target.value }, false)} className={cn(field, "tabular-nums rtl:text-right")} />
            </div>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-col">
        {([["stock", t.inStock], ["sale", t.onSale]] as const).map(([k, label]) => (
          <label key={k} className="flex min-h-11 items-center gap-3">
            <input type="checkbox" name={k} value="1" checked={value[k]} onChange={(e) => onChange({ ...value, [k]: e.target.checked }, true)} className="size-5 shrink-0 cursor-pointer accent-sea" />
            {label}
          </label>
        ))}
      </div>
    </div>
  );
}

/** Search, category links, filters and sort around the server-rendered grid. Everything lives in the URL. */
export function CatalogShell({ locale, category, categories, params, summary, children }: { locale: Locale; category: string | null; categories: Category[]; params: CatalogParams; summary: string; children: React.ReactNode }) {
  const t = shop[locale].catalog;
  const router = useRouter();
  const path = usePathname();
  const query = useSearchParams();
  const [pending, start] = useTransition();
  const search = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [q, setQ] = useFromUrl(params.q);
  const [filters, setFilters] = useFromUrl<Filters>({ min: params.min?.toString() ?? "", max: params.max?.toString() ?? "", stock: params.stock, sale: params.sale });
  const base = `/${locale}/shop`;
  const here = category ? `${base}/${category}` : base;
  const active = Number(params.min !== undefined || params.max !== undefined) + Number(params.stock) + Number(params.sale);

  useEffect(() => {
    if (query.get("focus") !== "search") return;
    search.current?.focus();
    const rest = new URLSearchParams(query);
    rest.delete("focus");
    window.history.replaceState(null, "", rest.size ? `${path}?${rest}` : path);
  }, [query, path]);

  const go = (next: Partial<CatalogParams>) => start(() => router.push(catalogHref(here, { ...params, page: 1, ...next }), { scroll: false }));
  const apply = (f: Filters) => go({ q: q.trim(), min: price(f.min), max: price(f.max), stock: f.stock, sale: f.sale });
  const change = (f: Filters, now: boolean) => {
    setFilters(f);
    if (now) apply(f);
  };
  const clearHref = catalogHref(here, { sort: params.sort });
  const pill = "inline-flex min-h-11 shrink-0 items-center rounded-full px-5 transition-colors duration-300";

  return (
    <>
      <nav aria-label={t.categories} className="no-bar -mx-[clamp(1rem,4vw,3rem)] mt-6 flex gap-2 overflow-x-auto px-[clamp(1rem,4vw,3rem)] py-1 md:mt-8">
        {[{ slug: null as string | null, name: t.all }, ...categories.map((c) => ({ slug: c.slug as string | null, name: pick(c, "name", locale) }))].map((c) => (
          <Link key={c.slug ?? "all"} href={catalogHref(c.slug ? `${base}/${c.slug}` : base, { ...params, page: 1 })} aria-current={c.slug === category ? "page" : undefined}
            className={cn(pill, c.slug === category ? "bg-primary text-primary-foreground" : "bg-secondary hover:bg-sea-soft")}>{c.name}</Link>
        ))}
      </nav>

      <div className="mt-6 flex flex-wrap items-end gap-3 md:mt-8">
        <form role="search" action={here} onSubmit={(e) => { e.preventDefault(); go({ q: q.trim() }); }} className="flex min-w-0 basis-full items-center gap-2 rounded-full border border-input bg-white p-1 ps-4 has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-ring md:flex-1 md:basis-0">
          <Search aria-hidden className="hidden size-5 shrink-0 text-muted-foreground sm:block" />
          <label htmlFor="catalog-search" className="sr-only">{t.searchLabel}</label>
          <input id="catalog-search" ref={search} type="search" name="q" enterKeyHint="search" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.searchPlaceholder} className="h-11 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground" />
          <Button type="submit" size="md">{t.searchSubmit}</Button>
        </form>
        <Button variant="secondary" size="lg" className="h-[3.25rem] flex-1 text-base md:flex-none lg:hidden" onClick={() => dialog.current?.showModal()} aria-haspopup="dialog">
          <SlidersHorizontal aria-hidden />
          {t.filters}
          {active > 0 && <span className="flex size-6 items-center justify-center rounded-full bg-sea text-sm text-white">{active}</span>}
        </Button>
        <div className="flex flex-1 items-center gap-2 md:flex-none">
          <label htmlFor="catalog-sort" className="sr-only md:not-sr-only md:whitespace-nowrap md:text-muted-foreground">{t.sortLabel}</label>
          <span className="relative w-full">
            <select id="catalog-sort" value={params.sort} onChange={(e) => go({ sort: e.target.value as CatalogParams["sort"] })} className="h-[3.25rem] w-full cursor-pointer appearance-none rounded-full border border-input bg-white ps-5 pe-12 text-base">
              {sortOptions.map((s) => <option key={s} value={s}>{t.sorts[s]}</option>)}
            </select>
            <ChevronDown aria-hidden className="pointer-events-none absolute end-4 top-1/2 size-5 -translate-y-1/2" />
          </span>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[15rem_1fr] xl:gap-14">
        <aside className="hidden lg:block">
          <form className="sticky top-28" onSubmit={(e) => { e.preventDefault(); apply(filters); }}>
            <h2 className="sr-only">{t.filters}</h2>
            <FilterFields locale={locale} value={filters} onChange={change} />
            <Button type="submit" variant="secondary" className="mt-5 w-full">{t.apply}</Button>
            {active > 0 && <Link href={clearHref} className="mt-2 inline-flex min-h-11 w-full items-center justify-center text-sea underline underline-offset-4">{t.clear}</Link>}
          </form>
        </aside>
        <div className={cn("min-w-0 transition-opacity duration-300", pending && "opacity-50")} aria-busy={pending}>
          <p role="status" className="mb-5 text-muted-foreground">{summary}</p>
          {children}
        </div>
      </div>

      <dialog ref={dialog} aria-labelledby="filter-title" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
        className="m-0 mt-auto max-h-[88dvh] w-full max-w-none rounded-t-2xl bg-white text-foreground backdrop:bg-foreground/40 sm:mx-auto sm:mb-auto sm:max-w-md sm:rounded-2xl">
        <form className="p-6" onSubmit={(e) => { e.preventDefault(); dialog.current?.close(); apply(filters); }}>
          <div className="mb-6 flex items-center justify-between">
            <h2 id="filter-title" className="text-2xl font-semibold">{t.filters}</h2>
            <Button variant="quiet" size="icon" aria-label={common[locale].close} onClick={() => dialog.current?.close()}><X aria-hidden /></Button>
          </div>
          <FilterFields locale={locale} value={filters} onChange={(f) => setFilters(f)} />
          <div className="mt-7 flex flex-col gap-2">
            <Button type="submit" size="lg">{t.show}</Button>
            {active > 0 && <Link href={clearHref} onClick={() => dialog.current?.close()} className="inline-flex min-h-11 items-center justify-center text-sea underline underline-offset-4">{t.clear}</Link>}
          </div>
        </form>
      </dialog>
    </>
  );
}
