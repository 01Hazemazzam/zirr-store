"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { form as dict, productsText, type FormError } from "@/lib/i18n/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { moveImage, removeImage, saveImageText } from "@/server/admin/products";
import { ActionForm } from "./action-form";
import { Confirm } from "./confirm";
import { Field } from "./fields";

type Picture = { id: string; path: string; alt_ar: string; alt_en: string };

export function ProductImages({ locale, productId, images, readOnly }: { locale: Locale; productId: string; images: Picture[]; readOnly: boolean }) {
  const t = productsText[locale], f = dict[locale];
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<FormError | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();

  function upload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const file = input.current?.files?.[0];
    setSaved(false);
    // Checked again on the server. This only saves a slow upload.
    const problem = !file ? "no_file" : file.size > 5 * 1024 * 1024 ? "file_size" : null;
    setError(problem);
    if (problem) return input.current?.focus();
    const data = new FormData(form);
    start(async () => {
      try {
        const r = await fetch(`/${locale}/admin/upload`, { method: "POST", body: data });
        const body = (await r.json()) as { ok: boolean; error?: FormError };
        if (!body.ok) return setError(body.error ?? "failed");
        form.reset();
        setSaved(true);
        router.refresh();
      } catch {
        setError("failed");
      }
    });
  }

  const move = (id: string, step: -1 | 1) => start(async () => { const r = await moveImage(productId, id, step); setError(r.ok ? null : r.error); });

  return (
    <div className="flex flex-col gap-4">
      {images.length === 0 && <p className="text-muted-foreground">{t.noImages}</p>}
      <ul className="flex flex-col">
        {images.map((p, i) => {
          const name = t.imageNumber.replace("{n}", String(i + 1));
          return (
            <li key={p.id} aria-label={name} className="flex flex-col gap-3 border-b pb-4 pt-4 first:pt-0 sm:flex-row sm:items-start">
              <div className="flex items-center gap-2 sm:flex-col">
                <span className="relative block size-28 shrink-0 overflow-hidden rounded-lg border bg-muted">
                  <Image src={p.path} alt={(locale === "ar" ? p.alt_ar : p.alt_en) || name} fill sizes="112px" unoptimized={p.path.startsWith("http")} className="object-cover" />
                </span>
                <div className="flex items-center">
                  <Button variant="quiet" size="icon" aria-label={`${t.moveUp}: ${name}`} disabled={readOnly || pending || i === 0} onClick={() => move(p.id, -1)}><ArrowUp aria-hidden /></Button>
                  <Button variant="quiet" size="icon" aria-label={`${t.moveDown}: ${name}`} disabled={readOnly || pending || i === images.length - 1} onClick={() => move(p.id, 1)}><ArrowDown aria-hidden /></Button>
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <p className="mb-2 text-sm font-medium">{name}{i === 0 && ` · ${t.main}`}</p>
                <ActionForm locale={locale} readOnly={readOnly} submit={t.saveAlt} variant="secondary" action={saveImageText.bind(null, p.id)}>
                  <div className="grid gap-3 md:grid-cols-2">
                    <Field name="alt_ar" label={t.altAr} dir="rtl" maxLength={200} defaultValue={p.alt_ar} />
                    <Field name="alt_en" label={t.altEn} dir="ltr" maxLength={200} defaultValue={p.alt_en} />
                  </div>
                </ActionForm>
                {/* Outside the form above: the question has a form of its own. */}
                <div className="mt-2"><Confirm locale={locale} readOnly={readOnly} trigger={t.removeImage} triggerVariant="quiet" triggerClassName="text-destructive" title={t.removeImageTitle} text={t.removeImageText} confirm={t.removeImage} action={removeImage.bind(null, p.id)} /></div>
              </div>
            </li>
          );
        })}
      </ul>
      <form method="post" encType="multipart/form-data" onSubmit={upload} noValidate>
        <fieldset disabled={readOnly || pending} className="flex min-w-0 flex-col gap-3">
          <input type="hidden" name="product" value={productId} />
          <div>
            <label htmlFor="image-file" className="mb-1 block text-sm font-medium">{t.chooseImage}</label>
            <input ref={input} id="image-file" name="file" type="file" accept="image/jpeg,image/png,image/webp,image/avif" aria-invalid={error ? true : undefined} aria-describedby="image-help" className="block min-h-11 w-full min-w-0 text-[0.95rem] file:me-3 file:min-h-11 file:cursor-pointer file:rounded-full file:border file:border-input file:bg-white file:px-4" />
            <p id="image-help" className="mt-1 text-sm text-muted-foreground">{t.imagesHint} {t.altHint}</p>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <label className="block text-sm font-medium">{t.altAr}<Input name="alt_ar" dir="rtl" maxLength={200} autoComplete="off" className="mt-1 font-normal" /></label>
            <label className="block text-sm font-medium">{t.altEn}<Input name="alt_en" dir="ltr" maxLength={200} autoComplete="off" className="mt-1 font-normal" /></label>
          </div>
        </fieldset>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <Button type="submit" disabled={readOnly || pending}>{pending ? f.saving : t.upload}</Button>
          {readOnly && <p className="text-sm text-muted-foreground">{f.readOnly}</p>}
          <p role="status" className="text-sm font-medium text-leaf empty:absolute">{saved ? f.saved : ""}</p>
          <p role="alert" className="text-sm font-medium text-destructive empty:absolute">{error ? f[error] : ""}</p>
        </div>
      </form>
    </div>
  );
}
