"use client";

import { unstable_rethrow, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { account, type ErrorKey, type MessageKey } from "@/lib/i18n/account";
import type { Locale } from "@/lib/i18n";
import { cn } from "@/lib/cn";
import { useCart } from "../shop/cart-provider";
import { Field } from "../shop/field";
import { Button } from "../ui/button";
import type { FormAction, FormResult } from "./result";

export type Input = {
  name: string; label: string; type?: "text" | "email" | "tel" | "password"; autoComplete: string;
  defaultValue?: string; hint?: string; optional?: boolean; wide?: boolean; maxLength?: number; rows?: number;
  options?: { value: string; label: string }[];
};

type Props = {
  locale: Locale; action: FormAction; inputs: Input[]; submit: string;
  /** Shown but not usable, for the read-only demo account. */
  disabled?: boolean;
  /** Empty the fields after a success, for passwords. */
  clear?: boolean;
  className?: string;
};

/**
 * One form for every account screen. Inputs keep what was typed, errors sit under their field,
 * and focus goes to the first problem. `method="post"` keeps passwords out of the address if JavaScript has not loaded.
 */
export function AccountForm({ locale, action, inputs, submit, disabled, clear, className }: Props) {
  const t = account[locale];
  const router = useRouter();
  const cart = useCart();
  const form = useRef<HTMLFormElement>(null);
  const alert = useRef<HTMLParagraphElement>(null);
  const [result, setResult] = useState<FormResult | null>(null);
  const [pending, start] = useTransition();
  const fields = result && !result.ok ? (result.fields ?? {}) : {};
  const prefix = inputs[0].name;

  useEffect(() => {
    if (!result || result.ok) return;
    const first = inputs.find((i) => result.fields?.[i.name]);
    if (first) form.current?.querySelector<HTMLElement>(`[name="${first.name}"]`)?.focus();
    else alert.current?.focus();
  }, [result, inputs]);

  const send = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending) return;
    const values = Object.fromEntries([...new FormData(e.currentTarget)].map(([k, v]) => [k, String(v)]));
    start(async () => {
      try {
        const r = await action(values);
        setResult(r);
        if (!r.ok) return;
        if (clear) form.current?.reset();
        if (r.to) {
          await cart.refresh();
          router.replace(r.to);
        }
      } catch (error) {
        unstable_rethrow(error);
        setResult({ ok: false, error: "failed" });
      }
    });
  };

  const message = (key: string, name?: string) => t.errors[key as ErrorKey] ?? t.errors[name as ErrorKey] ?? t.errors.failed;

  return (
    <form ref={form} method="post" noValidate onSubmit={send} className={className}>
      <fieldset disabled={disabled} className="grid min-w-0 gap-5 sm:grid-cols-2">
        {inputs.map((i) => (
          <Field key={i.name} id={`${prefix}-${i.name}`} label={i.label} extra={i.optional ? t.fields.optional : undefined} hint={i.hint} error={fields[i.name] ? message(fields[i.name], i.name) : undefined} className={i.wide === false ? undefined : "sm:col-span-2"}>
            {(p) => {
              const shared = { ...p, name: i.name, autoComplete: i.autoComplete, defaultValue: i.defaultValue, maxLength: i.maxLength, required: !i.optional };
              if (i.options) return <select {...shared}>{i.options.map((o) => <option key={o.value} value={o.value} disabled={!o.value}>{o.label}</option>)}</select>;
              if (i.rows) return <textarea {...shared} rows={i.rows} className={cn(p.className, "h-auto py-3")} />;
              const latin = i.type === "email" || i.type === "password" || i.type === "tel";
              return <input {...shared} type={i.type ?? "text"} inputMode={i.type === "email" || i.type === "tel" ? i.type : undefined} dir={latin ? "ltr" : undefined} className={cn(p.className, latin && "rtl:text-right", "disabled:bg-muted")} />;
            }}
          </Field>
        ))}
      </fieldset>

      {result && !result.ok && !Object.keys(fields).length && (
        <p ref={alert} role="alert" tabIndex={-1} className="mt-5 rounded-lg border border-destructive bg-white p-4 leading-relaxed text-destructive">{message(result.error)}</p>
      )}
      <div role="status">
        {result?.ok && result.message && <p className="mt-5 rounded-lg bg-sea-soft p-4 leading-relaxed">{t.messages[result.message as MessageKey]}</p>}
      </div>

      <Button type="submit" size="lg" className="mt-6 w-full sm:w-auto sm:min-w-48" disabled={disabled || pending} aria-busy={pending}>{pending ? t.sending : submit}</Button>
    </form>
  );
}
