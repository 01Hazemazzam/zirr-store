import { Eye } from "lucide-react";
import { shell } from "@/lib/i18n/admin";
import { AdminNav } from "@/components/admin/nav";
import { pageLocale, requireStaff } from "@/server/admin/guard";

export default async function PanelLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const locale = await pageLocale(params);
  const staff = await requireStaff(locale);
  return (
    <div className="min-h-dvh bg-muted lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <AdminNav locale={locale} demo={staff.readOnly} />
      <div className="min-w-0">
        {staff.readOnly && (
          <p className="flex items-start gap-2 border-b bg-sea-soft px-4 py-2.5 text-sm font-medium text-sea md:px-6 lg:px-8">
            <Eye aria-hidden className="mt-0.5 size-4 shrink-0" />{shell[locale].demoBanner}
          </p>
        )}
        <main className="mx-auto w-full min-w-0 max-w-[82rem] p-4 md:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
