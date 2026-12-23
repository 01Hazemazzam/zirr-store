"use client";

import { form as dict } from "@/lib/i18n/admin";
import { cn } from "@/lib/cn";
import { Input, Select, Textarea } from "@/components/ui/input";
import { useAdminForm } from "./action-form";

type Common = { name: string; label: string; hint?: string; className?: string };

function useField(name: string, hint?: string) {
  const { id, locale, errors } = useAdminForm();
  const fid = `${id}-${name}`;
  const error = errors[name] ? dict[locale][errors[name]] : null;
  return { fid, error, props: { id: fid, name, "aria-invalid": error ? true : undefined, "aria-describedby": error ? `${fid}-error` : hint ? `${fid}-hint` : undefined } as const };
}

function Wrap({ label, hint, className, f, children }: Common & { f: ReturnType<typeof useField>; children: React.ReactNode }) {
  return (
    <div className={cn("min-w-0", className)}>
      <label htmlFor={f.fid} className="mb-1 block text-sm font-medium">{label}</label>
      {children}
      {hint && !f.error && <p id={`${f.fid}-hint`} className="mt-1 text-sm text-muted-foreground">{hint}</p>}
      {f.error && <p id={`${f.fid}-error`} className="mt-1 text-sm text-destructive">{f.error}</p>}
    </div>
  );
}

export function Field({ name, label, hint, className, ...props }: Common & Omit<React.ComponentProps<"input">, "name" | "className">) {
  const f = useField(name, hint);
  return <Wrap name={name} label={label} hint={hint} className={className} f={f}><Input autoComplete="off" {...props} {...f.props} /></Wrap>;
}

export function TextField({ name, label, hint, className, ...props }: Common & Omit<React.ComponentProps<"textarea">, "name" | "className">) {
  const f = useField(name, hint);
  return <Wrap name={name} label={label} hint={hint} className={className} f={f}><Textarea {...props} {...f.props} /></Wrap>;
}

export function SelectField({ name, label, hint, className, children, ...props }: Common & Omit<React.ComponentProps<"select">, "name" | "className">) {
  const f = useField(name, hint);
  return <Wrap name={name} label={label} hint={hint} className={className} f={f}><Select {...props} {...f.props}>{children}</Select></Wrap>;
}

export function Check({ name, label, hint, className, value, ...props }: Common & Omit<React.ComponentProps<"input">, "name" | "className" | "type">) {
  const f = useField(name, hint);
  return (
    <div className={cn("min-w-0", className)}>
      <label className="flex min-h-11 items-center gap-2.5">
        <input type="checkbox" value={value} className="size-5 shrink-0 accent-(--sea)" {...props} {...f.props} id={value ? `${f.fid}-${value}` : f.fid} />
        <span>{label}</span>
      </label>
      {hint && !f.error && <p id={`${f.fid}-hint`} className="text-sm text-muted-foreground">{hint}</p>}
      {f.error && <p id={`${f.fid}-error`} className="text-sm text-destructive">{f.error}</p>}
    </div>
  );
}

export function RadioSet({ name, legend, options, defaultValue }: { name: string; legend: string; options: { value: string; label: string }[]; defaultValue?: string }) {
  const f = useField(name);
  return (
    <fieldset aria-describedby={f.error ? `${f.fid}-error` : undefined}>
      <legend className="mb-1 text-sm font-medium">{legend}</legend>
      {options.map((o) => (
        <label key={o.value} className="flex min-h-11 items-center gap-2.5">
          <input type="radio" name={name} value={o.value} defaultChecked={o.value === defaultValue} data-invalid={f.error ? true : undefined} className="size-5 shrink-0 accent-(--sea)" />
          <span>{o.label}</span>
        </label>
      ))}
      {f.error && <p id={`${f.fid}-error`} className="text-sm text-destructive">{f.error}</p>}
    </fieldset>
  );
}
