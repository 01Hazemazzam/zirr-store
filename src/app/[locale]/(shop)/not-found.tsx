"use client";

import Link from "next/link";
import { shop } from "@/lib/i18n/shop";
import { useCart } from "@/components/shop/cart-provider";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  const { locale } = useCart();
  const t = shop[locale].problem;
  return (
    <div className="wrap pb-24 pt-28 md:pb-32 md:pt-36">
      <div className="rounded-2xl bg-oak px-6 py-20 text-center md:py-32">
        <h1 className="text-4xl font-semibold leading-tight md:text-6xl">{t.notFoundTitle}</h1>
        <p className="mx-auto mt-4 max-w-md text-lg leading-relaxed text-muted-foreground">{t.notFoundText}</p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href={`/${locale}/shop`} className={buttonVariants({ size: "lg" })}>{t.shop}</Link>
          <Link href={`/${locale}`} className={buttonVariants({ variant: "secondary", size: "lg" })}>{t.home}</Link>
        </div>
      </div>
    </div>
  );
}
