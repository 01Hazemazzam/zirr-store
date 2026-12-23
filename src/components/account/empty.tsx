import Link from "next/link";
import { cn } from "@/lib/cn";
import { buttonVariants } from "../ui/button";

export function Empty({ title, text, href, action }: { title: string; text: string; href: string; action: string }) {
  return (
    <div className="mt-8 rounded-2xl bg-oak px-6 py-16 text-center md:py-24">
      <p className="text-2xl font-semibold leading-snug md:text-3xl">{title}</p>
      <p className="mx-auto mt-3 max-w-md text-lg leading-relaxed text-muted-foreground">{text}</p>
      <Link href={href} className={cn(buttonVariants({ size: "lg" }), "mt-8")}>{action}</Link>
    </div>
  );
}

export const pageTitle = "mt-10 text-4xl font-semibold leading-tight md:text-5xl md:leading-tight";
