"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { common } from "@/lib/i18n/common";
import { fill, shop } from "@/lib/i18n/shop";
import { cn } from "@/lib/cn";

type Picture = { path: string; alt: string };

/** Swipe on touch, arrows and thumbnails with a mouse, arrow keys with a keyboard. */
export function ProductGallery({ locale, images }: { locale: Locale; images: Picture[] }) {
  const t = shop[locale].product;
  const track = useRef<HTMLUListElement>(null);
  const [current, setCurrent] = useState(0);
  const many = images.length > 1;
  const [Back, Forward] = locale === "ar" ? [ArrowRight, ArrowLeft] : [ArrowLeft, ArrowRight];

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const seen = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setCurrent(Number((e.target as HTMLElement).dataset.index));
      },
      { root: el, threshold: 0.6 },
    );
    for (const child of el.children) seen.observe(child);
    return () => seen.disconnect();
  }, [images]);

  const show = (i: number) => {
    const el = track.current;
    const slide = el?.children[Math.min(Math.max(i, 0), images.length - 1)];
    if (!el || !slide) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Screen positions work the same in both writing directions.
    el.scrollBy({ left: slide.getBoundingClientRect().left - el.getBoundingClientRect().left, behavior: calm ? "auto" : "smooth" });
  };

  const onKey = (e: React.KeyboardEvent) => {
    const forward = locale === "ar" ? "ArrowLeft" : "ArrowRight";
    const back = locale === "ar" ? "ArrowRight" : "ArrowLeft";
    if (e.key !== forward && e.key !== back) return;
    e.preventDefault();
    show(current + (e.key === forward ? 1 : -1));
  };

  const arrow = "absolute top-1/2 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow-sm backdrop-blur-md transition-opacity duration-300 hover:bg-white disabled:opacity-0 md:inline-flex";

  if (!images.length) return <div className="aspect-square rounded-2xl bg-wall" />;
  return (
    <div className="min-w-0 lg:sticky lg:top-28 lg:self-start">
      <div className="relative">
        <ul ref={track} aria-label={t.pictures} tabIndex={many ? 0 : undefined} onKeyDown={many ? onKey : undefined} className="no-bar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-2xl bg-wall">
          {images.map((img, i) => (
            <li key={img.path} data-index={i} className="relative aspect-square w-full shrink-0 snap-start">
              <Image src={img.path} alt={img.alt} fill preload={i === 0} sizes="(max-width: 1024px) 100vw, 55vw" className="object-cover" />
            </li>
          ))}
        </ul>
        {many && (
          <>
            <button type="button" className={cn(arrow, "start-3")} disabled={current === 0} onClick={() => show(current - 1)} aria-label={common[locale].previous}><Back aria-hidden className="size-5" /></button>
            <button type="button" className={cn(arrow, "end-3")} disabled={current === images.length - 1} onClick={() => show(current + 1)} aria-label={common[locale].next}><Forward aria-hidden className="size-5" /></button>
          </>
        )}
      </div>
      {many && (
        <ul className="no-bar mt-3 flex gap-2 overflow-x-auto p-1 md:gap-3">
          {images.map((img, i) => (
            <li key={img.path} className="shrink-0">
              <button type="button" onClick={() => show(i)} aria-label={fill(t.picture, { n: i + 1, total: images.length })} aria-current={i === current}
                className={cn("relative block size-16 overflow-hidden rounded-lg bg-wall transition-shadow duration-300 md:size-24", i === current ? "shadow-[0_0_0_2px_var(--foreground)]" : "hover:shadow-[0_0_0_2px_var(--input)]")}>
                <Image src={img.path} alt="" fill sizes="96px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
