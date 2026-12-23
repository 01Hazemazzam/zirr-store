"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { Menu, MessageCircle, Search, ShoppingBag, User, X } from "lucide-react";
import { other, pick, type Locale } from "@/lib/i18n";
import { common } from "@/lib/i18n/common";
import { cn } from "@/lib/cn";
import { useAssistant } from "../assistant/provider";
import { useCart } from "./cart-provider";

type Category = { slug: string; name_ar: string; name_en: string };

export function Logo({ locale, className }: { locale: Locale; className?: string }) {
  return (
    <Link href={`/${locale}`} className={cn("inline-flex items-center gap-2 text-2xl font-semibold leading-none", className)}>
      {/* A button with its press ring: "zirr" is Arabic for button. */}
      <svg viewBox="0 0 28 28" className="size-7" aria-hidden="true">
        <circle cx="14" cy="14" r="13" fill="currentColor" />
        <circle cx="14" cy="14" r="8.25" fill="none" stroke="var(--logo-inner,#fff)" strokeWidth="1.6" />
        <circle cx="11.4" cy="14" r="1.5" fill="var(--logo-inner,#fff)" />
        <circle cx="16.6" cy="14" r="1.5" fill="var(--logo-inner,#fff)" />
      </svg>
      {common[locale].store}
    </Link>
  );
}

function LanguageLink({ locale, className, short }: { locale: Locale; className?: string; short?: boolean }) {
  const path = usePathname();
  const query = useSearchParams().toString();
  const to = other(locale);
  return (
    <a href={`${path.replace(/^\/(ar|en)/, `/${to}`)}${query ? `?${query}` : ""}`} lang={to} hrefLang={to} className={className} aria-label={short ? common[locale].switchLanguage : undefined}>
      {short ? (to === "ar" ? "ع" : "EN") : common[locale].switchLanguage}
    </a>
  );
}

export function SiteHeader({ locale, categories }: { locale: Locale; categories: Category[] }) {
  const t = common[locale];
  const { count } = useCart();
  const assistant = useAssistant();
  const menu = useRef<HTMLDialogElement>(null);
  const path = usePathname();
  const [solid, setSolid] = useState(false);

  useEffect(() => {
    const f = () => setSolid(window.scrollY > 24);
    f();
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);
  useEffect(() => { menu.current?.close(); }, [path]);

  const icon = "relative inline-flex size-11 items-center justify-center rounded-full transition-colors duration-300 hover:bg-foreground/8 [&_svg]:size-5";
  const link = "rounded-full px-3.5 py-2.5 text-[0.95rem] transition-colors duration-300 hover:bg-foreground/8";
  return (
    <>
      <p className="relative z-50 bg-primary px-4 py-2 text-center text-[0.8rem] leading-snug text-primary-foreground sm:text-sm">{t.demoNotice}</p>
      <header className="pointer-events-none sticky top-0 z-50 h-0">
        <div aria-hidden className={cn("absolute inset-x-0 top-0 h-20 backdrop-blur-lg [mask-image:linear-gradient(black_55%,transparent)] transition-opacity duration-500 md:h-24", solid ? "opacity-100" : "opacity-0")} />
        <div className="wrap relative pt-3 md:pt-5">
          <div className={cn("pointer-events-auto flex h-16 items-center justify-between gap-2 rounded-full lg:grid lg:grid-cols-[1fr_auto_1fr] border border-white/60 bg-white/72 pe-2 ps-5 backdrop-blur-xl transition-[background-color,box-shadow] duration-500", solid && "bg-white/92 shadow-[0_10px_40px_-12px_rgb(16_32_43/0.28)]")}>
            <Logo locale={locale} />
            <nav aria-label={t.shopHeading} className="hidden items-center lg:flex">
              <Link href={`/${locale}/shop`} className={link}>{t.shop}</Link>
              {categories.slice(0, 4).map((c) => <Link key={c.slug} href={`/${locale}/shop/${c.slug}`} className={link}>{pick(c, "name", locale)}</Link>)}
            </nav>
            <div className="flex items-center justify-end">
              <Suspense><LanguageLink locale={locale} short className={cn(icon, "font-medium sm:hidden")} /></Suspense>
              <Suspense fallback={<span className="hidden w-20 sm:block" />}><LanguageLink locale={locale} className={cn(link, "hidden sm:block")} /></Suspense>
              <Link href={`/${locale}/shop?focus=search`} className={cn(icon, "hidden sm:inline-flex")} aria-label={t.search}><Search aria-hidden /></Link>
              {assistant.enabled && <button type="button" className={cn(icon, "xl:w-auto xl:gap-2 xl:px-3.5")} onClick={() => assistant.open()} aria-label={t.askAssistant}><MessageCircle aria-hidden /><span aria-hidden className="hidden text-[0.95rem] xl:inline">{t.assistant}</span></button>}
              <Link href={`/${locale}/account`} className={cn(icon, "hidden sm:inline-flex")} aria-label={t.account}><User aria-hidden /></Link>
              <Link href={`/${locale}/cart`} className={icon} aria-label={`${t.cart} (${count})`}>
                <ShoppingBag aria-hidden />
                {count > 0 && <span className="absolute end-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-sea px-1 text-xs font-semibold tabular-nums text-white">{count}</span>}
              </Link>
              <button type="button" className={cn(icon, "lg:hidden")} onClick={() => menu.current?.showModal()} aria-label={t.menu} aria-haspopup="dialog"><Menu aria-hidden /></button>
            </div>
          </div>
        </div>
      </header>

      <dialog ref={menu} aria-label={t.menu} onClick={(e) => { if (e.target === e.currentTarget || (e.target as Element).closest("a")) e.currentTarget.close(); }} className="m-0 ms-auto h-dvh max-h-none w-[min(24rem,88vw)] max-w-none bg-white p-6 text-foreground backdrop:bg-foreground/40 open:flex open:flex-col">
        <div className="flex items-center justify-between">
          <Logo locale={locale} />
          <button type="button" className={icon} onClick={() => menu.current?.close()} aria-label={t.close}><X aria-hidden /></button>
        </div>
        <nav aria-label={t.menu} className="mt-8 flex flex-col gap-1 text-2xl font-medium">
          <Link className="py-2.5" href={`/${locale}/shop`}>{t.shop}</Link>
          {categories.map((c) => <Link key={c.slug} className="py-2.5" href={`/${locale}/shop/${c.slug}`}>{pick(c, "name", locale)}</Link>)}
        </nav>
        <div className="mt-auto flex flex-col gap-1 border-t pt-5 text-lg">
          <Link className="py-2" href={`/${locale}/shop?focus=search`}>{t.search}</Link>
          <Link className="py-2" href={`/${locale}/account`}>{t.account}</Link>
          <Suspense><LanguageLink locale={locale} className="py-2" /></Suspense>
        </div>
      </dialog>
    </>
  );
}
