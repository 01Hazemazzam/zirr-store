import type { Metadata } from "next";
import Link from "next/link";
import { access } from "@/lib/i18n/admin";
import { AccessShell } from "@/components/admin/access-shell";
import { DemoForm } from "@/components/admin/access-forms";
import { pageLocale } from "@/server/admin/guard";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: access[await pageLocale(params)].demoTitle };
}

export default async function Demo({ params }: Props) {
  const locale = await pageLocale(params);
  const t = access[locale];
  const ready = Boolean(process.env.DEMO_ADMIN_EMAIL && process.env.DEMO_ADMIN_PASSWORD);
  return (
    <AccessShell locale={locale} path="/admin/demo" title={t.demoTitle} lead={t.demoLead}>
      <ul className="mb-6 list-disc space-y-1.5 ps-5">
        <li>{t.demoCan}</li>
        <li>{t.demoData}</li>
        <li>{t.demoCannot}</li>
      </ul>
      {ready ? <DemoForm locale={locale} /> : <p role="status" className="rounded-lg bg-muted p-3">{t.demoMissing}</p>}
      <p className="mt-6 border-t pt-4 text-center">
        <Link href={`/${locale}/admin/login`} className="inline-flex min-h-11 items-center font-medium text-sea underline underline-offset-4">{t.staffLogin}</Link>
      </p>
    </AccessShell>
  );
}
