"use client";

import { useState } from "react";
import type { Locale } from "@/lib/i18n";
import { productsText } from "@/lib/i18n/admin";
import { createProduct, saveBasics, saveVersion } from "@/server/admin/products";
import { ActionForm } from "./action-form";
import { Check, Field, SelectField, TextField } from "./fields";

type Category = { id: string; name: string };

export type VersionValues = { sku: string; name_ar: string; name_en: string; price: number; compare_at_price: number | null; cost: number | null; sort: number; is_active: boolean };

function VersionFields({ locale, v }: { locale: Locale; v?: VersionValues }) {
  const t = productsText[locale];
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <Field name="sku" label={t.sku} dir="ltr" spellCheck={false} maxLength={40} defaultValue={v?.sku} />
      <Field name="variant_ar" label={t.versionAr} dir="rtl" maxLength={80} defaultValue={v?.name_ar} />
      <Field name="variant_en" label={t.versionEn} dir="ltr" maxLength={80} defaultValue={v?.name_en} />
      <Field name="price" label={t.priceField} inputMode="decimal" defaultValue={v?.price} />
      <Field name="compare_at_price" label={t.compare} hint={t.compareHint} inputMode="decimal" defaultValue={v?.compare_at_price ?? ""} />
      <Field name="cost" label={t.cost} hint={t.costHint} inputMode="decimal" defaultValue={v?.cost ?? ""} />
    </div>
  );
}

export function NewProductForm({ locale, categories, readOnly }: { locale: Locale; categories: Category[]; readOnly: boolean }) {
  const t = productsText[locale];
  const [slug, setSlug] = useState("");
  const [typed, setTyped] = useState(false);
  const fromName = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
  return (
    <ActionForm locale={locale} readOnly={readOnly} submit={t.create} action={createProduct.bind(null, locale)} bodyClassName="gap-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="name_ar" label={t.nameAr} dir="rtl" maxLength={160} />
        <Field name="name_en" label={t.nameEn} dir="ltr" maxLength={160} onChange={(e) => { if (!typed) setSlug(fromName(e.target.value)); }} />
        <Field name="slug" label={t.slug} hint={t.slugHint} dir="ltr" spellCheck={false} maxLength={80} value={slug} onChange={(e) => { setTyped(true); setSlug(e.target.value); }} />
        <SelectField name="category_id" label={t.category} defaultValue="">
          <option value="" disabled>{t.choose}</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </SelectField>
      </div>
      <div className="border-t pt-5">
        <h2 className="text-lg font-semibold">{t.firstVersion}</h2>
        <p className="mb-3 text-sm text-muted-foreground">{t.versionHint}</p>
        <VersionFields locale={locale} />
      </div>
    </ActionForm>
  );
}

type Basics = { name_ar: string; name_en: string; category_id: string; tagline_ar: string; tagline_en: string; description_ar: string; description_en: string; is_active: boolean; is_featured: boolean };

export function BasicsForm({ locale, id, product: p, categories, readOnly, save }: { locale: Locale; id: string; product: Basics; categories: Category[]; readOnly: boolean; save: string }) {
  const t = productsText[locale];
  return (
    <ActionForm locale={locale} readOnly={readOnly} submit={save} action={saveBasics.bind(null, id)}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="name_ar" label={t.nameAr} dir="rtl" maxLength={160} defaultValue={p.name_ar} />
        <Field name="name_en" label={t.nameEn} dir="ltr" maxLength={160} defaultValue={p.name_en} />
        <SelectField name="category_id" label={t.category} defaultValue={p.category_id}>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </SelectField>
        <div className="hidden sm:block" />
        <Field name="tagline_ar" label={t.taglineAr} dir="rtl" maxLength={200} defaultValue={p.tagline_ar} />
        <Field name="tagline_en" label={t.taglineEn} dir="ltr" maxLength={200} defaultValue={p.tagline_en} />
        <TextField name="description_ar" label={t.descriptionAr} dir="rtl" rows={5} maxLength={4000} defaultValue={p.description_ar} />
        <TextField name="description_en" label={t.descriptionEn} dir="ltr" rows={5} maxLength={4000} defaultValue={p.description_en} />
      </div>
      <div className="flex flex-wrap gap-x-8">
        <Check name="is_active" label={t.visibleField} defaultChecked={p.is_active} />
        <Check name="is_featured" label={t.featuredField} defaultChecked={p.is_featured} />
      </div>
    </ActionForm>
  );
}

export function VersionForm({ locale, productId, variantId, version, readOnly }: { locale: Locale; productId: string; variantId: string | null; version?: VersionValues; readOnly: boolean }) {
  const t = productsText[locale];
  return (
    <ActionForm locale={locale} readOnly={readOnly} reset={!variantId} submit={variantId ? t.saveVersion : t.addVersion} variant={variantId ? "primary" : "secondary"} action={saveVersion.bind(null, productId, variantId)}>
      <VersionFields locale={locale} v={version} />
      {variantId && (
        <div className="flex flex-wrap items-end gap-x-8 gap-y-2">
          <Field name="sort" label={t.order} inputMode="numeric" defaultValue={version?.sort} className="w-28" />
          <Check name="is_active" label={t.versionVisible} defaultChecked={version?.is_active} />
        </div>
      )}
    </ActionForm>
  );
}
