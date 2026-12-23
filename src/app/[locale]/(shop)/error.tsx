"use client";

import Link from "next/link";
import { useEffect } from "react";
import { shop } from "@/lib/i18n/shop";
import { useCart } from "@/components/shop/cart-provider";
import { Button, buttonVariants } from "@/components/ui/button";

export default function ShopError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const { locale } = useCart();
  const t = shop[locale].problem;
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="wrap pb-24 pt-28 md:pb-32 md:pt-36">
      <div role="alert" className="rounded-2xl bg-oak px-6 py-20 text-center md:py-32">
        <h1 className="text-4xl font-semibold leading-tight md:text-6xl">{t.errorTitle}</h1>
        <p className="mx-auto mt-4 max-w-md text-lg leading-relaxed text-muted-foreground">{t.errorText}</p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button size="lg" onClick={() => retry()}>{t.retry}</Button>
          <Link href={`/${locale}`} className={buttonVariants({ variant: "secondary", size: "lg" })}>{t.home}</Link>
        </div>
      </div>
    </div>
  );
}
