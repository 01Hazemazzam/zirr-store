import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import { analytics } from "@/lib/i18n/analytics";
import { money, num } from "@/lib/format";
import type { BreakdownRow } from "@/lib/analytics/types";
import { Empty, Panel } from "@/components/admin/page";
import { Body, Head, Table, Td, Th, Tr } from "@/components/ui/table";
import { Delta } from "./metric";

/** A ranked table whose value column carries a bar, so the ranking reads at a glance and every figure is text. */
export function Breakdown({ title, note, head, rows, locale, compare, label, href, units = true, max = 8, className }: { title: string; note?: string; head: string; rows: BreakdownRow[]; locale: Locale; compare: boolean; label?: (r: BreakdownRow) => string; href?: (r: BreakdownRow) => string; units?: boolean; max?: number; className?: string }) {
  const t = analytics[locale];
  const shown = rows.filter((r) => Number(r.value) > 0).slice(0, max);
  const top = Math.max(...shown.map((r) => Number(r.value)), 1);
  const name = (r: BreakdownRow) => label?.(r) ?? (locale === "ar" ? r.label_ar : r.label_en);
  return (
    <Panel title={title} note={note} flush className={className}>
      {shown.length === 0 ? <Empty text={t.none} /> : (
        <Table>
          <Head><Th>{head}</Th><Th className="w-[45%]">{t.value}</Th>{units && <Th className="text-end">{t.units}</Th>}{compare && <Th className="text-end">{t.versus}</Th>}</Head>
          <Body>
            {shown.map((r) => (
              <Tr key={r.key}>
                <Td wide className="font-medium">{href ? <Link href={href(r)} className="underline-offset-4 hover:underline">{name(r)}</Link> : name(r)}</Td>
                <Td wide>
                  <span className="flex items-center gap-3">
                    <span aria-hidden className="h-2.5 min-w-10 flex-1"><span className="block h-full rounded-e-[4px] bg-sea" style={{ width: `${Math.max(1.5, (Number(r.value) / top) * 100)}%` }} /></span>
                    <bdi className="w-28 shrink-0 text-end tabular-nums">{money(Math.round(Number(r.value)), locale)}</bdi>
                  </span>
                </Td>
                {units && <Td label={t.units} className="tabular-nums md:text-end">{num(r.units)}</Td>}
                {compare && <Td label={t.versus} end className="md:text-end"><Delta now={Number(r.value)} before={Number(r.previous_value)} locale={locale} /></Td>}
              </Tr>
            ))}
          </Body>
        </Table>
      )}
    </Panel>
  );
}
