"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";
import { Boxes, ChartColumn, History, Languages, LayoutDashboard, LogOut, Menu, Package, Settings, ShoppingCart, Store, TicketPercent, X } from "lucide-react";
import { other, type Locale } from "@/lib/i18n";
import { shell } from "@/lib/i18n/admin";
import { cn } from "@/lib/cn";
import { signOut } from "@/server/admin/auth";

const items = [
  { key: "overview", path: "", icon: LayoutDashboard },
  { key: "analytics", path: "/analytics", icon: ChartColumn },
  { key: "orders", path: "/orders", icon: ShoppingCart },
  { key: "products", path: "/products", icon: Package },
  { key: "inventory", path: "/inventory", icon: Boxes },
  { key: "coupons", path: "/coupons", icon: TicketPercent },
  { key: "settings", path: "/settings", icon: Settings },
  { key: "activity", path: "/activity", icon: History },
] as const;

const row = "flex min-h-11 items-center gap-3 rounded-lg px-3 text-[0.95rem] transition-colors duration-200 hover:bg-secondary [&_svg]:size-[1.15rem] [&_svg]:shrink-0";

function LanguageLink({ locale }: { locale: Locale }) {
  const path = usePathname();
  const query = useSearchParams().toString();
  const to = other(locale);
  return (
    <a href={`${path.replace(/^\/(ar|en)/, `/${to}`)}${query ? `?${query}` : ""}`} lang={to} hrefLang={to} className={row}>
      <Languages aria-hidden />{shell[locale].switchLanguage}
    </a>
  );
}

function Links({ locale, demo }: { locale: Locale; demo: boolean }) {
  const t = shell[locale];
  const path = usePathname();
  const base = `/${locale}/admin`;
  return (
    <>
      <nav aria-label={t.nav} className="flex flex-col gap-0.5">
        {items.filter((i) => !(demo && i.key === "activity")).map(({ key, path: p, icon: Icon }) => {
          const href = base + p;
          const on = p ? path === href || path.startsWith(`${href}/`) : path === href;
          return (
            <Link key={key} href={href} aria-current={on ? "page" : undefined} className={cn(row, on && "bg-sea-soft font-semibold text-sea hover:bg-sea-soft")}>
              <Icon aria-hidden />{t[key]}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto flex flex-col gap-0.5 border-t pt-3">
        <p className="px-3 pb-1 text-sm text-muted-foreground">{demo ? t.demoRole : t.adminRole}</p>
        <a href={`/${locale}`} className={row}><Store aria-hidden />{t.openStore}</a>
        <Suspense><LanguageLink locale={locale} /></Suspense>
        <form action={signOut.bind(null, locale)}>
          <button type="submit" className={cn(row, "w-full")}><LogOut aria-hidden className="rtl:-scale-x-100" />{t.signOut}</button>
        </form>
      </div>
    </>
  );
}

function Brand({ locale }: { locale: Locale }) {
  return (
    <Link href={`/${locale}/admin`} className="flex min-h-11 items-center gap-2 px-3 text-lg font-semibold">
      <span aria-hidden className="size-5 rounded-full bg-foreground shadow-[inset_0_0_0_4px_var(--foreground),inset_0_0_0_6px_#fff]" />
      {shell[locale].title}
    </Link>
  );
}

export function AdminNav({ locale, demo }: { locale: Locale; demo: boolean }) {
  const t = shell[locale];
  const menu = useRef<HTMLDialogElement>(null);
  const path = usePathname();
  useEffect(() => { menu.current?.close(); }, [path]);
  const icon = "inline-flex size-11 items-center justify-center rounded-full hover:bg-secondary";
  return (
    <>
      <aside className="sticky top-0 hidden h-dvh flex-col gap-4 overflow-y-auto border-e bg-white p-3 lg:flex">
        <Brand locale={locale} />
        <Links locale={locale} demo={demo} />
      </aside>
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b bg-white px-2 py-1.5 lg:hidden">
        <Brand locale={locale} />
        <button type="button" className={icon} onClick={() => menu.current?.showModal()} aria-label={t.menu} aria-haspopup="dialog"><Menu aria-hidden className="size-5" /></button>
      </header>
      <dialog ref={menu} aria-label={t.menu} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }} className="m-0 h-dvh max-h-none w-[min(19rem,85vw)] max-w-none overflow-y-auto bg-white p-3 text-foreground backdrop:bg-foreground/40 open:flex open:flex-col open:gap-4 lg:hidden">
        <div className="flex items-center justify-between">
          <Brand locale={locale} />
          <button type="button" className={icon} onClick={() => menu.current?.close()} aria-label={t.close}><X aria-hidden className="size-5" /></button>
        </div>
        <Links locale={locale} demo={demo} />
      </dialog>
    </>
  );
}
