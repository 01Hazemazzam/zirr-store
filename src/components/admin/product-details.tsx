"use client";

import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { productsText } from "@/lib/i18n/admin";
import type { Attributes, Spec } from "@/lib/catalog/types";
import { Button } from "@/components/ui/button";
import { saveAttributes, saveSpecs } from "@/server/admin/products";
import { ActionForm } from "./action-form";
import { isBoolean, isNumber, uses, type AttributeKey } from "./attributes";
import { Check, Field } from "./fields";

export function SpecsForm({ locale, id, specs, readOnly }: { locale: Locale; id: string; specs: Spec[]; readOnly: boolean }) {
  const t = productsText[locale];
  const [rows, setRows] = useState(() => specs.map((s, key) => ({ ...s, key })));
  const next = useRef(specs.length);
  const move = (i: number, step: -1 | 1) => setRows((r) => { const c = [...r]; [c[i], c[i + step]] = [c[i + step], c[i]]; return c; });
  return (
    <ActionForm locale={locale} readOnly={readOnly} submit={t.saveSpecs} action={saveSpecs.bind(null, id)}
      extra={<Button variant="secondary" disabled={readOnly || rows.length >= 30} onClick={() => setRows((r) => [...r, { key: next.current++, k_ar: "", k_en: "", v_ar: "", v_en: "" }])}><Plus aria-hidden />{t.addSpec}</Button>}>
      {rows.map((s, i) => {
        const n = t.spec.replace("{n}", String(i + 1));
        return (
          <div key={s.key} role="group" aria-label={n} className="grid grid-cols-2 gap-3 border-b pb-4 md:grid-cols-[repeat(4,minmax(0,1fr))_auto] md:items-start">
            <Field name={`specs.${i}.k_ar`} label={t.specKeyAr} dir="rtl" maxLength={60} defaultValue={s.k_ar} />
            <Field name={`specs.${i}.k_en`} label={t.specKeyEn} dir="ltr" maxLength={60} defaultValue={s.k_en} />
            <Field name={`specs.${i}.v_ar`} label={t.specValueAr} dir="rtl" maxLength={160} defaultValue={s.v_ar} />
            <Field name={`specs.${i}.v_en`} label={t.specValueEn} dir="ltr" maxLength={160} defaultValue={s.v_en} />
            <div className="col-span-2 flex justify-end md:col-span-1 md:pt-6">
              <Button variant="quiet" size="icon" aria-label={`${t.moveUp}: ${n}`} disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp aria-hidden /></Button>
              <Button variant="quiet" size="icon" aria-label={`${t.moveDown}: ${n}`} disabled={i === rows.length - 1} onClick={() => move(i, 1)}><ArrowDown aria-hidden /></Button>
              <Button variant="quiet" size="icon" aria-label={`${t.removeSpec}: ${n}`} onClick={() => setRows((r) => r.filter((x) => x.key !== s.key))}><Trash2 aria-hidden /></Button>
            </div>
          </div>
        );
      })}
    </ActionForm>
  );
}

export function AttributesForm({ locale, id, keys, attributes: a, readOnly }: { locale: Locale; id: string; keys: AttributeKey[]; attributes: Attributes; readOnly: boolean }) {
  const t = productsText[locale];
  const chosen = Array.isArray(a.uses) ? a.uses : [];
  return (
    <ActionForm locale={locale} readOnly={readOnly} submit={t.saveAttributes} action={saveAttributes.bind(null, id)}>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        {keys.filter((k) => !isBoolean(k)).map((k) => <Field key={k} name={k} label={t[k]} dir="ltr" inputMode={isNumber(k) ? "decimal" : "text"} defaultValue={a[k] === undefined ? "" : String(a[k])} />)}
      </div>
      {keys.some(isBoolean) && <div className="flex flex-wrap gap-x-8">{keys.filter(isBoolean).map((k) => <Check key={k} name={k} label={t[k]} defaultChecked={a[k] === true} />)}</div>}
      <fieldset>
        <legend className="mb-1 text-sm font-medium">{t.uses}</legend>
        <div className="grid grid-cols-2 gap-x-4 sm:grid-cols-3 lg:grid-cols-4">
          {uses.map((u) => <Check key={u} name="uses" value={u} label={t[`use_${u}`]} defaultChecked={chosen.includes(u)} />)}
        </div>
      </fieldset>
      <Field name="keywords" label={t.keywords} hint={t.keywordsHint} maxLength={400} defaultValue={typeof a.keywords === "string" ? a.keywords : ""} />
    </ActionForm>
  );
}
