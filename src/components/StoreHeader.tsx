"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, Search, ShoppingBag, User, BookOpen, X } from "lucide-react";
import { LiveSearchBar } from "@/components/LiveSearchBar";

interface HeaderUser {
  id: string;
  email: string;
  fullName: string;
  avatarAssetId: string | null;
}

export function StoreHeader() {
  const pathname = usePathname();
  const [me, setMe] = useState<HeaderUser | null>(null);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [cartCount, setCartCount] = useState(0);
  const [swallowCart, setSwallowCart] = useState(false);
  const [swallowWish, setSwallowWish] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const loadHeaderState = useCallback(() => {
    fetch("/api/account/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { user: null, wishlistCount: 0, cartCount: 0 }))
      .then((json) => {
        setMe(json.user ?? null);
        setWishlistCount(Number(json.wishlistCount ?? 0));
        setCartCount(Number(json.cartCount ?? 0));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadHeaderState();
    setMobileSearchOpen(false);
  }, [pathname, loadHeaderState]);

  useEffect(() => {
    const handler = () => loadHeaderState();
    const onSwallowCart = () => {
      setSwallowCart(true);
      setTimeout(() => setSwallowCart(false), 680);
    };
    const onSwallowWish = () => {
      setSwallowWish(true);
      setTimeout(() => setSwallowWish(false), 680);
    };
    const onOptimisticDelta = (e: Event) => {
      const detail = (e as CustomEvent<{ cartDelta?: number; wishlistDelta?: number }>).detail;
      if (detail?.cartDelta) setCartCount((c) => Math.max(0, c + detail.cartDelta!));
      if (detail?.wishlistDelta) setWishlistCount((w) => Math.max(0, w + detail.wishlistDelta!));
    };
    window.addEventListener("gulzar:counts-changed", handler);
    window.addEventListener("gulzar:optimistic-delta", onOptimisticDelta);
    window.addEventListener("gulzar:swallow-cart", onSwallowCart);
    window.addEventListener("gulzar:swallow-wish", onSwallowWish);
    return () => {
      window.removeEventListener("gulzar:counts-changed", handler);
      window.removeEventListener("gulzar:optimistic-delta", onOptimisticDelta);
      window.removeEventListener("gulzar:swallow-cart", onSwallowCart);
      window.removeEventListener("gulzar:swallow-wish", onSwallowWish);
    };
  }, [loadHeaderState]);

  const initials = me?.fullName
    ? me.fullName
        .split(" ")
        .map((s) => s[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "U";

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-zinc-200/80">
      <div className="h-1 w-full bg-gradient-to-r from-[#FBB03B] via-[#7AC143] via-[#00AEEF] via-[#D91B5C] to-[#F15A24]" />
      <div className="w-full max-w-[1600px] mx-auto px-3.5 sm:px-8 lg:px-12 h-14 md:h-18 flex items-center justify-between gap-3 md:gap-4">
        <Link href="/" className="shrink-0 flex items-center gap-2 md:gap-3">
          <img
            src="/gulzar-mark.png"
            alt="Gulzar Books"
            className="h-8 md:h-10 w-auto mix-blend-multiply"
          />
          <div className="leading-none">
            <div className="font-serif text-lg md:text-2xl font-semibold tracking-tight text-[#141414]">
              Gulzar
            </div>
            <div className="text-[8px] md:text-[9px] font-semibold tracking-[0.28em] text-[#0A66A6] uppercase text-center mt-0.5">
              BOOKS
            </div>
          </div>
        </Link>

        {/* Live Instant Search */}
        <LiveSearchBar className="hidden md:block flex-1 max-w-xl" />

        {/* Desktop Navigation */}
        <nav className="hidden xl:flex items-center gap-6 text-sm font-semibold text-[#141414]">
          <Link href="/books" className="hover:text-[#0095D9] transition">
            Catalog
          </Link>
          <Link href="/offers" className="hover:text-[#D91B5C] transition">
            Offers
          </Link>
          <Link href="/news" className="hover:text-[#65A30D] transition">
            News
          </Link>
          <Link href="/events" className="hover:text-[#F15A24] transition">
            Events
          </Link>
          <Link href="/about" className="hover:text-[#0A66A6] transition">
            About
          </Link>
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <button
            type="button"
            onClick={() => setMobileSearchOpen((v) => !v)}
            aria-label="Search books"
            className={`md:hidden clay-pill p-2 inline-flex items-center justify-center transition ${
              mobileSearchOpen
                ? "bg-[#0A66A6] text-white"
                : "text-[#0A66A6] hover:bg-sky-50"
            }`}
          >
            {mobileSearchOpen ? <X className="w-4 h-4" /> : <Search className="w-4 h-4" />}
          </button>
          <Link
            id="gulzar-header-wishlist"
            href="/account/wishlist"
            aria-label="Wishlist"
            className={`relative clay-pill p-2 sm:p-2.5 text-[#D91B5C] hover:bg-rose-50 inline-flex transition-all duration-500 ease-out origin-center ${
              swallowWish
                ? "scale-150 ring-4 ring-rose-300/75 bg-rose-100 shadow-2xl"
                : "scale-100"
            }`}
          >
            <Heart className={`w-4 h-4 ${wishlistCount > 0 ? "fill-[#D91B5C]" : ""}`} />
            {wishlistCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#D91B5C] text-white text-[10px] font-bold flex items-center justify-center shadow-xs">
                {wishlistCount}
              </span>
            )}
          </Link>
          <Link
            href="/account/library"
            aria-label="My Library"
            className="clay-pill p-2.5 text-[#65A30D] hover:bg-lime-50 hidden sm:inline-flex transition"
          >
            <BookOpen className="w-4 h-4" />
          </Link>
          <Link
            id="gulzar-header-cart"
            href="/cart"
            aria-label="Shopping Cart"
            className={`relative clay-pill inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 text-[#0A66A6] hover:bg-sky-50 text-sm font-semibold transition-all duration-500 ease-out origin-center ${
              swallowCart
                ? "scale-135 px-6 py-2.5 ring-4 ring-[#0095D9]/55 bg-sky-100 shadow-2xl"
                : "scale-100"
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="hidden sm:inline">Cart</span>
            {cartCount > 0 && (
              <span className="ml-0.5 min-w-[18px] sm:min-w-[20px] h-[18px] sm:h-5 px-1 sm:px-1.5 rounded-full bg-[#0A66A6] text-white text-[10px] sm:text-[11px] font-bold flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </Link>

          {me ? (
            <Link
              href="/account"
              className="clay-pill inline-flex items-center gap-2 pl-1.5 pr-3.5 py-1 hover:bg-sky-50/70 transition"
            >
              {me.avatarAssetId ? (
                <img
                  src={`/api/account/avatar?id=${me.avatarAssetId}`}
                  alt={me.fullName}
                  className="w-7 h-7 rounded-full object-cover border border-white shadow-2xs"
                />
              ) : (
                <span className="w-7 h-7 rounded-full bg-gradient-to-br from-[#0095D9] via-[#0A66A6] to-[#D91B5C] text-white text-[11px] font-bold flex items-center justify-center">
                  {initials}
                </span>
              )}
              <span className="hidden sm:inline text-xs font-semibold text-[#141414] max-w-[120px] truncate">
                {me.fullName}
              </span>
            </Link>
          ) : (
            <Link
              href="/login"
              aria-label="Sign In"
              className="clay-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold"
            >
              <User className="w-4 h-4" />
              <span className="hidden sm:inline">Sign In</span>
            </Link>
          )}
        </div>
      </div>

      {/* Expandable Mobile Search Bar (opens on magnifying glass tap) */}
      {mobileSearchOpen && (
        <div className="md:hidden px-3.5 pb-3 pt-1 border-t border-slate-100 bg-white">
          <LiveSearchBar className="w-full" />
        </div>
      )}
    </header>
  );
}
