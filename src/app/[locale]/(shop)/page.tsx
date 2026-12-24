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
import { CategoryGrid } from "@/components/home/category-grid";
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
    { use: "gaming", budget: 60000, ar: "إيه أنسب لابتوب للألعاب لحد 60 ألف؟", en: "What is the best laptop for games under 60,000?" },
    { use: "design", budget: 40000, ar: "ينفع أشتغل تصميم بلابتوب تحت 40 ألف؟", en: "Can I do design work on a laptop under 40,000?" },
  ];
  const laptops = ask.flatMap(({ use, budget, ar, en }) => {
    const r = recommend(products, use, budget);
    if (!r) return [];
    const name = pick(r.best, "name", l);
    const alt = r.alt && pick(r.alt, "name", l);
    const tail = !r.alt ? "" : l === "ar" ? ` ولو عايز توفر، شوف ${alt} بسعر ${money(r.alt.price, l)}.` : ` To spend less, look at the ${alt} for ${money(r.alt.price, l)}.`;
    const main = r.overBudget ? `${reason(r, use, budget, l)} ${l === "ar" ? `وهو ${name}.` : `That is the ${name}.`}` : `${name}. ${reason(r, use, budget, l)}`;
    return [{ question: l === "ar" ? ar : en, answer: main + (r.alt && r.alt.price < r.best.price ? tail : ""), images: [r.best.image, r.alt?.image ?? r.best.image_2].filter((x): x is string => !!x) }];
  });
  const [sony, max] = ["sony-wh-1000xm3", "airpods-max"].map((s) => products.find((p) => p.slug === s));
  if (!sony || !max) return laptops;
  const audio: Answer = {
    question: l === "ar" ? "سوني WH-1000XM3 ولا إيربودز ماكس؟" : "Sony WH-1000XM3 or AirPods Max?",
    answer: l === "ar"
      ? `الاتنين فيهم عزل ضوضاء نشط. سوني بطاريتها ${sony.attributes.battery_h} ساعة وسعرها أقل بـ\u00a0${money(max.price - sony.price, l)}، وإيربودز ماكس بطاريتها ${max.attributes.battery_h} ساعة. لو بتسافر كتير، سوني أنسب.`
      : `Both have active noise cancelling. The Sony lasts ${sony.attributes.battery_h} hours and costs ${money(max.price - sony.price, l)} less, while the AirPods Max last ${max.attributes.battery_h} hours. If you travel a lot, choose the Sony.`,
    images: [sony.image, max.image].filter((x): x is string => !!x),
  };
  return [audio, ...laptops];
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

function CtaPicture() {
  const base = { alt: "", fill: true, sizes: "100vw" } as const;
  const tall = getImageProps({ ...base, src: "/img/home/real-cta-tall.webp" }).props;
  const wide = getImageProps({ ...base, src: "/img/home/real-cta-wide.webp" }).props;
  return (
    <picture>
      <source media="(max-width: 767px)" srcSet={tall.srcSet} sizes="100vw" />
      <img {...wide} alt="" loading="lazy" className="absolute inset-0 -z-10 size-full object-cover object-bottom" />
    </picture>
  );
}

export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = home[locale];
  const [{ items: popular }, { items: newest }, categories, settings] = await Promise.all([listProducts({ limit: 24 }), listProducts({ sort: "newest", limit: 12 }), listCategories(), getSettings()]);
  const by = (slug: string) => popular.find((p) => p.slug === slug);
  const laptops = ["macbook-air-13-m2", "macbook-pro-14-m3", "macbook-pro-16-m1-pro", "rog-strix-g15"].map(by).filter((p) => p !== undefined);
  // The offer tile shows something other than the laptop next to it.
  const deals = popular.filter((p) => p.compare_at_price && p.in_stock);
  const offer = deals.find((p) => p.slug === "galaxy-s24-ultra") ?? deals.find((p) => p.category !== "laptops") ?? deals[0];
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
        <div className="grid grid-flow-dense grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4 lg:grid-rows-2">
          <div className="overflow-hidden col-span-2 rounded-2xl bg-oak lg:row-span-2"><Picker products={laptops} locale={locale} /></div>
          {offer && (
            <Link href={`/${locale}/product/${offer.slug}`} className="group relative flex min-h-80 flex-col overflow-hidden rounded-2xl bg-white shadow-[inset_0_0_0_1px_var(--border)] col-span-2">
              <span className="relative min-h-60 flex-1 overflow-hidden bg-wall"><Image src={offer.slug === "galaxy-s24-ultra" ? "/img/home/real-offer.webp" : offer.image!} alt="" fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover object-[50%_60%] transition-transform duration-700 ease-out group-hover:scale-105" /></span>
              <span className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-5 py-4">
                <span><span className="block text-xl font-semibold">{pick(offer, "name", locale)}</span><span className="text-muted-foreground">{t.offer}</span></span>
                <Price price={offer.price} was={offer.compare_at_price} locale={locale} className="text-xl" />
              </span>
            </Link>
          )}
          {([["sony-wh-1000xm3", t.audioTitle, "real-headphones"], ["ipad-mini-6", t.tabletTitle, "real-tablet"]] as const).map(([slug, title, image]) => {
            const p = by(slug);
            return p ? (
              <Link key={slug} href={`/${locale}/product/${slug}`} className="group relative flex flex-col overflow-hidden rounded-2xl bg-white shadow-[inset_0_0_0_1px_var(--border)]">
                <span className="relative aspect-[5/6] w-full overflow-hidden bg-wall lg:aspect-auto lg:min-h-64 lg:flex-1"><Image src={`/img/home/${image}.webp`} alt="" fill sizes="(max-width: 768px) 50vw, 25vw" className="object-cover object-[50%_65%] transition-transform duration-700 ease-out group-hover:scale-105" /></span>
                <span className="flex flex-1 flex-col px-4 py-4 sm:px-5 lg:flex-none"><span className="block text-lg font-semibold leading-snug">{pick(p, "name", locale)}</span><span className="mb-1.5 leading-snug text-muted-foreground">{title}</span><Price price={p.price} was={p.compare_at_price} locale={locale} className="mt-auto" /></span>
              </Link>
            ) : null;
          })}
        </div>
      </section>

      <section className="wrap py-20 md:py-36"><ScrubText text={t.statement} className="mx-auto max-w-5xl text-3xl font-medium leading-snug md:text-5xl md:leading-[1.35]" /></section>

      <section className="py-20 md:py-32">
        <div className="wrap flex flex-wrap items-end justify-between gap-5">
          <h2 className="text-4xl font-semibold leading-tight md:text-6xl">{t.laptopsTitle}</h2>
          <Link href={`/${locale}/shop/laptops`} className={buttonVariants({ variant: "secondary" })}>{t.allLaptops}</Link>
        </div>
        <CardStack className="no-bar mt-10 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 max-md:scroll-px-4 md:wrap md:mt-14 md:flex-col md:gap-[18vh] md:overflow-visible">
          {laptops.map((p, i) => (
            <div key={p.id} data-stack className="w-[84vw] max-w-sm shrink-0 snap-start md:sticky md:w-auto md:max-w-none" style={{ top: `calc(6.5rem + ${i * 0.9}rem)` }}>
              <article className="group relative grid h-full origin-top grid-rows-[auto_1fr] overflow-hidden rounded-2xl bg-muted md:h-[min(35rem,78vh)] md:grid-cols-[1.35fr_1fr] md:grid-rows-1">
                <div className="relative aspect-[4/3] overflow-hidden bg-wall md:aspect-auto"><Image src={`/img/home/real-${p.slug}.webp`} alt="" fill sizes="(max-width: 768px) 84vw, 57vw" className="object-cover object-[50%_55%] transition-transform duration-700 ease-out group-hover:scale-105" /></div>
                <div className="flex flex-col justify-between gap-6 p-6 md:gap-8 md:p-10">
                  <div>
                    <h3 className="text-2xl font-semibold md:text-4xl lg:text-5xl"><Link href={`/${locale}/product/${p.slug}`} className="after:absolute after:inset-0">{pick(p, "name", locale)}</Link></h3>
                    <p className="mt-3 text-lg font-medium leading-snug md:mt-4 md:text-xl">{pick(p, "tagline", locale)}</p>
                    <p className="mt-2 leading-relaxed text-muted-foreground md:text-lg md:leading-relaxed">{t.why[p.slug]}</p>
                  </div>
                  <div>
                    <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-foreground/12 pt-5">
                      {([[t.weight, "kg", t.kg], p.attributes.battery_h ? [t.battery, "battery_h", t.hours] : [t.graphics, "gpu", t.gb], [t.memory, "ram", t.gb], [t.screen, "inch", t.inch]] as const).map(([label, key, unit]) => (
                        <div key={key}><dt className="text-sm text-muted-foreground">{label}</dt><dd className="mt-0.5 whitespace-nowrap leading-tight tabular-nums"><bdi><span className="text-2xl font-semibold lg:text-3xl">{String(p.attributes[key])}</span> <span className="text-sm md:text-base">{unit}</span></bdi></dd></div>
                      ))}
                    </dl>
                    <div className="mt-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
                      <Price price={p.price} was={p.compare_at_price} locale={locale} className="text-xl md:text-2xl" />
                      <span aria-hidden className={cn(buttonVariants(), "group-hover:bg-sea")}>{t.view.replace("{n}", pick(p, "name", locale))}</span>
                    </div>
                  </div>
                </div>
              </article>
            </div>
          ))}
        </CardStack>
      </section>

      <section className="py-24 md:py-40"><Rail newest={newest.filter((p) => p.image).slice(0, 8)} popular={popular.filter((p) => p.image).slice(0, 8)} locale={locale} /></section>

      <section className="wrap py-20 md:py-32">
        <h2 className="mb-12 text-4xl font-semibold leading-tight md:text-6xl">{t.categoriesTitle}</h2>
        <CategoryGrid locale={locale} items={categories} />
      </section>

      <section className="wrap py-24 md:py-40"><Answers locale={locale} items={buildAnswers(popular, locale)} /></section>

      <section className="px-3 pb-3 md:px-5 md:pb-5">
        <GrowIn className="relative isolate overflow-hidden rounded-2xl bg-wall">
          <CtaPicture />
          <div className="mx-auto flex aspect-[10/25] max-w-5xl flex-col items-center px-5 pt-10 text-center md:aspect-[16/11] md:pt-[clamp(2.5rem,4.2vw,5rem)]">
            <h2 className="text-[clamp(2.5rem,5vw,5rem)] font-semibold leading-[1.1] rtl:leading-[1.25]">{t.ctaTitle}</h2>
            <p className="mt-3 max-w-2xl text-balance text-lg leading-relaxed">{t.ctaText}</p>
            <AskButton size="lg" className="mt-5">{t.help}</AskButton>
          </div>
        </GrowIn>
        <ul className="wrap flex flex-wrap justify-center gap-x-10 gap-y-3 py-9">{facts.map(([k, v]) => <li key={k}><Link href={`/${locale}/policies`} className="underline decoration-foreground/25 underline-offset-8 transition-colors hover:decoration-foreground">{v}</Link></li>)}</ul>
      </section>
    </>
  );
}
