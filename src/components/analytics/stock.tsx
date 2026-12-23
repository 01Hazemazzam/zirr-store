import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import { analytics } from "@/lib/i18n/analytics";
import { num } from "@/lib/format";
import type { StockRow } from "@/lib/analytics/types";
import { Badge, Empty, Panel, type Tone } from "@/components/admin/page";
import { buttonVariants } from "@/components/ui/button";
import { Body, Head, Table, Td, Th, Tr } from "@/components/ui/table";

const tone: Record<StockRow["state"], Tone> = { out: "red", low: "amber", soon: "amber", slow: "grey", ok: "green" };

export function Stock({ rows, locale }: { rows: StockRow[]; locale: Locale }) {
  const t = analytics[locale];
  const shown = rows.filter((r) => r.state !== "ok");
  return (
    <Panel title={t.stockTitle} note={t.stockNote} flush actions={<Link href={`/${locale}/admin/inventory`} className={buttonVariants({ size: "sm", variant: "secondary" })}>{t.openInventory}</Link>}>
      {shown.length === 0 ? <Empty text={t.noInsights} /> : (
        <Table>
          <Head><Th>{t.product}</Th><Th>{t.state}</Th><Th className="text-end">{t.onHand}</Th><Th className="text-end">{t.sold30}</Th><Th className="text-end">{t.daysLeft}</Th></Head>
          <Body>
            {shown.map((r) => (
              <Tr key={r.variant_id}>
                <Td wide><Link href={`/${locale}/admin/products/${r.product_id}`} className="font-medium underline-offset-4 hover:underline">{locale === "ar" ? r.name_ar : r.name_en}</Link> <span className="text-muted-foreground">{locale === "ar" ? r.variant_ar : r.variant_en}</span></Td>
                <Td label={t.state}><Badge tone={tone[r.state]}>{t.states[r.state]}</Badge></Td>
                <Td label={t.onHand} className="tabular-nums md:text-end">{num(r.quantity)}</Td>
                <Td label={t.sold30} className="tabular-nums md:text-end">{num(r.units_30d)}</Td>
                <Td label={t.daysLeft} className="tabular-nums md:text-end">{r.days_left === null ? "—" : num(r.days_left, 0)}</Td>
              </Tr>
            ))}
          </Body>
        </Table>
      )}
    </Panel>
  );
}
