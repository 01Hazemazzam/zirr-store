import { cn } from "@/lib/cn";

/**
 * A table from 768px up. On phones each row becomes a small two column block, so nothing scrolls sideways.
 * A cell shows its `label` on phones; `wide` cells take the whole row.
 */
export function Table({ className, ...props }: React.ComponentProps<"table">) {
  return <table className={cn("w-full text-[0.95rem] max-md:block", className)} {...props} />;
}
export function Head({ children }: { children: React.ReactNode }) {
  return <thead className="max-md:hidden"><tr className="border-b bg-white text-sm text-muted-foreground">{children}</tr></thead>;
}
export function Th({ className, ...props }: React.ComponentProps<"th">) {
  return <th scope="col" className={cn("px-3 py-2.5 text-start font-medium first:ps-4 last:pe-4 md:first:ps-5 md:last:pe-5", className)} {...props} />;
}
export function Body({ children }: { children: React.ReactNode }) {
  return <tbody className="max-md:block">{children}</tbody>;
}
export function Tr({ className, ...props }: React.ComponentProps<"tr">) {
  return <tr className={cn("border-b last:border-b-0 hover:bg-muted/60 max-md:grid max-md:grid-cols-2 max-md:gap-x-3 max-md:gap-y-1.5 max-md:px-4 max-md:py-3", className)} {...props} />;
}
export function Td({ label, wide, end, className, children, ...props }: React.ComponentProps<"td"> & { label?: string; wide?: boolean; end?: boolean }) {
  return (
    <td className={cn("min-w-0 align-middle md:px-3 md:py-2.5 md:first:ps-5 md:last:pe-5 max-md:block", wide && "max-md:col-span-2", end && "max-md:justify-self-end max-md:text-end", className)} {...props}>
      {label && <span className="block text-xs text-muted-foreground md:hidden">{label}</span>}
      {children}
    </td>
  );
}
