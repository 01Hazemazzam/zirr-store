import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AccountForm, type Input } from "@/components/account/account-form";
import { ActionButton } from "@/components/account/action-button";
import { getAddresses, getProfile } from "@/components/account/data";
import { Empty, pageTitle } from "@/components/account/empty";
import { pageLocale, requireViewer } from "@/components/account/session";
import { buttonVariants } from "@/components/ui/button";
import { governorateName, governorates } from "@/lib/governorates";
import { isLocale } from "@/lib/i18n";
import { account } from "@/lib/i18n/account";
import { fill } from "@/lib/i18n/shop";
import { deleteAddress, saveAddress, setDefaultAddress } from "@/server/account";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ new?: string; edit?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: account[locale].addresses.title, robots: { index: false } } : {};
}

export default async function AddressesPage({ params, searchParams }: Props) {
  const locale = await pageLocale(params);
  const viewer = await requireViewer(locale, "/account/addresses");
  const [list, query] = await Promise.all([getAddresses(viewer.id), searchParams]);
  const t = account[locale];
  const a = t.addresses;
  const demo = viewer.role === "demo_admin";
  const path = `/${locale}/account/addresses`;

  if (query.new !== undefined || query.edit) {
    const editing = query.edit ? list.find((x) => x.id === query.edit) : undefined;
    if (query.edit && !editing) notFound();
    const profile = editing ? null : await getProfile(viewer.id);
    const f = t.fields;
    const inputs: Input[] = [
      { name: "label", label: f.label, autoComplete: "off", optional: true, maxLength: 40, hint: f.labelHint, defaultValue: editing?.label },
      { name: "full_name", label: f.full_name, autoComplete: "name", maxLength: 120, wide: false, defaultValue: editing?.full_name ?? profile?.full_name ?? "" },
      { name: "phone", label: f.phone, type: "tel", autoComplete: "tel", wide: false, hint: f.phoneHint, defaultValue: editing?.phone ?? profile?.phone ?? "" },
      { name: "governorate", label: f.governorate, autoComplete: "address-level1", wide: false, defaultValue: editing?.governorate ?? "", options: [{ value: "", label: f.choose }, ...governorates.map((g) => ({ value: g.en, label: g[locale] }))] },
      { name: "city", label: f.city, autoComplete: "address-level2", wide: false, maxLength: 80, defaultValue: editing?.city },
      { name: "street", label: f.street, autoComplete: "street-address", maxLength: 240, defaultValue: editing?.street },
      { name: "notes", label: f.notes, autoComplete: "off", optional: true, maxLength: 240, rows: 2, defaultValue: editing?.notes },
    ];
    return (
      <div className="max-w-2xl">
        <h1 className={pageTitle}>{editing ? a.editTitle : a.addTitle}</h1>
        <AccountForm key={editing?.id ?? "new"} locale={locale} action={saveAddress.bind(null, locale, editing?.id ?? null)} submit={a.save} disabled={demo} className="mt-8" inputs={inputs} />
        <Link href={path} className={`${buttonVariants({ variant: "quiet" })} -ms-3 mt-3 px-3`}>{a.cancel}</Link>
      </div>
    );
  }

  const add = <Link href={`${path}?new=1`} className={buttonVariants({ size: "lg" })}>{a.add}</Link>;
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className={pageTitle}>{a.title}</h1>
        {list.length > 0 && !demo && add}
      </div>
      {!list.length ? (
        demo ? <p className="mt-8 text-lg text-muted-foreground">{a.emptyTitle}</p> : <Empty title={a.emptyTitle} text={a.emptyText} href={`${path}?new=1`} action={a.add} />
      ) : (
        <ul className="mt-8 grid gap-4 md:grid-cols-2">
          {list.map((x) => {
            const name = x.label || x.full_name;
            return (
              <li key={x.id} className="flex flex-col rounded-2xl bg-muted p-5 md:p-7">
                <h2 className="text-xl font-semibold"><span dir="auto">{name}</span></h2>
                {x.is_default && <p className="font-medium text-leaf">{a.default}</p>}
                <p className="mt-2 leading-relaxed">
                  {x.full_name}<br />
                  <bdi dir="ltr">{x.phone}</bdi><br />
                  <span dir="auto">{x.street}</span><br />
                  <span dir="auto">{x.city}</span>{locale === "ar" ? "، " : ", "}{governorateName(x.governorate, locale)}
                  {x.notes && <><br /><span dir="auto" className="text-muted-foreground">{x.notes}</span></>}
                </p>
                {!demo && (
                  <div className="mt-auto flex flex-wrap gap-2 pt-5">
                    <Link href={`${path}?edit=${x.id}`} aria-label={fill(a.editName, { name })} className={buttonVariants({ variant: "secondary" })}>{a.edit}</Link>
                    <ActionButton locale={locale} action={deleteAddress.bind(null, x.id)} label={fill(a.deleteName, { name })} confirm={{ title: a.deleteTitle, text: a.deleteText, yes: a.deleteConfirm, no: a.keep }}>{a.delete}</ActionButton>
                    {!x.is_default && <ActionButton locale={locale} action={setDefaultAddress.bind(null, x.id)} variant="quiet">{a.makeDefault}</ActionButton>}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
