"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatMoney, formatEditionLabel } from "@/lib/format";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Trash2,
  Truck,
} from "lucide-react";

interface CartItemRow {
  id: string;
  quantity: number;
  edition_id: string;
  editions: {
    id: string;
    format: string;
    price_minor: number;
    currency: string;
    books: {
      id: string;
      title: string;
      slug: string;
      book_media?: Array<{
        media_role: string;
        media_assets?: { object_key: string } | null;
      }>;
    } | null;
  } | null;
}

export default function CartPage() {
  const [items, setItems] = useState<CartItemRow[]>([]);
  const [loading, setLoading] = useState(true);

  async function loadCart() {
    setLoading(true);
    const res = await fetch("/api/cart", { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      setItems(json.items ?? []);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadCart();
  }, []);

  async function updateQty(itemId: string, nextQty: number) {
    const prev = items;
    if (nextQty <= 0) {
      setItems((curr) => curr.filter((it) => it.id !== itemId));
    } else {
      setItems((curr) =>
        curr.map((it) => (it.id === itemId ? { ...it, quantity: nextQty } : it))
      );
    }

    const res = await fetch("/api/cart", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemId, quantity: nextQty }),
    });
    if (!res.ok) {
      setItems(prev);
      return;
    }
    window.dispatchEvent(new Event("gulzar:counts-changed"));
  }

  async function removeItem(itemId: string) {
    const prev = items;
    setItems((curr) => curr.filter((it) => it.id !== itemId));

    const res = await fetch(`/api/cart?itemId=${itemId}`, { method: "DELETE" });
    if (!res.ok) {
      setItems(prev);
      return;
    }
    window.dispatchEvent(new Event("gulzar:counts-changed"));
  }

  const totalCount = items.reduce((sum, it) => sum + it.quantity, 0);
  const subtotal = items.reduce(
    (sum, it) => sum + (it.editions?.price_minor ?? 0) * it.quantity,
    0
  );
  const currency = items[0]?.editions?.currency ?? "PKR";

  return (
    <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0A66A6]">
            <Sparkles className="w-3.5 h-3.5" />
            Gulzar Books Bag
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#141414] mt-0.5">
            Shopping Cart
          </h1>
        </div>
        <Link
          href="/books"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A66A6] hover:underline self-start sm:self-auto"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Continue Browsing Books
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-4">
            {[1, 2].map((n) => (
              <div key={n} className="clay-surface p-6 h-28 animate-pulse bg-slate-100/70" />
            ))}
          </div>
          <div className="lg:col-span-4 clay-surface p-6 h-60 animate-pulse bg-slate-100/70" />
        </div>
      ) : items.length === 0 ? (
        <div className="clay-surface p-14 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-sky-50 text-[#0A66A6] flex items-center justify-center mx-auto">
            <ShoppingBag className="w-7 h-7" />
          </div>
          <h2 className="font-serif text-2xl font-semibold text-zinc-900">Your cart is empty</h2>
          <p className="text-sm text-zinc-500 max-w-md mx-auto">
            Discover print books, eBooks, and library editions across our catalog.
          </p>
          <Link
            href="/books"
            className="inline-flex items-center gap-2 px-6 py-3 clay-btn-primary text-sm font-semibold"
          >
            Browse Books
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Cart Items */}
          <div className="lg:col-span-8 space-y-4">
            {items.map((it) => {
              const book = it.editions?.books;
              const coverEntry =
                book?.book_media?.find((m) => m.media_role === "cover") ??
                book?.book_media?.[0];
              const coverUrl = coverEntry?.media_assets?.object_key
                ? `/api/media/${coverEntry.media_assets.object_key}`
                : null;
              const unitPrice = it.editions?.price_minor ?? 0;
              const lineTotal = unitPrice * it.quantity;
              const cur = it.editions?.currency ?? currency;

              return (
                <div
                  key={it.id}
                  className="clay-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <Link
                      href={`/books/${book?.slug ?? ""}`}
                      className="w-16 h-24 rounded-xl overflow-hidden bg-slate-100 shrink-0 shadow-xs flex items-center justify-center"
                    >
                      {coverUrl ? (
                        <img
                          src={coverUrl}
                          alt={book?.title ?? "Book"}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <BookOpen className="w-5 h-5 text-[#0A66A6]" />
                      )}
                    </Link>

                    <div className="min-w-0 space-y-1">
                      <Link
                        href={`/books/${book?.slug ?? ""}`}
                        className="font-serif font-semibold text-lg text-zinc-900 hover:text-[#0A66A6] transition-colors line-clamp-1"
                      >
                        {book?.title ?? "Book"}
                      </Link>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                        <span className="px-2.5 py-0.5 rounded-full bg-sky-50 text-[#0A66A6] font-semibold">
                          {formatEditionLabel(it.editions?.format ?? "")}
                        </span>
                        <span>{formatMoney(unitPrice, cur)} each</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                    <div className="flex items-center clay-pill p-1">
                      <button
                        type="button"
                        onClick={() => updateQty(it.id, it.quantity - 1)}
                        aria-label="Decrease quantity"
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-700 hover:bg-white transition"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-9 text-center text-sm font-bold text-zinc-900">
                        {it.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(it.id, it.quantity + 1)}
                        aria-label="Increase quantity"
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-700 hover:bg-white transition"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-right min-w-[90px]">
                      <div className="font-bold text-base text-[#0A66A6]">
                        {formatMoney(lineTotal, cur)}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(it.id)}
                      aria-label="Remove item"
                      className="clay-pill p-2.5 text-[#D91B5C] hover:bg-rose-50 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right: Order Summary */}
          <div className="lg:col-span-4 clay-surface p-6 space-y-5 lg:sticky lg:top-24">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <h2 className="font-serif text-xl font-semibold text-zinc-900">Order Summary</h2>
              <span className="px-2.5 py-1 rounded-full bg-sky-50 text-[#0A66A6] text-xs font-bold">
                {totalCount} {totalCount === 1 ? "item" : "items"}
              </span>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between text-zinc-600">
                <span>Subtotal</span>
                <span className="font-semibold text-zinc-900">
                  {formatMoney(subtotal, currency)}
                </span>
              </div>
              <div className="flex justify-between text-zinc-600">
                <span>Quetta Pickup</span>
                <span className="font-semibold text-[#65A30D]">Free</span>
              </div>
              <div className="flex justify-between text-zinc-600">
                <span>Shipping</span>
                <span className="text-xs text-zinc-500">Calculated at checkout</span>
              </div>
            </div>

            <div className="border-t border-zinc-100 pt-4 flex items-center justify-between">
              <span className="font-semibold text-zinc-900">Estimated Total</span>
              <span className="text-2xl font-bold text-[#0A66A6]">
                {formatMoney(subtotal, currency)}
              </span>
            </div>

            <Link
              href="/checkout"
              className="clay-btn-primary w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold"
            >
              Proceed to Checkout
              <ArrowRight className="w-4 h-4" />
            </Link>

            <div className="space-y-2 pt-2 border-t border-zinc-100 text-xs text-zinc-500">
              <div className="flex items-center gap-2">
                <Store className="w-4 h-4 text-[#65A30D] shrink-0" />
                <span>Free pickup at Shahid Muntazari Library, Quetta</span>
              </div>
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#0A66A6] shrink-0" />
                <span>Fast Quetta home delivery &amp; bank transfer/COD</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#D91B5C] shrink-0" />
                <span>Verified PDF receipts &amp; instant eBook access</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
