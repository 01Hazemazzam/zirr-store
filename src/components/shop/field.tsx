import { cn } from "@/lib/cn";

export const control = "w-full rounded-lg border border-input bg-white px-4 text-base transition-colors duration-200 aria-invalid:border-2 aria-invalid:border-destructive";

/** A visible label, the control, then a hint or the error. The control points at whichever is shown. */
export function Field({ id, label, extra, hint, error, className, children }: {
  id: string; label: string; extra?: string; hint?: string; error?: string; className?: string;
  children: (props: { id: string; "aria-invalid"?: boolean; "aria-describedby"?: string; className: string }) => React.ReactNode;
}) {
  const note = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block font-medium">
        {label}
        {extra && <span className="font-normal text-muted-foreground"> ({extra})</span>}
      </label>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": note, className: cn(control, "h-12") })}
      {error ? <p id={note} className="mt-1.5 text-destructive">{error}</p> : hint ? <p id={note} className="mt-1.5 text-sm text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
