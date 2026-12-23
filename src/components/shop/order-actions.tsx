"use client";

import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { shop } from "@/lib/i18n/shop";
import { Button } from "../ui/button";
import { useCart } from "./cart-provider";

/** Copies the private link, and resets the cart number that checkout just emptied. */
export function OrderActions({ locale }: { locale: Locale }) {
  const t = shop[locale].order;
  const { refresh } = useCart();
  const [copied, setCopied] = useState(false);
  useEffect(() => { void refresh(); }, [refresh]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
    } catch {
      // Clipboard blocked: the address bar still has the link.
    }
  };
  return (
    <Button variant="secondary" onClick={copy} className="mt-4">
      {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
      <span aria-live="polite">{copied ? t.copied : t.copy}</span>
    </Button>
  );
}
