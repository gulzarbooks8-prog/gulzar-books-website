"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BookMarked,
  BookOpenText,
  Calendar,
  IdCard,
  LibraryBig,
  Newspaper,
  Tag,
} from "lucide-react";
import type { BookCardData } from "@/components/BookCard";
import { BookCardAddButton, BookCardWishlistButton } from "@/components/BookCardActions";
import { formatDateLocal, formatMoney } from "@/lib/format";
import { getPublicMediaUrl } from "@/lib/r2";

interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  count: number;
  books: BookCardData[];
}

interface PostItem {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
}

interface EventItem {
  id: string;
  title: string;
  slug: string;
  venue: string | null;
  starts_at: string;
  timezone: string;
}

interface PromoItem {
  id: string;
  name: string;
  description: string | null;
}

const LOGO_CATEGORY_PALETTES = [
  {
    idle: "bg-sky-50/90 text-[#0A66A6]",
    badge: "bg-white text-[#0A66A6]",
    active:
      "bg-gradient-to-r from-[#00AEEF] to-[#0A66A6] text-white shadow-[0_6px_14px_rgba(10,102,166,0.30)]",
    activeBadge: "bg-white/25 text-white",
  },
  {
    idle: "bg-rose-50/90 text-[#D91B5C]",
    badge: "bg-white text-[#D91B5C]",
    active:
      "bg-gradient-to-r from-[#F43F5E] to-[#D91B5C] text-white shadow-[0_6px_14px_rgba(217,27,92,0.30)]",
    activeBadge: "bg-white/25 text-white",
  },
  {
    idle: "bg-lime-50/90 text-[#4D7C0F]",
    badge: "bg-white text-[#4D7C0F]",
    active:
      "bg-gradient-to-r from-[#7AC143] to-[#4D7C0F] text-white shadow-[0_6px_14px_rgba(77,124,15,0.28)]",
    activeBadge: "bg-white/25 text-white",
  },
  {
    idle: "bg-orange-50/90 text-[#F15A24]",
    badge: "bg-white text-[#F15A24]",
    active:
      "bg-gradient-to-r from-[#FB923C] to-[#F15A24] text-white shadow-[0_6px_14px_rgba(241,90,36,0.28)]",
    activeBadge: "bg-white/25 text-white",
  },
  {
    idle: "bg-amber-50/90 text-amber-700",
    badge: "bg-white text-amber-700",
    active:
      "bg-gradient-to-r from-[#FBB03B] to-[#D97706] text-white shadow-[0_6px_14px_rgba(245,158,11,0.28)]",
    activeBadge: "bg-white/25 text-white",
  },
];

/**
 * Compact rectangular portrait book card for mobile horizontal shelves:
 * Image (+ Wishlist heart overlay) -> Title -> Price -> Add to Cart button.
 */
function MobileRectBookCard({ book }: { book: BookCardData }) {
  const coverUrl = book.coverKey ? getPublicMediaUrl(book.coverKey) : null;
  const priceText =
    book.lowestPriceMinor != null
      ? formatMoney(book.lowestPriceMinor, book.currency ?? "PKR")
      : "Lending";

  return (
    <div
      style={{ width: 136, minWidth: 136, maxWidth: 136 }}
      className="snap-start shrink-0 rounded-2xl bg-white shadow-[0_6px_18px_rgba(15,23,42,0.06)] overflow-hidden flex flex-col"
    >
      <div
        style={{ width: 136, height: 184 }}
        className="relative bg-slate-100 overflow-hidden shrink-0"
      >
        <Link href={`/books/${book.slug}`} className="block w-full h-full">
          {coverUrl ? (
            <img
              src={coverUrl}
              alt={book.title}
              style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center p-2.5 text-center bg-gradient-to-br from-sky-50 via-white to-rose-50">
              <span className="font-serif font-semibold text-xs text-[#141414] line-clamp-3">
                {book.title}
              </span>
            </div>
          )}
        </Link>

        {book.is_staff_pick && (
          <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-[#D91B5C] text-white shadow-xs pointer-events-none">
            Pick
          </span>
        )}

        <BookCardWishlistButton bookId={book.id} />
      </div>

      <div className="p-2.5 flex-1 flex flex-col justify-between gap-1.5 bg-white">
        <Link href={`/books/${book.slug}`} className="block space-y-0.5">
          <h3 className="font-serif font-semibold text-[12px] leading-snug text-[#141414] line-clamp-2">
            {book.title}
          </h3>
          <div className="text-[12px] font-bold text-[#0A66A6]">{priceText}</div>
        </Link>

        {book.defaultEditionId ? (
          <div className="[&_button]:!mt-0 [&_button]:!py-1.5 [&_button]:!px-2 [&_button]:!text-[11px] [&_button]:!rounded-xl">
            <BookCardAddButton
              editionId={book.defaultEditionId}
              title={book.title}
              coverUrl={coverUrl}
              priceText={priceText}
            />
          </div>
        ) : (
          <Link
            href={`/books/${book.slug}`}
            className="w-full py-1.5 px-2 rounded-xl bg-sky-50 text-[11px] font-semibold text-[#0A66A6] inline-flex items-center justify-center"
          >
            Details
          </Link>
        )}
      </div>
    </div>
  );
}

export function MobileHomeApp({
  categories,
  allCards,
  featured,
  staffPicks,
  newArrivals,
  posts,
  events,
  promos,
}: {
  categories: CategoryItem[];
  allCards: BookCardData[];
  featured: BookCardData[];
  staffPicks: BookCardData[];
  newArrivals: BookCardData[];
  heroShowcase: BookCardData[];
  posts: PostItem[];
  events: EventItem[];
  promos: PromoItem[];
}) {
  const [selectedSlug, setSelectedSlug] = useState<string>("all");
  const categoriesWithBooks = categories.filter((c) => c.books.length > 0);
  const selectedCategory =
    selectedSlug === "all"
      ? null
      : categoriesWithBooks.find((c) => c.slug === selectedSlug) ?? null;

  return (
    <div className="md:hidden bg-[#F4F7FB] min-h-screen pb-24">
      {/* Compact Native App Header Strip + 4 Borderless Quick Action Tiles */}
      <div className="bg-white px-3.5 pt-2.5 pb-4 rounded-b-3xl shadow-[0_6px_20px_rgba(15,23,42,0.05)] space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#0A66A6]">
              Gulzar Books
            </p>
            <h1 className="font-serif text-lg font-bold text-[#141414] leading-tight">
              Discover your next read
            </h1>
          </div>
          <Link
            href="/offers"
            className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-[#D91B5C] active:scale-95 transition"
          >
            <Tag className="w-3 h-3" />
            <span>Offers</span>
          </Link>
        </div>

        {/* 4-Column Quick Action Launcher (Zero dark outlines, pure soft clay cards) */}
        <div className="grid grid-cols-4 gap-2.5">
          <Link
            href="/books"
            className="flex flex-col items-center gap-1.5 rounded-2xl bg-sky-50/70 py-2.5 px-1 shadow-[0_6px_14px_rgba(10,102,166,0.08)] active:scale-95 transition"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-gradient-to-br from-[#00AEEF] via-[#0095D9] to-[#0A66A6] text-white shadow-[0_6px_14px_rgba(10,102,166,0.32)]">
              <BookMarked className="w-5 h-5" strokeWidth={2.1} />
            </span>
            <span className="text-[11px] font-bold tracking-tight text-[#141414]">Catalog</span>
          </Link>

          <Link
            href="/account/library"
            className="flex flex-col items-center gap-1.5 rounded-2xl bg-rose-50/70 py-2.5 px-1 shadow-[0_6px_14px_rgba(217,27,92,0.08)] active:scale-95 transition"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-gradient-to-br from-[#F43F5E] via-[#EC4899] to-[#D91B5C] text-white shadow-[0_6px_14px_rgba(217,27,92,0.30)]">
              <BookOpenText className="w-5 h-5" strokeWidth={2.1} />
            </span>
            <span className="text-[11px] font-bold tracking-tight text-[#141414]">eBooks</span>
          </Link>

          <Link
            href="/account/loans"
            className="flex flex-col items-center gap-1.5 rounded-2xl bg-lime-50/70 py-2.5 px-1 shadow-[0_6px_14px_rgba(101,163,13,0.08)] active:scale-95 transition"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-gradient-to-br from-[#84CC16] via-[#65A30D] to-[#4D7C0F] text-white shadow-[0_6px_14px_rgba(77,124,15,0.28)]">
              <LibraryBig className="w-5 h-5" strokeWidth={2.1} />
            </span>
            <span className="text-[11px] font-bold tracking-tight text-[#141414]">Borrow</span>
          </Link>

          <Link
            href="/account/card"
            className="flex flex-col items-center gap-1.5 rounded-2xl bg-amber-50/70 py-2.5 px-1 shadow-[0_6px_14px_rgba(241,90,36,0.08)] active:scale-95 transition"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-gradient-to-br from-[#FBB03B] via-[#F59E0B] to-[#F15A24] text-white shadow-[0_6px_14px_rgba(241,90,36,0.30)]">
              <IdCard className="w-5 h-5" strokeWidth={2.1} />
            </span>
            <span className="text-[11px] font-bold tracking-tight text-[#141414]">Card</span>
          </Link>
        </div>
      </div>

      <div className="space-y-5 pt-4">
        {/* Interactive Logo-Colored Category Pills */}
        {categories.length > 0 && (
          <section className="space-y-2">
            <div className="px-3.5 flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Categories
              </h2>
              <Link href="/books" className="text-xs font-semibold text-[#0A66A6]">
                All ({allCards.length})
              </Link>
            </div>
            <div className="flex gap-2 overflow-x-auto px-3.5 no-scrollbar pb-1">
              <button
                type="button"
                onClick={() => setSelectedSlug("all")}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold outline-none focus:outline-none transition active:scale-95 ${
                  selectedSlug === "all"
                    ? "bg-gradient-to-r from-[#0095D9] via-[#D91B5C] to-[#F15A24] text-white shadow-[0_6px_14px_rgba(10,102,166,0.28)]"
                    : "bg-white text-[#141414] shadow-2xs"
                }`}
              >
                <span>All</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    selectedSlug === "all"
                      ? "bg-white/25 text-white"
                      : "bg-slate-100 text-[#0A66A6]"
                  }`}
                >
                  {allCards.length}
                </span>
              </button>

              {categories.map((cat, idx) => {
                const palette = LOGO_CATEGORY_PALETTES[idx % LOGO_CATEGORY_PALETTES.length];
                const isSelected = selectedSlug === cat.slug;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedSlug(isSelected ? "all" : cat.slug)}
                    className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold outline-none focus:outline-none transition active:scale-95 ${
                      isSelected ? palette.active : `${palette.idle} shadow-2xs`
                    }`}
                  >
                    <span>{cat.name}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        isSelected ? palette.activeBadge : palette.badge
                      }`}
                    >
                      {cat.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Selected Category Filtered Shelf (when a category pill is tapped) */}
        {selectedCategory && (
          <section className="space-y-2">
            <div className="flex items-center justify-between px-3.5">
              <h2 className="text-sm font-bold text-[#141414]">{selectedCategory.name}</h2>
              <Link
                href={`/categories/${selectedCategory.slug}`}
                className="text-xs font-semibold text-[#0A66A6]"
              >
                Open page →
              </Link>
            </div>
            <div className="flex gap-2.5 overflow-x-auto snap-x snap-mandatory px-3.5 no-scrollbar pb-1">
              {selectedCategory.books.map((b) => (
                <MobileRectBookCard key={`sel-${b.id}`} book={b} />
              ))}
            </div>
          </section>
        )}

        {/* Active Promo Strip */}
        {promos.length > 0 && (
          <section className="px-3.5">
            <Link
              href="/offers"
              className="flex items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-[#0A66A6] via-[#D91B5C] to-[#F15A24] px-3.5 py-3 text-white shadow-sm active:scale-[0.99] transition"
            >
              <div className="min-w-0">
                <div className="text-[9px] font-bold uppercase tracking-wider text-white/85">
                  Special Offer
                </div>
                <div className="font-serif text-sm font-bold truncate">{promos[0].name}</div>
              </div>
              <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-[#141414]">
                View
              </span>
            </Link>
          </section>
        )}

        {/* New Arrivals Horizontal Shelf */}
        {newArrivals.length > 0 && (
          <section className="space-y-2">
            <div className="flex items-center justify-between px-3.5">
              <h2 className="text-sm font-bold text-[#141414]">New Arrivals</h2>
              <Link href="/books" className="text-xs font-semibold text-[#0A66A6]">
                See all →
              </Link>
            </div>
            <div className="flex gap-2.5 overflow-x-auto snap-x snap-mandatory px-3.5 no-scrollbar pb-1">
              {newArrivals.map((b) => (
                <MobileRectBookCard key={b.id} book={b} />
              ))}
            </div>
          </section>
        )}

        {/* Category-by-Category Horizontal Shelves */}
        {!selectedCategory &&
          categoriesWithBooks.map((cat) => (
            <section key={cat.id} className="space-y-2">
              <div className="flex items-center justify-between px-3.5">
                <h2 className="text-sm font-bold text-[#141414]">{cat.name}</h2>
                <Link
                  href={`/categories/${cat.slug}`}
                  className="text-xs font-semibold text-[#0A66A6]"
                >
                  See all →
                </Link>
              </div>
              <div className="flex gap-2.5 overflow-x-auto snap-x snap-mandatory px-3.5 no-scrollbar pb-1">
                {cat.books.map((b) => (
                  <MobileRectBookCard key={`${cat.id}-${b.id}`} book={b} />
                ))}
              </div>
            </section>
          ))}

        {/* Featured Collection Horizontal Shelf */}
        {featured.length > 0 && (
          <section className="space-y-2">
            <div className="flex items-center justify-between px-3.5">
              <h2 className="text-sm font-bold text-[#141414]">Featured Collection</h2>
              <Link href="/books" className="text-xs font-semibold text-[#D91B5C]">
                See all →
              </Link>
            </div>
            <div className="flex gap-2.5 overflow-x-auto snap-x snap-mandatory px-3.5 no-scrollbar pb-1">
              {featured.map((b) => (
                <MobileRectBookCard key={b.id} book={b} />
              ))}
            </div>
          </section>
        )}

        {/* Staff Picks Horizontal Shelf */}
        {staffPicks.length > 0 && (
          <section className="space-y-2">
            <div className="flex items-center justify-between px-3.5">
              <h2 className="text-sm font-bold text-[#141414]">Staff Picks</h2>
              <Link href="/books" className="text-xs font-semibold text-[#F15A24]">
                More →
              </Link>
            </div>
            <div className="flex gap-2.5 overflow-x-auto snap-x snap-mandatory px-3.5 no-scrollbar pb-1">
              {staffPicks.map((b) => (
                <MobileRectBookCard key={b.id} book={b} />
              ))}
            </div>
          </section>
        )}

        {/* News & Events Compact Horizontal Feed */}
        {(posts.length > 0 || events.length > 0) && (
          <section className="space-y-2">
            <div className="flex items-center justify-between px-3.5">
              <h2 className="text-sm font-bold text-[#141414]">Community &amp; Updates</h2>
              <Link href="/news" className="text-xs font-semibold text-[#65A30D]">
                All →
              </Link>
            </div>
            <div className="flex gap-2.5 overflow-x-auto snap-x snap-mandatory px-3.5 no-scrollbar pb-1">
              {posts.map((p) => (
                <Link
                  key={p.id}
                  href="/news"
                  className="snap-start shrink-0 w-[220px] rounded-2xl bg-white p-3 shadow-[0_4px_12px_rgba(15,23,42,0.05)] space-y-1"
                >
                  <div className="inline-flex items-center gap-1 text-[10px] font-bold text-[#65A30D] uppercase">
                    <Newspaper className="w-3 h-3" />
                    News
                  </div>
                  <h3 className="font-serif text-xs font-bold text-[#141414] line-clamp-2">
                    {p.title}
                  </h3>
                  {p.excerpt && (
                    <p className="text-[11px] text-slate-500 line-clamp-2">{p.excerpt}</p>
                  )}
                </Link>
              ))}
              {events.map((ev) => (
                <Link
                  key={ev.id}
                  href="/events"
                  className="snap-start shrink-0 w-[220px] rounded-2xl bg-white p-3 shadow-[0_4px_12px_rgba(15,23,42,0.05)] space-y-1"
                >
                  <div className="inline-flex items-center gap-1 text-[10px] font-bold text-[#F15A24] uppercase">
                    <Calendar className="w-3 h-3" />
                    Event
                  </div>
                  <h3 className="font-serif text-xs font-bold text-[#141414] line-clamp-2">
                    {ev.title}
                  </h3>
                  <p className="text-[11px] text-slate-500 truncate">
                    {ev.venue} · {formatDateLocal(ev.starts_at, ev.timezone)}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
