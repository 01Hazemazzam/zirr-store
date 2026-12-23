"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { pick, type Locale } from "@/lib/i18n";
import { cn } from "@/lib/cn";

type Item = { slug: string; name_ar: string; name_en: string; image: string };

export function CategoryAccordion({ items, locale }: { items: Item[]; locale: Locale }) {
  const [active, setActive] = useState(0);
  return (
    <ul className="flex flex-col gap-3 md:h-[34rem] md:flex-row">
      {items.map((c, i) => (
        <li key={c.slug} className={cn("group relative h-28 overflow-hidden rounded-xl bg-wall transition-[flex-grow] duration-700 ease-out-soft md:h-auto md:min-w-0 md:basis-0", active === i ? "md:grow-[5]" : "md:grow")} onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)}>
          <Link href={`/${locale}/shop/${c.slug}`} className="absolute inset-0 rounded-xl focus-visible:-outline-offset-4">
            <span className="absolute inset-0 md:inset-y-0 md:start-1/2 md:end-auto md:w-[38rem] md:-translate-x-1/2 rtl:md:translate-x-1/2">
              <Image src={c.image} alt="" fill sizes="(max-width: 768px) 100vw, 608px" className="object-cover object-[50%_58%] transition-transform duration-700 ease-out group-hover:scale-105" />
            </span>
            <span className="absolute inset-0 bg-gradient-to-t from-foreground/75 via-foreground/10 to-transparent rtl:max-md:bg-gradient-to-l ltr:max-md:bg-gradient-to-r" />
            <span className={cn("absolute bottom-5 start-5 end-3 text-2xl font-semibold leading-tight text-white", active === i ? "md:whitespace-nowrap md:text-4xl" : "md:start-4 md:end-2 md:text-base")}>{pick(c, "name", locale)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
