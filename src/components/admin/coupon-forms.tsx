"use client";

import { useState, useTransition } from "react";
import type { Locale } from "@/lib/i18n";
import { couponsText, form as dict, type FormError } from "@/lib/i18n/admin";
import { Button } from "@/components/ui/button";
import { saveCoupon, setCouponActive } from "@/server/admin/coupons";
import { ActionForm } from "./action-form";
import { Check, Field, SelectField } from "./fields";

export type CouponValues = { id: string | null; code: string; type: "percent" | "fixed"; value: number | null; max_discount: number | null; min_order: number; starts: string; ends: string; usage_limit: number | null; per_customer_limit: number | null; is_active: boolean };

export function CouponForm({ locale, coupon: c, readOnly }: { locale: Locale; coupon: CouponValues; readOnly: boolean }) {
  const t = couponsText[locale];
  return (
    <ActionForm locale={locale} readOnly={readOnly} submit={c.id ? dict[locale].save : t.create} action={saveCoupon.bind(null, locale, c.id)}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="code" label={t.code} hint={t.codeHint} defaultValue={c.code} dir="ltr" autoCapitalize="characters" spellCheck={false} maxLength={24} className="sm:col-span-2" />
        <SelectField name="type" label={t.type} defaultValue={c.type}>
          <option value="percent">{t.percent}</option>
          <option value="fixed">{t.fixed}</option>
        </SelectField>
        <Field name="value" label={t.value} hint={t.valueHint} inputMode="decimal" defaultValue={c.value ?? ""} />
        <Field name="min_order" label={t.minOrder} inputMode="decimal" defaultValue={c.min_order} />
        <Field name="max_discount" label={t.maxDiscount} inputMode="decimal" defaultValue={c.max_discount ?? ""} />
        <Field name="starts_at" label={t.starts} hint={t.timeHint} type="datetime-local" defaultValue={c.starts} />
        <Field name="ends_at" label={t.ends} hint={t.timeHint} type="datetime-local" defaultValue={c.ends} />
        <Field name="usage_limit" label={t.usageLimit} inputMode="numeric" defaultValue={c.usage_limit ?? ""} />
        <Field name="per_customer_limit" label={t.perCustomer} inputMode="numeric" defaultValue={c.per_customer_limit ?? ""} />
      </div>
      <Check name="is_active" label={t.activeField} defaultChecked={c.is_active} />
    </ActionForm>
  );
}

export function CouponSwitch({ locale, id, code, active, readOnly }: { locale: Locale; id: string; code: string; active: boolean; readOnly: boolean }) {
  const t = couponsText[locale];
  const [pending, start] = useTransition();
  const [error, setError] = useState<FormError | null>(null);
  const label = active ? t.turnOff : t.turnOn;
  return (
    <>
      <Button variant="secondary" disabled={readOnly || pending} aria-label={`${label} ${code}`} onClick={() => start(async () => { const r = await setCouponActive(id, !active); setError(r.ok ? null : r.error); })}>{label}</Button>
      <span role="alert" className="block text-sm text-destructive empty:absolute">{error ? dict[locale][error] : ""}</span>
    </>
  );
}
