"use client";

import { useRouter } from "next/navigation";
import { createContext, use, useEffect, useId, useRef, useState, useTransition } from "react";
import type { Locale } from "@/lib/i18n";
import { form as dict, type FormError } from "@/lib/i18n/admin";
import { cn } from "@/lib/cn";
import { Button, type ButtonProps } from "@/components/ui/button";
import type { ActionResult } from "@/server/admin/result";

type Ctx = { id: string; locale: Locale; errors: Record<string, FormError> };
const Context = createContext<Ctx | null>(null);

export function useAdminForm() {
  const c = use(Context);
  if (!c) throw new Error("This field needs ActionForm");
  return c;
}

type Props = {
  locale: Locale;
  action: (data: FormData) => Promise<ActionResult>;
  readOnly: boolean;
  submit: string;
  variant?: ButtonProps["variant"];
  /** Empty the fields after a successful save, for "add another" forms. */
  reset?: boolean;
  onDone?: () => void;
  extra?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  children?: React.ReactNode;
};

/** A form for one server action: pending state, field errors, focus on the first mistake, and off for the demo account. */
export function ActionForm({ locale, action, readOnly, submit, variant, reset, onDone, extra, className, bodyClassName, children }: Props) {
  const t = dict[locale];
  const id = useId();
  const router = useRouter();
  const ref = useRef<HTMLFormElement>(null);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, start] = useTransition();

  function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    e.stopPropagation();
    const data = new FormData(e.currentTarget);
    setResult(null);
    start(async () => {
      let r: ActionResult;
      try {
        r = await action(data);
      } catch {
        r = { ok: false, error: "failed" };
      }
      setResult(r);
      if (!r.ok) {
        if (r.error === "status_not_allowed") router.refresh();
        return;
      }
      if (reset) ref.current?.reset();
      if (r.href) router.push(r.href);
      onDone?.();
    });
  }

  useEffect(() => {
    if (result && !result.ok) ref.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid="true"]')?.focus();
  }, [result]);

  const errors = result && !result.ok ? (result.fields ?? {}) : {};
  return (
    <Context value={{ id, locale, errors }}>
      {/* method="post" keeps typed values out of the address bar if someone submits before the page is ready. */}
      <form ref={ref} method="post" onSubmit={send} noValidate className={className}>
        <fieldset disabled={readOnly} className={cn("flex min-w-0 flex-col gap-4", bodyClassName)}>{children}</fieldset>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <Button type="submit" variant={variant} disabled={pending || readOnly} aria-describedby={readOnly ? `${id}-why` : undefined}>{pending ? t.saving : submit}</Button>
          {extra}
          {readOnly && <p id={`${id}-why`} className="text-sm text-muted-foreground">{t.readOnly}</p>}
          <p role="status" className="text-sm font-medium text-leaf empty:absolute">{result?.ok && !result.href ? t.saved : ""}</p>
          <p role="alert" className="text-sm font-medium text-destructive empty:absolute">{result && !result.ok ? t[result.error] : ""}</p>
        </div>
      </form>
    </Context>
  );
}
