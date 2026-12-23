import type { Metadata } from "next";
import Link from "next/link";
import { pick } from "@/lib/i18n";
import { inventoryText, list } from "@/lib/i18n/admin";
import { num } from "@/lib/format";
import { buttonVariants } from "@/components/ui/button";
import { Body, Head, Table, Td, Th, Tr } from "@/components/ui/table";
import { Badge, Empty, PageHeader, Panel, type Tone } from "@/components/admin/page";
import { Chips, FilterBar, withQuery } from "@/components/admin/filters";
import { pageLocale, requireStaff } from "@/server/admin/guard";
import { listStock, type StockState } from "@/server/admin/inventory-data";
import { readQuery, type SearchParams } from "@/server/admin/search";

type Props = { params: Promise<{ locale: string }>; searchParams: SearchParams };
const tone: Record<StockState, Tone> = { ok: "green", low: "amber", out: "red" };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: inventoryText[await pageLocale(params)].title };
}

export default async function Inventory({ params, searchParams }: Props) {
  const locale = await pageLocale(params);
  await requireStaff(locale);
  const sp = await readQuery(searchParams);
  const t = inventoryText[locale], l = list[locale];
  const base = `/${locale}/admin/inventory`;
  const { rows, counts, state } = await listStock(sp);
  const q = { q: sp.q, state: state ?? undefined };

  return (
    <>
      <PageHeader locale={locale} title={t.title} />
      <Panel flush>
        <Chips label={t.filter} items={([null, "low", "out"] as const).map((s) => ({ href: withQuery(base, { q: q.q, state: s ?? undefined }), label: s ? t[s] : l.all, on: s === state, count: counts[s ?? "all"] }))} />
        <FilterBar locale={locale} action={base} q={q} keep={{ state: q.state }} searchLabel={t.search} />
        {rows.length === 0 ? (
          <Empty text={q.q || q.state ? l.noMatch : t.empty}>
            {!q.q && !q.state && <Link href={`/${locale}/admin/products/new`} className={buttonVariants()}>{t.addProduct}</Link>}
          </Empty>
        ) : (
          <Table>
            <Head><Th>{t.product}</Th><Th>{t.sku}</Th><Th>{t.onHand}</Th><Th>{t.threshold}</Th><Th>{t.state}</Th></Head>
            <Body>
              {rows.map((v) => (
                <Tr key={v.id} className="relative max-md:grid-cols-[minmax(0,1fr)_auto]">
                  <Td>
                    <Link href={`${base}/${v.id}`} className="font-medium text-sea after:absolute after:inset-0">{pick(v.products, "name", locale)}</Link>
                    <span className="block text-sm text-muted-foreground">{pick(v, "name", locale)}<span className="md:hidden"> · <bdi>{v.sku}</bdi></span>{(!v.is_active || !v.products.is_active) && ` · ${t.hidden}`}</span>
                  </Td>
                  <Td className="max-md:hidden"><bdi>{v.sku}</bdi></Td>
                  <Td end className="text-lg font-semibold tabular-nums md:text-start">{num(v.quantity)}</Td>
                  <Td className="text-muted-foreground tabular-nums max-md:hidden">{num(v.threshold)}</Td>
                  <Td wide className={v.state === "ok" ? "max-md:hidden" : "max-md:col-span-2"}><Badge tone={tone[v.state]}>{t[v.state]}</Badge></Td>
                </Tr>
              ))}
            </Body>
          </Table>
        )}
      </Panel>
    </>
  );
}
