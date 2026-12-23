"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const calm = "(prefers-reduced-motion: no-preference)";

/** The room drifts slower than the page and the headline lifts away. */
export function HeroMotion({ children, className }: { children: React.ReactNode; className?: string }) {
  const root = useRef<HTMLElement>(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(calm, () => {
      gsap.timeline({ defaults: { ease: "power3.out" } })
        .from("[data-hero-image]", { scale: 1.08, duration: 1.8 }, 0)
        .from("[data-hero-word]", { yPercent: 60, autoAlpha: 0, duration: 0.9, stagger: 0.08 }, 0.15)
        .from("[data-hero-rest]", { y: 18, autoAlpha: 0, duration: 0.8, stagger: 0.1 }, 0.55);
      const st = { trigger: root.current, start: "top top", end: "bottom top", scrub: true };
      gsap.to("[data-hero-drift]", { yPercent: 12, ease: "none", scrollTrigger: st });
      gsap.to("[data-hero-copy]", { yPercent: -14, ease: "none", scrollTrigger: st });
    });
  }, { scope: root });
  return <section ref={root} className={className}>{children}</section>;
}

/** Words go from faint to solid while you scroll. Split by word, so Arabic letters stay joined. */
export function ScrubText({ text, className }: { text: string; className?: string }) {
  const root = useRef<HTMLParagraphElement>(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(calm, () => {
      gsap.fromTo("[data-w]", { opacity: 0.14 }, { opacity: 1, ease: "none", stagger: 0.1, scrollTrigger: { trigger: root.current, start: "top 82%", end: "bottom 45%", scrub: 0.4 } });
    });
  }, { scope: root });
  return (
    <p ref={root} className={className}>
      {text.split(" ").map((w, i) => <span key={i} data-w>{w} </span>)}
    </p>
  );
}

/** Cards pin with CSS sticky. As the next card arrives, the one behind shrinks and dims. */
export function CardStack({ children, className }: { children: React.ReactNode; className?: string }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(`${calm} and (min-width: 768px)`, () => {
      const cards = gsap.utils.toArray<HTMLElement>("[data-stack]");
      cards.slice(0, -1).forEach((card, i) => {
        gsap.fromTo(card.firstElementChild, { filter: "brightness(1)" }, { scale: 0.93, filter: "brightness(0.82)", ease: "none", scrollTrigger: { trigger: cards[i + 1], start: "top bottom", end: "top 12%", scrub: true } });
      });
    });
  }, { scope: root });
  return <div ref={root} className={className}>{children}</div>;
}

/** Grows a picture from 0.86 to full size as it enters. */
export function GrowIn({ children, className }: { children: React.ReactNode; className?: string }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(calm, () => {
      gsap.fromTo(root.current, { scale: 0.86, borderRadius: 64 }, { scale: 1, borderRadius: 32, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "top 25%", scrub: true } });
    });
  }, { scope: root });
  return <div ref={root} className={className}>{children}</div>;
}
