import Image from "next/image";
import Link from "next/link";
import { pick, type Locale } from "@/lib/i18n";

type Item = { slug: string; name_ar: string; name_en: string };

/** Each picture is shot with empty wall at the top, so the name never crosses the product. */
export function CategoryGrid({ items, locale }: { items: Item[]; locale: Locale }) {
  return (
    <ul className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-3">
      {items.map((c) => (
        <li key={c.slug} className="group relative aspect-[12/13] overflow-hidden rounded-2xl bg-wall">
          <Image src={`/img/home/cat-${c.slug}.webp`} alt="" fill sizes="(max-width: 1024px) 50vw, 33vw" className="object-cover transition-transform duration-700 ease-out group-hover:scale-105" />
          <h3 className="absolute inset-x-4 top-4 text-lg font-semibold leading-tight sm:inset-x-7 sm:top-6 sm:text-2xl md:text-3xl"><Link href={`/${locale}/shop/${c.slug}`} className="after:absolute after:inset-0 after:-m-7">{pick(c, "name", locale)}</Link></h3>
        </li>
      ))}
    </ul>
  );
}
