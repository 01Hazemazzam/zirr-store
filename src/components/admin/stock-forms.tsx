"use client";

import { useState } from "react";
import type { Locale } from "@/lib/i18n";
import { inventoryText } from "@/lib/i18n/admin";
import { adjustStock, setThreshold } from "@/server/admin/inventory";
import { ActionForm } from "./action-form";
import { Field, RadioSet, SelectField } from "./fields";

export function AdjustStockForm({ locale, variantId, readOnly }: { locale: Locale; variantId: string; readOnly: boolean }) {
  const t = inventoryText[locale];
  const [reason, setReason] = useState("restock");
  return (
    <ActionForm locale={locale} readOnly={readOnly} reset onDone={() => setReason("restock")} submit={t.apply} action={adjustStock.bind(null, variantId)}>
      <div className="flex flex-col gap-4">
        <SelectField name="reason" label={t.reason} value={reason} onChange={(e) => setReason(e.target.value)}>
          <option value="restock">{t.restock}</option>
          <option value="correction">{t.correction}</option>
          <option value="damage">{t.damage}</option>
        </SelectField>
        <Field name="quantity" label={t.quantity} inputMode="numeric" />
      </div>
      {reason === "correction" && <RadioSet name="direction" legend={t.direction} options={[{ value: "add", label: t.add }, { value: "remove", label: t.remove }]} />}
      <Field name="note" label={t.note} maxLength={240} />
    </ActionForm>
  );
}

export function ThresholdForm({ locale, variantId, threshold, readOnly }: { locale: Locale; variantId: string; threshold: number; readOnly: boolean }) {
  const t = inventoryText[locale];
  return (
    <ActionForm locale={locale} readOnly={readOnly} submit={t.saveThreshold} variant="secondary" action={setThreshold.bind(null, variantId)}>
      <Field name="threshold" label={t.threshold} hint={t.thresholdHint} inputMode="numeric" defaultValue={threshold} />
    </ActionForm>
  );
}
