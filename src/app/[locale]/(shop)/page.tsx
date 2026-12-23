import type { Metadata } from "next";
import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale, pick, type Locale } from "@/lib/i18n";
import { home } from "@/lib/i18n/home";
import { money } from "@/lib/format";
import { getSettings, listCategories, listProducts } from "@/lib/catalog/queries";
import { reason, recommend, type Use } from "@/lib/catalog/recommend";
import type { ProductCardData } from "@/lib/catalog/types";
import { cn } from "@/lib/cn";
import { buttonVariants } from "@/components/ui/button";
import { Price } from "@/components/shop/price";
import { Answers, type Answer } from "@/components/home/answers";
import { AskButton } from "@/components/home/ask-button";
import { CategoryAccordion } from "@/components/home/category-accordion";
import { CardStack, GrowIn, HeroMotion, ScrubText } from "@/components/home/motion";
import { Picker } from "@/components/home/picker";
import { Rail } from "@/components/home/rail";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = home[locale];
  return { title: { absolute: t.title }, description: t.description, alternates: { canonical: `/${locale}`, languages: { ar: "/ar", en: "/en" } }, openGraph: { title: t.title, description: t.description, images: [`/img/room/hero-${locale}.webp`] } };
}

function buildAnswers(products: ProductCardData[], l: Locale): Answer[] {
  const ask: { use: Use; budget: number; ar: string; en: string }[] = [
    { use: "travel", budget: 45000, ar: "عايز لابتوب للسفر في حدود 45 ألف، أجيب إيه؟", en: "Which laptop should I take travelling, up to 45,000?" },
    { use: "gaming", budget: 60000, ar: "إيه أنسب لابتوب للألعاب لحد 60 ألف؟", en: "What is the best laptop for games under 60,000?" },
    { use: "design", budget: 40000, ar: "ينفع أشتغل تصميم بلابتوب تحت 40 ألف؟", en: "Can I do design work on a laptop under 40,000?" },
  ];
  return ask.flatMap(({ use, budget, ar, en }) => {
    const r = recommend(products, use, budget);
    if (!r) return [];
    const name = pick(r.best, "name", l);
    const alt = r.alt && pick(r.alt, "name", l);
    const tail = !r.alt ? "" : l === "ar" ? ` ولو عايز توفر، شوف ${alt} بسعر ${money(r.alt.price, l)}.` : ` To spend less, look at the ${alt} for ${money(r.alt.price, l)}.`;
    const main = r.overBudget ? `${reason(r, use, budget, l)} ${l === "ar" ? `وهو ${name}.` : `That is the ${name}.`}` : `${name}. ${reason(r, use, budget, l)}`;
    return [{ question: l === "ar" ? ar : en, answer: main + (r.alt && r.alt.price < r.best.price ? tail : ""), images: [r.best.image, r.alt?.image ?? r.best.image_2].filter((x): x is string => !!x) }];
  });
}

function HeroPicture({ locale }: { locale: Locale }) {
  const base = { alt: "", fill: true, quality: 82, sizes: "100vw" } as const;
  const wide = getImageProps({ ...base, src: `/img/room/hero-${locale}.webp` }).props;
  const tall = getImageProps({ ...base, src: `/img/room/port-${locale}.webp` }).props;
  return (
    <picture>
      <source media="(orientation: portrait), (max-width: 700px)" srcSet={tall.srcSet} sizes="100vw" />
      <img {...wide} alt="" loading="eager" fetchPriority="high" data-hero-image className="size-full object-cover object-bottom" />
    </picture>
  );
}

export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = home[locale];
  const [{ items: popular }, { items: newest }, categories, settings] = await Promise.all([listProducts({ limit: 24 }), listProducts({ sort: "newest", limit: 8 }), listCategories(), getSettings()]);
  const by = (slug: string) => popular.find((p) => p.slug === slug);
  const laptops = ["nawa-air-14", "rimal-15", "nawa-pro-14", "sahm-16"].map(by).filter((p) => p !== undefined);
  const offer = popular.find((p) => p.compare_at_price && p.in_stock && p.is_featured) ?? popular.find((p) => p.compare_at_price && p.in_stock);
  const cover: Record<string, string> = { laptops: "nawa-pro-14", phones: "nabda-2", tablets: "loh-11", audio: "hams-one", monitors: "ofoq-27", accessories: "naqra-keyboard" };
  const facts: [string, string][] = [["cod", t.cod], ["returns", t.returns.replace("{n}", String(settings.policies.returns_days))], ["free", t.freeFrom.replace("{n}", money(settings.delivery.free_from, locale))]];

  return (
    <>
      <HeroMotion className="relative isolate h-[calc(100svh-2.25rem)] max-h-[64rem] min-h-[40rem] overflow-hidden bg-wall">
        <div data-hero-drift className="absolute inset-0 -z-10"><HeroPicture locale={locale} /></div>
        <div data-hero-copy className="wrap flex h-full flex-col pb-6 pt-28 sm:block sm:pt-[clamp(7.5rem,16vh,12rem)]">
          <h1 className="max-w-5xl text-[clamp(2.75rem,6vw,6rem)] font-semibold leading-[1.1] rtl:leading-[1.3]">
            <span className="block max-w-[11ch] rtl:max-w-[9ch]">
              {t.h1.split(" ").map((w, i) => <span key={i}><span data-hero-word className="inline-block">{w}</span> </span>)}
            </span>
          </h1>
          <p data-hero-rest className="mt-4 max-w-[34ch] text-[1.05rem] leading-relaxed sm:mt-5 sm:text-lg md:text-xl md:leading-relaxed">{t.lead}</p>
          <div data-hero-rest className="mt-auto grid grid-cols-2 gap-2 sm:mt-8 sm:flex sm:flex-wrap sm:gap-3">
            <AskButton size="lg" className="max-sm:px-3">{t.help}</AskButton>
            <Link href={`/${locale}/shop/laptops`} className={cn(buttonVariants({ variant: "secondary", size: "lg" }), "max-sm:px-3")}>{t.laptops}</Link>
          </div>
        </div>
      </HeroMotion>

      <section className="wrap py-24 md:py-40">
        <div className="grid grid-flow-dense auto-rows-[minmax(19rem,auto)] gap-4 md:grid-cols-2 lg:grid-cols-4 lg:grid-rows-2">
          <div className="overflow-hidden rounded-2xl bg-oak md:col-span-2 lg:row-span-2"><Picker products={laptops.concat(popular.filter((p) => p.slug === "nawa-mini-13"))} locale={locale} /></div>
          {offer && (
            <Link href={`/${locale}/product/${offer.slug}`} className="group relative min-h-80 overflow-hidden rounded-2xl bg-wall md:col-span-2">
              <Image src={offer.slug === "nawa-air-14" ? "/img/room/key.webp" : offer.image!} alt="" fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover object-[50%_55%] transition-transform duration-700 ease-out group-hover:scale-105" />
              <span className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 rounded-xl bg-white/92 px-5 py-4 backdrop-blur-md">
                <span><span className="block text-xl font-semibold">{pick(offer, "name", locale)}</span><span className="text-muted-foreground">{t.offer}</span></span>
                <Price price={offer.price} was={offer.compare_at_price} locale={locale} className="text-xl" />
              </span>
            </Link>
          )}
          {([["hams-h1", t.audioTitle], ["loh-11", t.tabletTitle]] as const).map(([slug, title]) => {
            const p = by(slug);
            return p ? (
              <Link key={slug} href={`/${locale}/product/${slug}`} className="group relative min-h-80 overflow-hidden rounded-2xl bg-wall">
                <Image src={p.image!} alt="" fill sizes="(max-width: 768px) 100vw, 25vw" className="object-cover object-[50%_70%] transition-transform duration-700 ease-out group-hover:scale-105" />
                <span className="absolute inset-x-3 bottom-3 rounded-xl bg-white/92 px-5 py-4 backdrop-blur-md"><span className="block text-lg font-semibold leading-snug">{title}</span><span className="text-muted-foreground">{pick(p, "name", locale)}</span></span>
              </Link>
            ) : null;
          })}
        </div>
      </section>

      <section className="wrap py-20 md:py-36"><ScrubText text={t.statement} className="mx-auto max-w-5xl text-3xl font-medium leading-snug md:text-5xl md:leading-[1.35]" /></section>

      <section className="py-20 md:py-32">
        <h2 className="wrap max-w-6xl text-4xl font-semibold leading-tight md:text-6xl">{t.laptopsTitle}</h2>
        <CardStack className="wrap mt-14 flex flex-col gap-6 md:gap-[18vh]">
          {laptops.map((p, i) => (
            <div key={p.id} data-stack className="md:sticky" style={{ top: `calc(6.5rem + ${i * 0.9}rem)` }}>
              <article className="group relative grid origin-top overflow-hidden rounded-2xl bg-muted md:h-[min(34rem,72vh)] md:grid-cols-[1.25fr_1fr]">
                <div className="relative aspect-[4/3] overflow-hidden bg-wall md:aspect-auto"><Image src={p.image!} alt="" fill sizes="(max-width: 768px) 100vw, 55vw" className="object-cover object-[50%_62%] transition-transform duration-700 ease-out group-hover:scale-105" /></div>
                <div className="flex flex-col justify-between gap-8 p-7 md:p-11">
                  <div>
                    <h3 className="text-3xl font-semibold md:text-5xl"><Link href={`/${locale}/product/${p.slug}`} className="after:absolute after:inset-0">{pick(p, "name", locale)}</Link></h3>
                    <p className="mt-4 max-w-md text-lg leading-relaxed text-muted-foreground md:text-xl md:leading-relaxed">{pick(p, "tagline", locale)}</p>
                  </div>
                  <div>
                    <dl className="grid grid-cols-3 gap-4 lg:flex lg:gap-10">
                      {([[t.weight, "kg", t.kg], [t.battery, "battery_h", t.hours], [t.memory, "ram", t.gb]] as const).map(([label, key, unit]) => (
                        <div key={key}><dt className="text-muted-foreground">{label}</dt><dd className="text-lg font-semibold leading-snug md:text-xl tabular-nums"><bdi>{String(p.attributes[key])} {unit}</bdi></dd></div>
                      ))}
                    </dl>
                    <Price price={p.price} was={p.compare_at_price} locale={locale} className="mt-7 text-2xl" />
                  </div>
                </div>
              </article>
            </div>
          ))}
        </CardStack>
      </section>

      <section className="py-24 md:py-40"><Rail newest={newest} popular={popular.slice(0, 8)} locale={locale} /></section>

      <section className="wrap py-20 md:py-32">
        <h2 className="mb-12 text-4xl font-semibold leading-tight md:text-6xl">{t.categoriesTitle}</h2>
        <CategoryAccordion locale={locale} items={categories.map((c) => ({ ...c, image: `/img/p/${cover[c.slug] ?? "nawa-air-14"}-1.webp` }))} />
      </section>

      <section className="wrap py-24 md:py-40"><Answers locale={locale} items={buildAnswers(popular, locale)} /></section>

      <section className="px-3 pb-3 md:px-5 md:pb-5">
        <GrowIn className="relative isolate overflow-hidden rounded-2xl bg-primary text-white">
          <Image src="/img/room/side.webp" alt="" fill sizes="100vw" className="-z-10 object-cover object-[60%_60%] opacity-45" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-primary via-primary/70 to-primary/35" />
          <div className="mx-auto flex max-w-6xl flex-col items-center px-6 py-28 text-center md:py-44">
            <h2 className="text-[clamp(2.75rem,7vw,6.5rem)] font-semibold leading-[1.1] rtl:leading-[1.3]">{t.ctaTitle}</h2>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/90 md:text-xl md:leading-relaxed">{t.ctaText}</p>
            <AskButton size="lg" className={cn("mt-10 bg-white text-foreground hover:bg-sea-soft")}>{t.help}</AskButton>
            <ul className="mt-16 flex flex-wrap justify-center gap-x-10 gap-y-3 text-white/90">{facts.map(([k, v]) => <li key={k}><Link href={`/${locale}/policies`} className="underline decoration-white/40 underline-offset-8 transition-colors hover:decoration-white">{v}</Link></li>)}</ul>
          </div>
        </GrowIn>
      </section>
    </>
  );
}
