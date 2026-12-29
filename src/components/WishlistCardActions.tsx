"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShoppingBag, Trash2 } from "lucide-react";

export function WishlistCardActions({
  bookId,
  firstSellableEditionId,
}: {
  bookId: string;
  firstSellableEditionId: string | null;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function moveToCart() {
    if (!firstSellableEditionId) return;
    setBusy(true);
    await fetch("/api/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ editionId: firstSellableEditionId, quantity: 1 }),
    });
    await fetch("/api/wishlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookId }),
    });
    setBusy(false);
    window.dispatchEvent(new Event("gulzar:counts-changed"));
    router.push("/cart");
  }

  async function remove() {
    setBusy(true);
    await fetch("/api/wishlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookId }),
    });
    setBusy(false);
    window.dispatchEvent(new Event("gulzar:counts-changed"));
    router.refresh();
  }

  return (
    <div className="flex items-center gap-2 pt-2">
      {firstSellableEditionId && (
        <button
          type="button"
          disabled={busy}
          onClick={moveToCart}
          className="clay-btn-primary flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold"
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          Move to Cart
        </button>
      )}
      <button
        type="button"
        disabled={busy}
        onClick={remove}
        aria-label="Remove from wishlist"
        className="clay-pill p-2 text-[#D91B5C] hover:bg-rose-50"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  );
}
