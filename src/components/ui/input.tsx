import { cn } from "@/lib/cn";

export const control = "w-full min-w-0 rounded-lg border border-input bg-white px-3 text-base text-foreground placeholder:text-muted-foreground aria-[invalid=true]:border-destructive disabled:bg-muted disabled:text-muted-foreground md:text-[0.95rem]";

export function Input({ className, ...props }: React.ComponentProps<"input">) {
  return <input className={cn(control, "h-11", className)} {...props} />;
}
export function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return <textarea className={cn(control, "min-h-24 py-2.5 leading-relaxed", className)} {...props} />;
}
export function Select({ className, ...props }: React.ComponentProps<"select">) {
  return <select className={cn(control, "h-11 pe-2", className)} {...props} />;
}
