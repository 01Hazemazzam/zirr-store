import Link from "next/link";
import { CircleCheck, Eye, TriangleAlert } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { analytics } from "@/lib/i18n/analytics";
import type { Insight } from "@/lib/analytics/insights";
import { Badge, Empty, Panel } from "@/components/admin/page";

const look = { act: { tone: "red", icon: TriangleAlert }, watch: { tone: "amber", icon: Eye }, good: { tone: "green", icon: CircleCheck } } as const;

export function Insights({ items, locale }: { items: Insight[]; locale: Locale }) {
  const t = analytics[locale];
  return (
    <Panel title={t.insightsTitle} note={t.insightsNote} flush>
      {items.length === 0 ? <Empty text={t.noInsights} /> : (
        <ul className="grid gap-px border-t bg-border md:grid-cols-2 xl:grid-cols-3">
          {items.map((x) => {
            const { tone, icon: Icon } = look[x.tone];
            return (
              <li key={x.id} className="flex flex-col items-start gap-2 bg-white p-4 md:p-5">
                <Badge tone={tone}><Icon aria-hidden className="me-1.5 size-3.5" />{t[x.tone]}</Badge>
                <h3 className="font-semibold leading-snug">{x.title}</h3>
                <p className="text-[0.95rem] leading-relaxed text-muted-foreground">{x.advice}</p>
                <dl className="mt-auto flex flex-wrap gap-x-6 gap-y-1 pt-1 text-sm">{x.metrics.map((m) => <div key={m.label} className="flex gap-1.5"><dt className="text-muted-foreground">{m.label}:</dt><dd className="font-medium tabular-nums"><bdi>{m.value}</bdi></dd></div>)}</dl>
                {x.link && <Link href={`/${locale}/admin${x.link.path}`} className="inline-flex min-h-9 items-center text-[0.95rem] font-medium text-sea underline-offset-4 hover:underline">{x.link.label}</Link>}
              </li>
            );
          })}
          {items.length % 3 === 2 && <li aria-hidden className="hidden bg-white xl:block" />}
          {items.length % 3 === 1 && <li aria-hidden className="hidden bg-white xl:col-span-2 xl:block" />}
          {items.length % 2 === 1 && <li aria-hidden className="hidden bg-white md:block xl:hidden" />}
        </ul>
      )}
    </Panel>
  );
}
