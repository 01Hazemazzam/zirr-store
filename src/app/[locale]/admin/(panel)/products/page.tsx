import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Plus } from "lucide-react";
import { pick } from "@/lib/i18n";
import { list, productsText } from "@/lib/i18n/admin";
import { money, num } from "@/lib/format";
import { buttonVariants } from "@/components/ui/button";
import { Body, Head, Table, Td, Th, Tr } from "@/components/ui/table";
import { Badge, Empty, PageHeader, Panel } from "@/components/admin/page";
import { FilterBar } from "@/components/admin/filters";
import { pageLocale, requireStaff } from "@/server/admin/guard";
import { listAdminProducts, listCategoryOptions } from "@/server/admin/products-data";
import { readQuery, type SearchParams } from "@/server/admin/search";

type Props = { params: Promise<{ locale: string }>; searchParams: SearchParams };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: productsText[await pageLocale(params)].title };
}

export default async function Products({ params, searchParams }: Props) {
  const locale = await pageLocale(params);
  await requireStaff(locale);
  const sp = await readQuery(searchParams);
  const t = productsText[locale], l = list[locale];
  const base = `/${locale}/admin/products`;
  const q = { q: sp.q, category: sp.category, status: sp.status };
  const [rows, categories] = await Promise.all([listAdminProducts(q), listCategoryOptions()]);
  const filtering = Boolean(q.q || q.category || q.status);
  const add = <Link href={`${base}/new`} className={buttonVariants()}><Plus aria-hidden />{t.add}</Link>;

  return (
    <>
      <PageHeader locale={locale} title={t.title}>{add}</PageHeader>
      <Panel flush>
        <FilterBar locale={locale} action={base} q={q} searchLabel={t.search} selects={[
          { name: "category", label: t.category, options: [{ value: "", label: t.allCategories }, ...categories.map((c) => ({ value: c.slug, label: pick(c, "name", locale) }))] },
          { name: "status", label: t.visibility, options: [{ value: "", label: t.anyVisibility }, { value: "visible", label: t.visible }, { value: "hidden", label: t.hidden }] },
        ]} />
        {rows.length === 0 ? (
          <Empty text={filtering ? l.noMatch : t.empty}>{!filtering && add}</Empty>
        ) : (
          <>
            <Table>
              <Head><Th>{t.product}</Th><Th>{t.category}</Th><Th>{t.price}</Th><Th>{t.stock}</Th><Th>{t.state}</Th></Head>
              <Body>
                {rows.map((p) => (
                  <Tr key={p.id} className="relative">
                    <Td wide>
                      <div className="flex items-center gap-3">
                        <span className="relative size-12 shrink-0 overflow-hidden rounded-md bg-muted">{p.image && <Image src={p.image} alt="" fill sizes="48px" unoptimized={p.image.startsWith("http")} className="object-cover" />}</span>
                        <span className="min-w-0">
                          <Link href={`${base}/${p.id}`} className="font-medium text-sea after:absolute after:inset-0">{pick(p, "name", locale)}</Link>
                          <span className="block text-sm text-muted-foreground md:hidden">{pick(p.categories, "name", locale)}</span>
                        </span>
                      </div>
                    </Td>
                    <Td className="max-md:hidden">{pick(p.categories, "name", locale)}</Td>
                    <Td className="tabular-nums">{p.price === null ? "-" : <bdi>{p.ranged ? t.from.replace("{n}", money(p.price, locale)) : money(p.price, locale)}</bdi>}</Td>
                    <Td end className={`tabular-nums md:text-start ${p.stock === 0 ? "text-coral" : ""}`}><span className="md:hidden">{t.units.replace("{n}", num(p.stock))}</span><span className="max-md:hidden">{num(p.stock)}</span></Td>
                    <Td wide className={p.is_active && !p.is_featured ? "max-md:hidden" : ""}>
                      <span className="flex flex-wrap gap-1.5">
                        <Badge tone={p.is_active ? "green" : "grey"}>{p.is_active ? t.visible : t.hidden}</Badge>
                        {p.is_featured && <Badge tone="sea">{t.featured}</Badge>}
                      </span>
                    </Td>
                  </Tr>
                ))}
              </Body>
            </Table>
            <p className="border-t px-4 py-3 text-sm text-muted-foreground md:px-5">{l.results.replace("{n}", num(rows.length))}</p>
          </>
        )}
      </Panel>
    </>
  );
}
