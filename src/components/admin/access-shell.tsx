import { other, type Locale } from "@/lib/i18n";
import { access, shell } from "@/lib/i18n/admin";

export function AccessShell({ locale, path, title, lead, children }: { locale: Locale; path: string; title: string; lead: string; children: React.ReactNode }) {
  const to = other(locale);
  const link = "inline-flex min-h-11 items-center px-2 text-[0.95rem] underline underline-offset-4";
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-muted p-4">
      <div className="w-full max-w-md rounded-xl border bg-white p-6 md:p-8">
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="mt-1.5 mb-6 text-muted-foreground">{lead}</p>
        {children}
      </div>
      <div className="mt-4 flex gap-4 text-muted-foreground">
        <a href={`/${locale}`} className={link}>{access[locale].backToStore}</a>
        <a href={`/${to}${path}`} lang={to} hrefLang={to} className={link}>{shell[locale].switchLanguage}</a>
      </div>
    </main>
  );
}
