import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { pick } from "@/lib/i18n";
import { activityText, inventoryText, ordersText } from "@/lib/i18n/admin";
import { dateTime, num } from "@/lib/format";
import { buttonVariants } from "@/components/ui/button";
import { Body, Head, Table, Td, Th, Tr } from "@/components/ui/table";
import { Badge, Empty, PageHeader, Panel } from "@/components/admin/page";
import { Pagination, withQuery } from "@/components/admin/filters";
import { AdjustStockForm, ThresholdForm } from "@/components/admin/stock-forms";
import { pageLocale, requireStaff } from "@/server/admin/guard";
import { getStock, MOVES_PER_PAGE, stockState } from "@/server/admin/inventory-data";
import { pageNumber, readQuery, type SearchParams } from "@/server/admin/search";

type Props = { params: Promise<{ locale: string; id: string }>; searchParams: SearchParams };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: inventoryText[await pageLocale(params)].title };
}

export default async function Stock({ params, searchParams }: Props) {
  const locale = await pageLocale(params);
  const staff = await requireStaff(locale);
  const { id } = await params;
  const page = pageNumber((await readQuery(searchParams)).page);
  const found = z.uuid().safeParse(id).success ? await getStock(id, page) : null;
  if (!found) notFound();
  const { variant: v, moves, total, names } = found;
  const t = inventoryText[locale];
  const { quantity, low_stock_threshold: threshold } = v.inventory;
  const state = stockState(quantity, threshold);
  const base = `/${locale}/admin/inventory`;

  return (
    <>
      <PageHeader locale={locale} back={{ href: base, label: t.title }} title={pick(v.products, "name", locale)} note={<>{pick(v, "name", locale)} · <bdi>{v.sku}</bdi></>}>
        <Link href={`/${locale}/admin/products/${v.products.id}`} className={buttonVariants({ variant: "secondary" })}>{t.editProduct}</Link>
      </PageHeader>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <Panel title={t.history} flush className="max-lg:order-2">
          {moves.length === 0 ? (
            <Empty text={t.noHistory} />
          ) : (
            <Table>
              <Head><Th>{t.when}</Th><Th>{t.change}</Th><Th>{t.reason}</Th><Th>{t.by}</Th></Head>
              <Body>
                {moves.map((m) => (
                  <Tr key={m.id}>
                    <Td className="max-md:text-sm max-md:text-muted-foreground md:whitespace-nowrap">{dateTime(m.created_at, locale)}</Td>
                    <Td end className={`text-lg font-semibold tabular-nums md:text-start ${m.delta > 0 ? "text-leaf" : "text-coral"}`}><bdi dir="ltr">{m.delta > 0 ? "+" : ""}{num(m.delta)}</bdi></Td>
                    <Td wide>
                      {t[m.reason]}
                      {m.orders && <> <Link href={`/${locale}/admin/orders/${m.order_id}`} className="text-sea underline underline-offset-4"><bdi>{m.orders.number}</bdi></Link></>}
                      {m.note && <span className="block text-sm break-words text-muted-foreground"><bdi>{m.note}</bdi></span>}
                    </Td>
                    <Td wide className="max-md:text-sm max-md:text-muted-foreground"><bdi>{m.actor ? (names.get(m.actor) ?? ordersText[locale].byStaff) : activityText[locale].system}</bdi></Td>
                  </Tr>
                ))}
              </Body>
            </Table>
          )}
          {total > MOVES_PER_PAGE && <Pagination locale={locale} page={page} size={MOVES_PER_PAGE} total={total} href={(p) => withQuery(`${base}/${id}`, { page: p > 1 ? String(p) : undefined })} />}
        </Panel>
        <div className="flex flex-col gap-4 max-lg:order-1">
          <Panel>
            <p className="text-sm text-muted-foreground">{t.onHand}</p>
            <p className="flex items-center gap-3"><span className="text-4xl font-semibold tabular-nums" data-testid="on-hand">{num(quantity)}</span><Badge tone={state === "ok" ? "green" : state === "low" ? "amber" : "red"}>{t[state]}</Badge></p>
            {(!v.is_active || !v.products.is_active) && <p className="mt-1 text-sm text-muted-foreground">{t.hidden}</p>}
          </Panel>
          <Panel title={t.adjust}><AdjustStockForm locale={locale} variantId={v.id} readOnly={staff.readOnly} /></Panel>
          <Panel title={t.threshold}><ThresholdForm locale={locale} variantId={v.id} threshold={threshold} readOnly={staff.readOnly} /></Panel>
        </div>
      </div>
    </>
  );
}
