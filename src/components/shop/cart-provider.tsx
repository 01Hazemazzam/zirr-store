"use client";

import { createContext, use, useCallback, useEffect, useMemo, useState } from "react";
import type { Locale } from "@/lib/i18n";

type CartState = { count: number; setCount: (n: number) => void; refresh: () => Promise<void>; locale: Locale };
const Context = createContext<CartState | null>(null);

/** Holds the number shown on the cart button. The cart itself lives in the database. */
export function CartProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const [count, setCount] = useState(0);
  const refresh = useCallback(async () => {
    try {
      const r = await fetch("/api/cart", { cache: "no-store" });
      if (r.ok) setCount(((await r.json()) as { count: number }).count);
    } catch {
      // Offline: keep the last known number.
    }
  }, []);
  useEffect(() => {
    let live = true;
    fetch("/api/cart", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((d: { count: number } | null) => { if (live && d) setCount(d.count); }).catch(() => {});
    return () => { live = false; };
  }, []);
  const value = useMemo(() => ({ count, setCount, refresh, locale }), [count, refresh, locale]);
  return <Context value={value}>{children}</Context>;
}

export function useCart() {
  const c = use(Context);
  if (!c) throw new Error("useCart needs CartProvider");
  return c;
}
