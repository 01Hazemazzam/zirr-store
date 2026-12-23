/** Sign-in, sign-up and reset share one layout: what this is on one side, the form on the other. */
export function AccessShell({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  return (
    <div className="wrap grid items-start gap-10 pb-24 pt-28 md:pb-32 md:pt-36 lg:grid-cols-2 lg:gap-20">
      <div>
        <h1 className="text-4xl font-semibold leading-tight md:text-6xl md:leading-tight">{title}</h1>
        <p className="mt-4 max-w-md text-lg leading-relaxed text-muted-foreground">{intro}</p>
      </div>
      <div className="min-w-0 rounded-2xl bg-muted p-5 md:p-10">{children}</div>
    </div>
  );
}

export const textLink = "inline-flex min-h-11 items-center text-sea underline underline-offset-4";
