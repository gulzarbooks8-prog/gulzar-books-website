"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatMoney, formatEditionLabel } from "@/lib/format";
import {
  ShoppingBag,
  Heart,
  BookMarked,
  Check,
  AlertCircle,
  Zap,
  Truck,
  Store,
  ShieldCheck,
} from "lucide-react";

export interface EditionOption {
  id: string;
  format: string;
  title_suffix: string | null;
  isbn: string | null;
  price_minor: number;
  currency: string;
  is_sellable: boolean;
  is_lendable: boolean;
  availableStock: number;
  availableCopies: number;
}

export function BookDetailClient({
  bookId,
  editions,
  initialWishlisted,
  synopsis,
  details,
}: {
  bookId: string;
  editions: EditionOption[];
  initialWishlisted: boolean;
  synopsis: string | null;
  details: {
    language: string;
    publisher: string;
    year: string | number;
    pages: string | number;
  };
}) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState(editions[0]?.id ?? "");
  const [quantity, setQuantity] = useState(1);
  const [wishlisted, setWishlisted] = useState(initialWishlisted);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const selected = editions.find((e) => e.id === selectedId) ?? editions[0];
  if (!selected) return null;

  const isDigital = selected.format === "ebook_pdf" || selected.format === "ebook_epub";
  const isLending = selected.format === "lending_copy" || selected.is_lendable;
  const inStock = isDigital || (selected.is_sellable && selected.availableStock > 0);
  const maxQty = isDigital ? 1 : Math.max(1, selected.availableStock);

  async function addToCart(goToCheckout = false) {
    setBusy(true);
    setStatusMsg(null);
    setErrorMsg(null);
    const res = await fetch("/api/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ editionId: selected.id, quantity }),
    });
    setBusy(false);
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      setErrorMsg(json.error || "Could not add to cart");
      return;
    }
    if (goToCheckout) {
      window.dispatchEvent(new Event("gulzar:counts-changed"));
      router.push("/checkout");
      return;
    }
    window.dispatchEvent(new Event("gulzar:counts-changed"));
    setStatusMsg("Added to your cart!");
    router.refresh();
  }

  async function requestLoan() {
    setBusy(true);
    setStatusMsg(null);
    setErrorMsg(null);
    const res = await fetch("/api/reservations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ editionId: selected.id }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      setErrorMsg(json.error || "Could not reserve copy");
      return;
    }
    setStatusMsg("Library reservation created! View status in My Reservations.");
  }

  async function toggleWishlist() {
    const res = await fetch("/api/wishlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookId }),
    });
    if (res.status === 401) {
      router.push("/login");
      return;
    }
    const json = await res.json();
    if (res.ok) {
      setWishlisted(Boolean(json.saved));
      window.dispatchEvent(new Event("gulzar:counts-changed"));
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Center: Editions, Synopsis, Specifications */}
      <div className="lg:col-span-7 space-y-6">
        <div className="space-y-2.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Choose Format &amp; Edition
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {editions.map((ed) => {
              const active = ed.id === selected.id;
              return (
                <button
                  key={ed.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(ed.id);
                    setQuantity(1);
                    setStatusMsg(null);
                    setErrorMsg(null);
                  }}
                  className={`clay-card p-4 text-left transition ${
                    active
                      ? "border-[#0095D9] ring-2 ring-[#0095D9]/30 bg-sky-50/40"
                      : "hover:border-zinc-300"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#141414]">
                      {formatEditionLabel(ed.format)}
                    </span>
                    <span className="text-sm font-bold text-[#0A66A6]">
                      {ed.is_lendable ? "Loan" : formatMoney(ed.price_minor, ed.currency)}
                    </span>
                  </div>
                  <div className="text-xs text-zinc-500 mt-1">
                    {ed.is_lendable
                      ? `${ed.availableCopies} copy available to borrow`
                      : ed.format.startsWith("ebook")
                        ? "Instant digital access"
                        : `${ed.availableStock} in stock`}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {synopsis && (
          <div className="clay-surface p-6 space-y-2">
            <h2 className="font-serif text-xl font-semibold text-[#141414]">About this book</h2>
            <p className="text-sm text-zinc-700 leading-relaxed whitespace-pre-wrap">{synopsis}</p>
          </div>
        )}

        <div className="clay-surface p-6">
          <h2 className="font-serif text-lg font-semibold text-[#141414] mb-4">Book Specifications</h2>
          <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
            <div className="clay-card p-3">
              <dt className="text-zinc-500">ISBN</dt>
              <dd className="font-mono font-semibold text-[#141414] mt-0.5">{selected.isbn || "—"}</dd>
            </div>
            <div className="clay-card p-3">
              <dt className="text-zinc-500">Language</dt>
              <dd className="font-semibold text-[#141414] uppercase mt-0.5">{details.language}</dd>
            </div>
            <div className="clay-card p-3">
              <dt className="text-zinc-500">Publisher</dt>
              <dd className="font-semibold text-[#141414] mt-0.5">{details.publisher}</dd>
            </div>
            <div className="clay-card p-3">
              <dt className="text-zinc-500">Publication Year</dt>
              <dd className="font-semibold text-[#141414] mt-0.5">{details.year}</dd>
            </div>
            <div className="clay-card p-3">
              <dt className="text-zinc-500">Pages</dt>
              <dd className="font-semibold text-[#141414] mt-0.5">{details.pages}</dd>
            </div>
            <div className="clay-card p-3">
              <dt className="text-zinc-500">Format</dt>
              <dd className="font-semibold text-[#0A66A6] mt-0.5">{formatEditionLabel(selected.format)}</dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Right: Compact Claymorphism Buy / Action Box */}
      <div className="lg:col-span-5">
        <div className="clay-surface p-6 space-y-5 sticky top-24">
          <div className="flex items-baseline justify-between border-b border-zinc-100 pb-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                {formatEditionLabel(selected.format)}
              </div>
              <div className="text-3xl font-bold text-[#0A66A6] mt-1">
                {isLending ? "Library Loan" : formatMoney(selected.price_minor, selected.currency)}
              </div>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold ${
                isLending
                  ? selected.availableCopies > 0
                    ? "bg-lime-50 text-[#4D7C0F]"
                    : "bg-amber-50 text-amber-700"
                  : inStock
                    ? "bg-lime-50 text-[#4D7C0F]"
                    : "bg-rose-50 text-[#D91B5C]"
              }`}
            >
              {isLending
                ? selected.availableCopies > 0
                  ? `${selected.availableCopies} Available`
                  : "Join Queue"
                : inStock
                  ? isDigital
                    ? "Instant Access"
                    : `${selected.availableStock} In Stock`
                  : "Out of Stock"}
            </span>
          </div>

          {selected.is_sellable && !isDigital && inStock && (
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-zinc-700">Quantity</span>
              <div className="clay-pill inline-flex items-center px-1 py-0.5">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-3 py-1 text-sm font-semibold hover:text-[#0A66A6]"
                >
                  −
                </button>
                <span className="px-3 text-sm font-bold">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                  className="px-3 py-1 text-sm font-semibold hover:text-[#0A66A6]"
                >
                  +
                </button>
              </div>
            </div>
          )}

          <div className="space-y-2.5">
            {selected.is_sellable && (
              <>
                <button
                  type="button"
                  disabled={busy || !inStock}
                  onClick={() => addToCart(false)}
                  className="clay-btn-primary w-full inline-flex items-center justify-center gap-2 py-3 px-5 font-semibold text-sm disabled:opacity-50"
                >
                  <ShoppingBag className="w-4 h-4" />
                  {inStock ? `Add to Cart · ${formatMoney(selected.price_minor * quantity, selected.currency)}` : "Out of Stock"}
                </button>
                {inStock && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => addToCart(true)}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-full border border-[#0A66A6]/30 bg-sky-50/60 hover:bg-sky-100/70 text-[#0A66A6] font-semibold text-sm transition"
                  >
                    <Zap className="w-4 h-4" />
                    Buy Now
                  </button>
                )}
              </>
            )}

            {isLending && (
              <button
                type="button"
                disabled={busy}
                onClick={requestLoan}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-full bg-[#65A30D] hover:bg-[#4D7C0F] text-white font-semibold text-sm shadow-sm disabled:opacity-50 transition"
              >
                <BookMarked className="w-4 h-4" />
                {selected.availableCopies > 0 ? "Reserve Library Copy" : "Join Lending Queue"}
              </button>
            )}

            <button
              type="button"
              onClick={toggleWishlist}
              className={`clay-pill w-full inline-flex items-center justify-center gap-2 py-2.5 px-5 text-xs font-semibold transition ${
                wishlisted ? "text-[#D91B5C] bg-rose-50/70 border-rose-200" : "text-zinc-700 hover:text-[#D91B5C]"
              }`}
            >
              <Heart className={`w-4 h-4 ${wishlisted ? "fill-current" : ""}`} />
              {wishlisted ? "Saved in Wishlist" : "Add to Wishlist"}
            </button>
          </div>

          {statusMsg && (
            <div className="p-3 rounded-2xl bg-lime-50 border border-lime-200 text-[#4D7C0F] text-xs font-medium flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              <span>{statusMsg}</span>
            </div>
          )}
          {errorMsg && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-[#D91B5C] text-xs font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="pt-3 border-t border-zinc-100 space-y-2 text-xs text-zinc-600">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#0095D9] shrink-0" />
              <span>Fast home delivery or tracked shipping</span>
            </div>
            <div className="flex items-center gap-2">
              <Store className="w-4 h-4 text-[#F15A24] shrink-0" />
              <span>Free in-store pickup at Gulzar Books desk</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#65A30D] shrink-0" />
              <span>Official PDF invoice &amp; verified access</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
