"use client";

import { useActionState, useEffect, useRef } from "react";
import type { Locale } from "@/lib/i18n";
import { access } from "@/lib/i18n/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { signIn, signInDemo, type AccessState } from "@/server/admin/auth";

function Failure({ locale, error }: { locale: Locale; error?: AccessState["error"] }) {
  return <p role="alert" className="text-destructive empty:absolute">{error ? access[locale][error] : ""}</p>;
}

export function LoginForm({ locale }: { locale: Locale }) {
  const t = access[locale];
  const [state, action, pending] = useActionState(signIn.bind(null, locale), {});
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => { form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(); }, [state]);
  return (
    <form ref={form} action={action} noValidate className="flex flex-col gap-4">
      <div>
        <label htmlFor="email" className="mb-1 block font-medium">{t.email}</label>
        {/* React resets the form after an action, so the address comes back from the server. */}
        <Input key={state.email} id="email" name="email" type="email" autoComplete="username" dir="ltr" defaultValue={state.email} aria-invalid={!!state.fields?.email} aria-describedby={state.fields?.email ? "email-error" : undefined} />
        {state.fields?.email && <p id="email-error" className="mt-1 text-sm text-destructive">{t[state.fields.email]}</p>}
      </div>
      <div>
        <label htmlFor="password" className="mb-1 block font-medium">{t.password}</label>
        <Input id="password" name="password" type="password" autoComplete="current-password" dir="ltr" aria-invalid={!!state.fields?.password} aria-describedby={state.fields?.password ? "password-error" : undefined} />
        {state.fields?.password && <p id="password-error" className="mt-1 text-sm text-destructive">{t[state.fields.password]}</p>}
      </div>
      <Failure locale={locale} error={state.error} />
      <Button type="submit" disabled={pending}>{pending ? t.pending : t.submit}</Button>
    </form>
  );
}

export function DemoForm({ locale }: { locale: Locale }) {
  const t = access[locale];
  const [state, action, pending] = useActionState(signInDemo.bind(null, locale), {});
  return (
    <form action={action} className="flex flex-col gap-3">
      <Button type="submit" size="lg" disabled={pending}>{pending ? t.pending : t.demoEnter}</Button>
      <Failure locale={locale} error={state.error} />
    </form>
  );
}
