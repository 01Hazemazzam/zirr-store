import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { cn } from "@/lib/cn";

export function PageHeader({ title, note, back, locale, children }: { title: React.ReactNode; note?: React.ReactNode; back?: { href: string; label: string }; locale: Locale; children?: React.ReactNode }) {
  return (
    <div className="mb-4 md:mb-6">
      {back && (
        <Link href={back.href} className="-ms-1 mb-1 inline-flex min-h-11 items-center gap-1 text-[0.95rem] text-muted-foreground hover:text-foreground">
          <ChevronRight aria-hidden className={cn("size-4", locale === "en" && "-scale-x-100")} />{back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold md:text-[1.75rem]">{title}</h1>
          {note && <p className="mt-0.5 text-muted-foreground">{note}</p>}
        </div>
        {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
      </div>
    </div>
  );
}

export function Panel({ title, note, actions, className, flush, children }: { title?: string; note?: React.ReactNode; actions?: React.ReactNode; className?: string; flush?: boolean; children: React.ReactNode }) {
  return (
    <section className={cn("min-w-0 overflow-hidden rounded-xl border bg-white", className)}>
      {title && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-4 md:px-5">
          <div>
            <h2 className="text-lg font-semibold">{title}</h2>
            {note && <p className="text-sm text-muted-foreground">{note}</p>}
          </div>
          {actions}
        </div>
      )}
      <div className={cn(!flush && "p-4 md:p-5", flush && title && "pt-3")}>{children}</div>
    </section>
  );
}

export function Empty({ text, children }: { text: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-12 text-center">
      <p className="max-w-md text-muted-foreground">{text}</p>
      {children}
    </div>
  );
}

const tones = {
  grey: "bg-secondary text-foreground",
  sea: "bg-sea-soft text-sea",
  green: "bg-[#e4f1e9] text-leaf",
  amber: "bg-[#fbefd9] text-[#7a4b00]",
  red: "bg-[#fbe9e6] text-[#9c2f1d]",
} as const;
export type Tone = keyof typeof tones;

export function Badge({ tone = "grey", children }: { tone?: Tone; children: React.ReactNode }) {
  return <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-[0.8rem] font-medium whitespace-nowrap", tones[tone])}>{children}</span>;
}
