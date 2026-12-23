"use client";

import type { Locale } from "@/lib/i18n";
import { ordersText } from "@/lib/i18n/admin";
import { setOrderStatus } from "@/server/admin/orders";
import type { OrderStatus } from "@/server/admin/orders-data";
import { ActionForm } from "./action-form";
import { Confirm } from "./confirm";
import { Field, RadioSet, TextField } from "./fields";

type Props = { locale: Locale; orderId: string; number: string; status: OrderStatus; next: OrderStatus[]; readOnly: boolean };

const forward = ["confirmed", "processing", "shipped", "delivered"] as const;

/** Only the moves the database allows from the current status. */
export function OrderSteps({ locale, orderId, number, status, next, readOnly }: Props) {
  const t = ordersText[locale];
  const step = forward.find((s) => next.includes(s));
  return (
    <div className="flex flex-col gap-4">
      {step && (
        <ActionForm locale={locale} readOnly={readOnly} reset submit={t[`to_${step}`]} action={setOrderStatus.bind(null, orderId, step)}>
          <Field name="note" label={t.note} maxLength={500} />
          {step === "delivered" && <p className="-mt-2 text-sm text-muted-foreground">{t.deliveredHint}</p>}
        </ActionForm>
      )}
      {next.includes("cancelled") && (
        <div className={step ? "border-t pt-4" : ""}>
          <Confirm locale={locale} readOnly={readOnly} trigger={t.cancelOrder} triggerClassName="text-destructive" title={t.cancelTitle.replace("{n}", number)} text={status === "shipped" ? t.refusedText : t.cancelText} confirm={t.cancelConfirm} action={setOrderStatus.bind(null, orderId, "cancelled")}>
            <TextField name="note" label={t.reason} maxLength={500} />
          </Confirm>
        </div>
      )}
      {next.includes("refunded") && (
        <div>
          <Confirm locale={locale} readOnly={readOnly} explain trigger={t.refundOrder} triggerClassName="text-destructive" title={t.refundTitle.replace("{n}", number)} text={t.refundText} confirm={t.refundConfirm} action={setOrderStatus.bind(null, orderId, "refunded")}>
            <RadioSet name="restock" legend={t.restock} options={[{ value: "yes", label: t.restockYes }, { value: "no", label: t.restockNo }]} />
            <TextField name="note" label={t.reason} maxLength={500} />
          </Confirm>
        </div>
      )}
      {next.length === 0 && <p className="text-muted-foreground">{t.done}</p>}
    </div>
  );
}
