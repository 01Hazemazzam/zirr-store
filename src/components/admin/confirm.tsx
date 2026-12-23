"use client";

import { useId, useRef } from "react";
import type { Locale } from "@/lib/i18n";
import { form as dict } from "@/lib/i18n/admin";
import { Button, type ButtonProps } from "@/components/ui/button";
import type { ActionResult } from "@/server/admin/result";
import { ActionForm } from "./action-form";

type Props = {
  locale: Locale;
  trigger: string;
  triggerVariant?: ButtonProps["variant"];
  triggerClassName?: string;
  title: string;
  text: string;
  confirm: string;
  variant?: ButtonProps["variant"];
  readOnly: boolean;
  /** Say why it is off, for a button with no other explanation next to it. */
  explain?: boolean;
  action: (data: FormData) => Promise<ActionResult>;
  children?: React.ReactNode;
};

/** A button that opens a question before it acts. */
export function Confirm({ locale, trigger, triggerVariant = "secondary", triggerClassName, title, text, confirm, variant = "danger", readOnly, explain, action, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const why = useId();
  return (
    <>
      <Button variant={triggerVariant} className={triggerClassName} disabled={readOnly} aria-describedby={readOnly && explain ? why : undefined} aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>{trigger}</Button>
      {readOnly && explain && <p id={why} className="mt-2 text-sm text-muted-foreground">{dict[locale].readOnly}</p>}
      <dialog ref={dialog} aria-label={title} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }} className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-xl bg-white p-5 text-start text-foreground backdrop:bg-foreground/40">
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="mt-1 mb-4 text-muted-foreground">{text}</p>
        <ActionForm locale={locale} action={action} readOnly={readOnly} submit={confirm} variant={variant} onDone={() => dialog.current?.close()} extra={<Button variant="quiet" onClick={() => dialog.current?.close()}>{dict[locale].cancel}</Button>}>
          {children}
        </ActionForm>
      </dialog>
    </>
  );
}
