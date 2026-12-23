import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { list, ordersText } from "@/lib/i18n/admin";
import { orderStatus } from "@/lib/i18n/assistant";
import { dateTime, money } from "@/lib/format";
import { governorateName } from "@/lib/governorates";
import { Badge, Empty, PageHeader, Panel } from "@/components/admin/page";
import { Chips, FilterBar, Pagination, withQuery } from "@/components/admin/filters";
import { StatusBadge } from "@/components/admin/status";
import { Body, Head, Table, Td, Th, Tr } from "@/components/ui/table";
import { pageLocale, requireStaff } from "@/server/admin/guard";
import { listOrders, ORDERS_PER_PAGE, periods, statuses } from "@/server/admin/orders-data";
import { pageNumber, readQuery, type SearchParams } from "@/server/admin/search";

type Props = { params: Promise<{ locale: string }>; searchParams: SearchParams };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: ordersText[await pageLocale(params)].title };
}

export default async function Orders({ params, searchParams }: Props) {
  const locale = await pageLocale(params);
  const staff = await requireStaff(locale);
  const sp = await readQuery(searchParams);
  const page = pageNumber(sp.page);
  const t = ordersText[locale], l = list[locale];
  const base = `/${locale}/admin/orders`;
  const { rows, total, counts, status } = await listOrders(staff, sp, page);
  const q = { q: sp.q, period: periods.find((p) => p === sp.period), status: status ?? undefined };
  // A page past the end (an old link, or orders that moved on) goes back to the first one.
  if (rows.length === 0 && page > 1) redirect(withQuery(base, q));
  const periodLabel = { today: t.periodToday, yesterday: t.periodYesterday, "7": t.period7, "30": t.period30, "90": t.period90 };

  return (
    <>
      <PageHeader locale={locale} title={t.title} />
      <Panel flush>
        <Chips label={t.statusFilter} items={[null, ...statuses].map((s) => ({ href: withQuery(base, { ...q, status: s ?? undefined }), label: s ? orderStatus[locale][s] : l.all, on: s === status, count: counts[s ?? "all"] }))} />
        <FilterBar locale={locale} action={base} q={q} keep={{ status: q.status }} searchLabel={t.search} selects={[{ name: "period", label: t.period, options: [{ value: "", label: t.periodAll }, ...periods.map((p) => ({ value: p, label: periodLabel[p] }))] }]} />
        {rows.length === 0 ? (
          <Empty text={q.q || q.period || q.status ? l.noMatch : t.empty} />
        ) : (
          <Table>
            <Head><Th>{t.order}</Th><Th>{t.customer}</Th><Th>{t.governorate}</Th><Th>{t.date}</Th><Th>{t.status}</Th><Th className="text-end">{t.total}</Th></Head>
            <Body>
              {rows.map((o) => (
                <Tr key={o.id} className="relative">
                  <Td className="max-md:order-1">
                    <Link href={`${base}/${o.id}`} className="font-semibold text-sea after:absolute after:inset-0"><bdi>{o.number}</bdi></Link>
                    {!staff.readOnly && o.is_demo && <span className="ms-2"><Badge>{l.demo}</Badge></span>}
                  </Td>
                  <Td className="max-md:order-3">
                    <span className="block truncate">{o.contact_name}</span>
                    <span className="block text-sm text-muted-foreground tabular-nums"><bdi dir="ltr">{o.phone}</bdi></span>
                  </Td>
                  <Td className="max-md:order-5 max-md:text-sm max-md:text-muted-foreground"><bdi>{governorateName(o.governorate, locale)}</bdi></Td>
                  <Td end className="max-md:order-6 text-muted-foreground max-md:text-sm md:whitespace-nowrap">{dateTime(o.placed_at, locale)}</Td>
                  <Td end className="max-md:order-2 md:text-start"><StatusBadge status={o.status} locale={locale} /></Td>
                  <Td end className="max-md:order-4 font-semibold tabular-nums md:text-end"><bdi>{money(o.total, locale)}</bdi></Td>
                </Tr>
              ))}
            </Body>
          </Table>
        )}
        {total > 0 && <Pagination locale={locale} page={page} size={ORDERS_PER_PAGE} total={total} href={(p) => withQuery(base, { ...q, page: p > 1 ? String(p) : undefined })} />}
      </Panel>
    </>
  );
}
