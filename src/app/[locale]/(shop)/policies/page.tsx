import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale, pick } from "@/lib/i18n";
import { fill, shop } from "@/lib/i18n/shop";
import { getSettings, listCategories } from "@/lib/catalog/queries";
import { money } from "@/lib/format";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = shop[locale].policies;
  return { title: t.title, description: t.description, alternates: { canonical: `/${locale}/policies`, languages: { ar: "/ar/policies", en: "/en/policies" } } };
}

export default async function PoliciesPage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = shop[locale].policies;
  const [{ delivery, policies, store }, categories] = await Promise.all([getSettings(), listCategories()]);
  const days = (d: [number, number]) => fill(t.days, { days: locale === "ar" ? `${d[0]} إلى ${d[1]}` : `${d[0]} to ${d[1]}` });
  const warranties = categories.filter((c) => policies.warranty_months[c.slug]);
  const h2 = "text-2xl font-semibold md:text-3xl";
  const section = "border-t pt-8 md:pt-10";

  return (
    <div className="wrap pb-24 pt-28 md:pb-32 md:pt-36">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-4xl font-semibold leading-tight md:text-6xl">{t.title}</h1>
        <p className="mt-4 text-lg text-muted-foreground">{t.intro}</p>
        <p className="mt-6 rounded-xl bg-oak px-5 py-4 leading-relaxed">{t.demo}</p>

        <div className="mt-12 flex flex-col gap-10 text-lg leading-relaxed">
          <section className={section}>
            <h2 className={h2}>{t.delivery}</h2>
            <table className="mt-4 w-full text-start">
              <thead>
                <tr className="text-muted-foreground">
                  <th scope="col" className="py-2 pe-3 text-start font-normal">{t.method}</th>
                  <th scope="col" className="py-2 pe-3 text-start font-normal">{t.time}</th>
                  <th scope="col" className="py-2 text-end font-normal">{t.fee}</th>
                </tr>
              </thead>
              <tbody>
                {([["standard", delivery.standard, delivery.standard_days], ["express", delivery.express, delivery.express_days]] as const).map(([m, fee, d]) => (
                  <tr key={m} className="border-t">
                    <th scope="row" className="py-3 pe-3 text-start font-medium">{t[m]}</th>
                    <td className="py-3 pe-3">{days(d)}</td>
                    <td className="py-3 text-end tabular-nums"><bdi>{money(fee, locale)}</bdi></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-4">{fill(t.freeFrom, { amount: money(delivery.free_from, locale) })}</p>
            <p>{fill(t.areas, { areas: locale === "ar" ? policies.areas_ar : policies.areas_en })}</p>
          </section>

          <section className={section}>
            <h2 className={h2}>{t.returns}</h2>
            <p className="mt-4">{fill(t.returnsText, { n: policies.returns_days })}</p>
            {policies.inspect_before_pay && <p>{t.inspect}</p>}
            <p>{t.cancel}</p>
          </section>

          {warranties.length > 0 && (
            <section className={section}>
              <h2 className={h2}>{t.warranty}</h2>
              <dl className="mt-4 divide-y">
                {warranties.map((c) => (
                  <div key={c.slug} className="flex justify-between gap-4 py-3">
                    <dt>{pick(c, "name", locale)}</dt>
                    <dd className="font-medium">{fill(t.months, { n: policies.warranty_months[c.slug] })}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          <section className={section}>
            <h2 className={h2}>{t.payment}</h2>
            <p className="mt-4">{t.paymentText}</p>
            <p>{t.prices}</p>
          </section>

          {(store.support_email || store.support_phone) && (
            <section className={section}>
              <h2 className={h2}>{t.contact}</h2>
              {store.support_email && <p className="mt-4"><a className="inline-flex min-h-11 items-center text-sea underline underline-offset-4" href={`mailto:${store.support_email}`}><bdi dir="ltr">{store.support_email}</bdi></a></p>}
              {store.support_phone && <p><a className="inline-flex min-h-11 items-center text-sea underline underline-offset-4" href={`tel:${store.support_phone}`}><bdi dir="ltr">{store.support_phone}</bdi></a></p>}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
