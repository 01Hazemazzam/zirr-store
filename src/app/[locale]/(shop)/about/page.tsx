import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { shop } from "@/lib/i18n/shop";
import { photoCredits } from "@/lib/photo-credits";
import { buttonVariants } from "@/components/ui/button";

type Props = { params: Promise<{ locale: string }> };

const technologies = ["Next.js 16", "React 19", "TypeScript", "Tailwind CSS 4", "Supabase (Postgres, Auth, Storage)", "Vercel AI SDK", "Google Gemini", "GSAP", "Motion", "Playwright", "Blender"];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = shop[locale].about;
  return { title: t.title, description: t.description, alternates: { canonical: `/${locale}/about`, languages: { ar: "/ar/about", en: "/en/about" } } };
}

export default async function AboutPage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = shop[locale].about;
  return (
    <div className="wrap pb-24 pt-28 md:pb-32 md:pt-36">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-4xl font-semibold leading-tight md:text-6xl">{t.title}</h1>
        <p className="mt-6 text-xl leading-relaxed md:text-2xl md:leading-relaxed">{t.lead}</p>
      </div>
      <div className="relative mx-auto mt-10 aspect-[4/3] max-w-5xl overflow-hidden rounded-2xl bg-wall md:aspect-[21/9]">
        <Image src="/img/room/side.webp" alt="" fill preload sizes="(max-width: 1024px) 100vw, 1024px" className="object-cover object-[60%_60%]" />
      </div>
      <div className="mx-auto mt-14 flex max-w-3xl flex-col gap-10 text-lg leading-relaxed">
        {([[t.real, t.realText], [t.fictional, t.fictionalText], [t.pictures, t.picturesText]] as const).map(([title, text]) => (
          <section key={title}>
            <h2 className="text-2xl font-semibold md:text-3xl">{title}</h2>
            <p className="mt-3">{text}</p>
          </section>
        ))}
        <section id="photos" className="scroll-mt-28">
          <h2 className="text-2xl font-semibold md:text-3xl">{t.credits}</h2>
          <p className="mt-3">{t.creditsText}</p>
          <ul className="mt-5 divide-y divide-foreground/10 border-y border-foreground/10 text-base">
            {photoCredits.map((c) => (
              <li key={c.page} className="flex flex-col gap-x-6 gap-y-0.5 py-3 sm:flex-row sm:items-baseline sm:justify-between">
                <a href={c.page} target="_blank" rel="noreferrer" title={c.title} className="font-medium underline decoration-foreground/25 underline-offset-4 transition-colors hover:decoration-foreground">{c.product[locale]}</a>
                <span className="text-muted-foreground">{t.by} <bdi>{c.author}</bdi>, <a href={c.licenseUrl} target="_blank" rel="license noreferrer" className="whitespace-nowrap underline decoration-foreground/25 underline-offset-4 transition-colors hover:decoration-foreground"><bdi>{c.license}</bdi></a></span>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="text-2xl font-semibold md:text-3xl">{t.tech}</h2>
          <ul className="mt-4 flex flex-wrap gap-2 text-base">
            {technologies.map((name) => <li key={name} className="rounded-full bg-secondary px-4 py-2"><bdi dir="ltr">{name}</bdi></li>)}
          </ul>
        </section>
        <section>
          <h2 className="text-2xl font-semibold md:text-3xl">{t.try}</h2>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <Link href={`/${locale}/shop`} className={buttonVariants({ size: "lg" })}>{t.shop}</Link>
            <Link href={`/${locale}/admin/demo`} className={buttonVariants({ variant: "secondary", size: "lg" })}>{t.admin}</Link>
          </div>
        </section>
      </div>
    </div>
  );
}
