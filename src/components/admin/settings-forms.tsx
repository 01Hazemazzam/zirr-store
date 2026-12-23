"use client";

import type { Locale } from "@/lib/i18n";
import { form as dict, settingsText } from "@/lib/i18n/admin";
import type { PublicSettings } from "@/lib/catalog/queries";
import { saveSettings, type SettingsGroup } from "@/server/admin/settings";
import { ActionForm } from "./action-form";
import { Check, Field, TextField } from "./fields";
import { Panel } from "./page";

type Props = { locale: Locale; settings: PublicSettings; categories: { slug: string; name: string }[]; readOnly: boolean };

export function SettingsForms({ locale, settings, categories, readOnly }: Props) {
  const t = settingsText[locale];
  const { delivery: d, policies: p, store: s, assistant: a } = settings;
  const group = (name: SettingsGroup, title: string, children: React.ReactNode) => (
    <Panel title={title}>
      <ActionForm locale={locale} readOnly={readOnly} submit={`${dict[locale].save} ${title}`} action={saveSettings.bind(null, name)}>{children}</ActionForm>
    </Panel>
  );
  const number = (name: string, label: string, value: number | undefined) => <Field name={name} label={label} inputMode="decimal" defaultValue={value ?? ""} />;

  return (
    <div className="grid gap-4 xl:grid-cols-2 xl:items-start">
      {group("delivery", t.delivery, (
        <div className="grid gap-4 sm:grid-cols-2">
          {number("standard", t.standard, d.standard)}
          {number("express", t.express, d.express)}
          <div className="sm:col-span-2">{number("free_from", t.freeFrom, d.free_from)}</div>
          {number("standard_min", t.standardMin, d.standard_days?.[0])}
          {number("standard_max", t.standardMax, d.standard_days?.[1])}
          {number("express_min", t.expressMin, d.express_days?.[0])}
          {number("express_max", t.expressMax, d.express_days?.[1])}
        </div>
      ))}
      {group("policies", t.policies, (
        <>
          {number("returns_days", t.returnsDays, p.returns_days)}
          <Check name="inspect_before_pay" label={t.inspect} defaultChecked={p.inspect_before_pay} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field name="areas_ar" label={t.areasAr} defaultValue={p.areas_ar} dir="rtl" />
            <Field name="areas_en" label={t.areasEn} defaultValue={p.areas_en} dir="ltr" />
          </div>
          <fieldset>
            <legend className="mb-2 font-medium">{t.warranty}</legend>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {categories.map((c) => <div key={c.slug}>{number(`warranty_${c.slug}`, c.name, p.warranty_months?.[c.slug])}</div>)}
            </div>
          </fieldset>
        </>
      ))}
      {group("store", t.store, (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field name="support_email" label={t.email} hint={t.emptyHint} type="email" dir="ltr" defaultValue={s.support_email} />
          <Field name="support_phone" label={t.phone} hint={t.emptyHint} type="tel" dir="ltr" defaultValue={s.support_phone} />
        </div>
      ))}
      {group("assistant", t.assistant, (
        <>
          <Check name="enabled" label={t.enabled} defaultChecked={a.enabled} />
          <TextField name="suggestions_ar" label={t.suggestionsAr} hint={t.suggestionsHint} dir="rtl" rows={4} defaultValue={a.suggestions_ar?.join("\n")} />
          <TextField name="suggestions_en" label={t.suggestionsEn} hint={t.suggestionsHint} dir="ltr" rows={4} defaultValue={a.suggestions_en?.join("\n")} />
        </>
      ))}
    </div>
  );
}
