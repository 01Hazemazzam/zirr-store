"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { LogOut } from "lucide-react";
import { account } from "@/lib/i18n/account";
import type { Locale } from "@/lib/i18n";
import { cn } from "@/lib/cn";
import { signOut } from "@/server/auth";
import { useCart } from "../shop/cart-provider";
import { Button } from "../ui/button";

export function AccountNav({ locale }: { locale: Locale }) {
  const t = account[locale];
  const path = usePathname();
  const router = useRouter();
  const cart = useCart();
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();
  const home = `/${locale}/account`;
  const links = [
    { href: home, label: t.nav.profile },
    { href: `${home}/orders`, label: t.nav.orders },
    { href: `${home}/addresses`, label: t.nav.addresses },
    { href: `${home}/wishlist`, label: t.nav.wishlist },
  ];

  const leave = () => start(async () => {
    const r = await signOut(locale).catch(() => null);
    if (!r?.ok) return setFailed(true);
    await cart.refresh();
    router.replace(r.to ?? `/${locale}`);
  });

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b pb-3">
      <nav aria-label={t.nav.label} className="flex w-full flex-wrap justify-between gap-y-1 sm:w-auto sm:justify-start sm:gap-x-1">
        {links.map((l) => {
          const current = l.href === home ? path === home : path.startsWith(l.href);
          return (
            <Link key={l.href} href={l.href} aria-current={current ? "page" : undefined} className={cn("inline-flex min-h-11 items-center rounded-full px-2.5 text-[0.9rem] transition-colors duration-300 sm:px-4 sm:text-base", current ? "bg-primary text-primary-foreground" : "hover:bg-secondary")}>
              {l.label}
            </Link>
          );
        })}
      </nav>
      <Button variant="quiet" onClick={leave} disabled={pending} aria-busy={pending} className="ms-auto px-2.5 sm:px-4">
        <LogOut aria-hidden className="rtl:-scale-x-100" />
        {pending ? t.nav.signingOut : t.nav.signOut}
      </Button>
      {failed && <p role="alert" className="basis-full text-destructive">{t.errors.failed}</p>}
    </div>
  );
}
