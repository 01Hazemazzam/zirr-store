"use client";

import { unstable_rethrow } from "next/navigation";
import { useId, useRef, useState, useTransition } from "react";
import { account, type ErrorKey } from "@/lib/i18n/account";
import type { Locale } from "@/lib/i18n";
import { Button, type ButtonProps } from "../ui/button";
import type { FormResult } from "./result";

type Props = {
  locale: Locale; action: () => Promise<FormResult>; children: React.ReactNode; label?: string;
  disabled?: boolean; variant?: ButtonProps["variant"]; className?: string;
  /** Asks first, in a dialog. */
  confirm?: { title: string; text: string; yes: string; no: string };
};

/** A button that runs one server action and says why if it did not work. */
export function ActionButton({ locale, action, children, label, disabled, variant = "secondary", className, confirm }: Props) {
  const t = account[locale];
  const title = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const run = () => start(async () => {
    setError(null);
    try {
      const r = await action();
      if (!r.ok) setError(t.errors[r.error as ErrorKey] ?? t.errors.failed);
    } catch (e) {
      unstable_rethrow(e);
      setError(t.errors.failed);
    }
    dialog.current?.close();
  });

  return (
    <>
      <Button variant={variant} className={className} aria-label={label} aria-haspopup={confirm ? "dialog" : undefined} disabled={disabled || pending} aria-busy={pending} onClick={confirm ? () => dialog.current?.showModal() : run}>
        {children}
      </Button>
      {error && <p role="alert" className="basis-full text-destructive">{error}</p>}
      {confirm && (
        <dialog ref={dialog} aria-labelledby={title} className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-2xl bg-white p-6 text-foreground backdrop:bg-foreground/40 md:p-8">
          <h2 id={title} className="text-2xl font-semibold leading-snug">{confirm.title}</h2>
          <p className="mt-3 leading-relaxed text-muted-foreground">{confirm.text}</p>
          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button variant="secondary" size="lg" onClick={() => dialog.current?.close()}>{confirm.no}</Button>
            <Button variant="danger" size="lg" onClick={run} disabled={pending} aria-busy={pending}>{pending ? t.sending : confirm.yes}</Button>
          </div>
        </dialog>
      )}
    </>
  );
}
