"use client";

import { useState, useTransition } from "react";
import { X } from "lucide-react";
import { account } from "@/lib/i18n/account";
import type { Locale } from "@/lib/i18n";
import { removeFromWishlist } from "@/server/wishlist";
import { Button } from "../ui/button";

export function WishlistRemove({ locale, productId, label, disabled }: { locale: Locale; productId: string; label: string; disabled: boolean }) {
  const t = account[locale];
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const remove = () => start(async () => {
    const r = await removeFromWishlist(productId).catch(() => null);
    setError(r?.ok ? null : t.errors[r?.error ?? "failed"]);
  });

  return (
    <>
      <Button variant="quiet" onClick={remove} disabled={disabled || pending} aria-busy={pending} aria-label={label} className="-ms-3 mt-2 self-start px-3">
        <X aria-hidden />
        {pending ? t.wishlist.removing : t.wishlist.remove}
      </Button>
      {error && <p role="alert" className="text-destructive">{error}</p>}
    </>
  );
}
