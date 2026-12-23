import type { Metadata } from "next";
import Link from "next/link";
import { activityText } from "@/lib/i18n/admin";
import { orderStatus } from "@/lib/i18n/assistant";
import { dateTime } from "@/lib/format";
import { Body, Head, Table, Td, Th, Tr } from "@/components/ui/table";
import { Empty, PageHeader, Panel } from "@/components/admin/page";
import { Pagination, withQuery } from "@/components/admin/filters";
import { pageLocale, requireStaff } from "@/server/admin/guard";
import { listActivity, LOG_PER_PAGE } from "@/server/admin/activity-data";
import { pageNumber, readQuery, type SearchParams } from "@/server/admin/search";

type Props = { params: Promise<{ locale: string }>; searchParams: SearchParams };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: activityText[await pageLocale(params)].title };
}

export default async function Activity({ params, searchParams }: Props) {
  const locale = await pageLocale(params);
  const staff = await requireStaff(locale);
  const t = activityText[locale];
  const page = pageNumber((await readQuery(searchParams)).page);
  const log = staff.readOnly ? null : await listActivity(locale, page);
  const word = (k: string) => (t as Record<string, string>)[k] ?? k;
  const show = (field: string | null, v: unknown) => {
    if (v === null || v === undefined || v === "") return t.none;
    if (typeof v === "boolean") return v ? t.yes : t.no;
    if (field === "status") return (orderStatus[locale] as Record<string, string>)[String(v)] ?? String(v);
    const s = typeof v === "object" ? JSON.stringify(v) : String(v);
    return s.length > 40 ? `${s.slice(0, 40)}…` : s;
  };

  return (
    <>
      <PageHeader locale={locale} title={t.title} note={t.lead} />
      <Panel flush>
        {!log || log.rows.length === 0 ? (
          <Empty text={log ? t.empty : t.demo} />
        ) : (
          <Table>
            <Head><Th>{t.when}</Th><Th>{t.who}</Th><Th>{t.what}</Th><Th>{t.details}</Th></Head>
            <Body>
              {log.rows.map((r) => (
                <Tr key={r.id}>
                  <Td className="max-md:order-3 text-sm text-muted-foreground md:whitespace-nowrap">{dateTime(r.at, locale)}</Td>
                  <Td end className="max-md:order-4 max-md:text-sm md:text-start"><bdi>{r.who ?? t.system}</bdi></Td>
                  <Td wide className="max-md:order-1">
                    <span className="font-medium">{word(r.action)} {word(r.entity)}</span>
                    {r.target.label && (r.target.href ? <Link href={r.target.href} className="ms-2 text-sea underline underline-offset-4"><bdi>{r.target.label}</bdi></Link> : <span className="ms-2 text-muted-foreground"><bdi>{r.entity === "store_settings" ? word(`g_${r.target.label}`) : r.target.label}</bdi></span>)}
                  </Td>
                  <Td wide className="max-md:order-2 text-sm text-muted-foreground md:max-w-md">
                    {r.details.map((d) => (
                      <span key={d.field} className="block break-words">
                        {word(`f_${d.field}`) === `f_${d.field}` ? <bdi>{d.field}</bdi> : word(`f_${d.field}`)}: {d.from !== undefined && <><bdi>{show(d.field, d.from)}</bdi> <span aria-hidden>{locale === "ar" ? "←" : "→"}</span> </>}<bdi>{show(d.field, d.to)}</bdi>
                      </span>
                    ))}
                  </Td>
                </Tr>
              ))}
            </Body>
          </Table>
        )}
        {log && log.total > LOG_PER_PAGE && <Pagination locale={locale} page={page} size={LOG_PER_PAGE} total={log.total} href={(p) => withQuery(`/${locale}/admin/activity`, { page: p > 1 ? String(p) : undefined })} />}
      </Panel>
    </>
  );
}
