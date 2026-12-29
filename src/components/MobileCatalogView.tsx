"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, SlidersHorizontal, X } from "lucide-react";
import type { BookCardData } from "@/components/BookCard";
import { BookCardAddButton, BookCardWishlistButton } from "@/components/BookCardActions";
import { formatEditionLabel, formatMoney } from "@/lib/format";
import { getPublicMediaUrl } from "@/lib/r2";

export interface MobileCatalogCategory {
  id: string;
  name: string;
  slug: string;
}

export interface MobileCatalogBook extends BookCardData {
  categorySlugs: string[];
}

const LOGO_CATEGORY_PALETTES = [
  {
    idle: "bg-sky-50/90 text-[#0A66A6]",
    active:
      "bg-gradient-to-r from-[#00AEEF] to-[#0A66A6] text-white shadow-[0_6px_14px_rgba(10,102,166,0.28)]",
  },
  {
    idle: "bg-rose-50/90 text-[#D91B5C]",
    active:
      "bg-gradient-to-r from-[#F43F5E] to-[#D91B5C] text-white shadow-[0_6px_14px_rgba(217,27,92,0.28)]",
  },
  {
    idle: "bg-lime-50/90 text-[#4D7C0F]",
    active:
      "bg-gradient-to-r from-[#7AC143] to-[#4D7C0F] text-white shadow-[0_6px_14px_rgba(77,124,15,0.26)]",
  },
  {
    idle: "bg-orange-50/90 text-[#F15A24]",
    active:
      "bg-gradient-to-r from-[#FB923C] to-[#F15A24] text-white shadow-[0_6px_14px_rgba(241,90,36,0.26)]",
  },
  {
    idle: "bg-amber-50/90 text-amber-700",
    active:
      "bg-gradient-to-r from-[#FBB03B] to-[#D97706] text-white shadow-[0_6px_14px_rgba(245,158,11,0.26)]",
  },
];

const FORMAT_TABS = [
  { value: "", label: "All Formats" },
  { value: "print_paperback", label: "Paperback" },
  { value: "print_hardcover", label: "Hardcover" },
  { value: "ebook_pdf", label: "PDF" },
  { value: "ebook_epub", label: "EPUB" },
  { value: "lending_copy", label: "Library" },
];

function MobileGridBookCard({ book }: { book: MobileCatalogBook }) {
  const coverUrl = book.coverKey ? getPublicMediaUrl(book.coverKey) : null;
  const priceText =
    book.lowestPriceMinor != null
      ? formatMoney(book.lowestPriceMinor, book.currency ?? "PKR")
      : "Lending";

  return (
    <div className="rounded-2xl bg-white shadow-[0_6px_18px_rgba(15,23,42,0.06)] overflow-hidden flex flex-col">
      <div className="relative w-full aspect-[3/4] bg-slate-100 overflow-hidden shrink-0">
        <Link href={`/books/${book.slug}`} className="block w-full h-full">
          {coverUrl ? (
            <img
              src={coverUrl}
              alt={book.title}
              className="w-full h-full object-cover block"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center p-3 text-center bg-gradient-to-br from-sky-50 via-white to-rose-50">
              <span className="font-serif font-semibold text-xs text-[#141414] line-clamp-3">
                {book.title}
              </span>
            </div>
          )}
        </Link>

        {book.is_staff_pick && (
          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[9px] font-bold bg-[#D91B5C] text-white shadow-xs pointer-events-none">
            Staff Pick
          </span>
        )}

        <BookCardWishlistButton bookId={book.id} />
      </div>

      <div className="p-2.5 flex-1 flex flex-col justify-between gap-1.5 bg-white">
        <Link href={`/books/${book.slug}`} className="block space-y-0.5">
          <h3 className="font-serif font-semibold text-[13px] leading-snug text-[#141414] line-clamp-2">
            {book.title}
          </h3>
          <div className="flex items-center justify-between gap-1 pt-0.5">
            <span className="text-[12px] font-bold text-[#0A66A6]">{priceText}</span>
            {book.formats && book.formats.length > 0 && (
              <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full bg-sky-50 text-[#0A66A6] truncate max-w-[74px]">
                {formatEditionLabel(book.formats[0])}
              </span>
            )}
          </div>
        </Link>

        {book.defaultEditionId ? (
          <div className="[&_button]:!mt-0 [&_button]:!py-1.5 [&_button]:!px-2.5 [&_button]:!text-[11px] [&_button]:!rounded-xl">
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
            className="w-full py-1.5 px-2.5 rounded-xl bg-sky-50 text-[11px] font-semibold text-[#0A66A6] inline-flex items-center justify-center"
          >
            Details
          </Link>
        )}
      </div>
    </div>
  );
}

export function MobileCatalogView({
  title,
  subtitle,
  backHref,
  books,
  categories,
  initialCategory = "",
  initialFormat = "",
  initialQuery = "",
}: {
  title: string;
  subtitle?: string | null;
  backHref?: string;
  books: MobileCatalogBook[];
  categories?: MobileCatalogCategory[];
  initialCategory?: string;
  initialFormat?: string;
  initialQuery?: string;
}) {
  const [selectedCat, setSelectedCat] = useState(initialCategory);
  const [selectedFormat, setSelectedFormat] = useState(initialFormat);
  const [sortBy, setSortBy] = useState<"newest" | "title">("newest");
  const [filterOpen, setFilterOpen] = useState(false);
  const [query, setQuery] = useState(initialQuery);

  const filtered = useMemo(() => {
    let list = books;
    if (selectedCat) {
      list = list.filter((b) => b.categorySlugs.includes(selectedCat));
    }
    if (selectedFormat) {
      list = list.filter((b) => (b.formats ?? []).includes(selectedFormat));
    }
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          (b.authorName ?? "").toLowerCase().includes(q)
      );
    }
    if (sortBy === "title") {
      list = [...list].sort((a, b) => a.title.localeCompare(b.title));
    }
    return list;
  }, [books, selectedCat, selectedFormat, query, sortBy]);

  return (
    <div className="md:hidden bg-[#F4F7FB] min-h-screen pb-24">
      {/* Sticky Native App Sub-Header */}
      <div className="bg-white px-3.5 pt-3 pb-3 rounded-b-3xl shadow-[0_6px_18px_rgba(15,23,42,0.05)] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {backHref && (
              <Link
                href={backHref}
                aria-label="Back"
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-[#141414] shrink-0 active:scale-95 transition"
              >
                <ArrowLeft className="w-4 h-4" />
              </Link>
            )}
            <div className="min-w-0">
              <h1 className="font-serif text-lg font-bold text-[#141414] truncate">{title}</h1>
              <p className="text-[11px] text-slate-500 truncate">
                {subtitle || `${filtered.length} books available`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setFilterOpen((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold shrink-0 transition active:scale-95 ${
              filterOpen || sortBy !== "newest" || query.trim()
                ? "bg-[#0A66A6] text-white"
                : "bg-slate-100 text-[#141414]"
            }`}
          >
            {filterOpen ? (
              <X className="w-3.5 h-3.5" />
            ) : (
              <SlidersHorizontal className="w-3.5 h-3.5" />
            )}
            <span>Filter</span>
          </button>
        </div>

        {/* Collapsible Compact Search + Sort */}
        {filterOpen && (
          <div className="flex items-center gap-2 pt-0.5">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by title or author..."
              className="flex-1 min-w-0 rounded-xl bg-slate-100 px-3 py-2 text-xs text-[#141414] outline-none focus:bg-white focus:ring-2 focus:ring-[#0095D9]/30"
            />
            <button
              type="button"
              onClick={() => setSortBy((s) => (s === "newest" ? "title" : "newest"))}
              className="shrink-0 rounded-xl bg-sky-50 px-3 py-2 text-xs font-bold text-[#0A66A6]"
            >
              {sortBy === "newest" ? "Newest" : "A–Z"}
            </button>
          </div>
        )}

        {/* Logo-Colored Category Pills */}
        {categories && categories.length > 0 && (
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
            <button
              type="button"
              onClick={() => setSelectedCat("")}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition active:scale-95 ${
                selectedCat === ""
                  ? "bg-gradient-to-r from-[#0095D9] via-[#D91B5C] to-[#F15A24] text-white shadow-[0_6px_14px_rgba(10,102,166,0.26)]"
                  : "bg-slate-100 text-[#141414]"
              }`}
            >
              All
            </button>
            {categories.map((c, idx) => {
              const p = LOGO_CATEGORY_PALETTES[idx % LOGO_CATEGORY_PALETTES.length];
              const isActive = selectedCat === c.slug;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedCat(isActive ? "" : c.slug)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition active:scale-95 ${
                    isActive ? p.active : p.idle
                  }`}
                >
                  {c.name}
                </button>
              );
            })}
          </div>
        )}

        {/* Format Pills */}
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {FORMAT_TABS.map((f) => {
            const active = selectedFormat === f.value;
            return (
              <button
                key={f.value || "all-fmt"}
                type="button"
                onClick={() => setSelectedFormat(f.value)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold outline-none focus:outline-none transition active:scale-95 ${
                  active
                    ? "bg-[#0A66A6] text-white shadow-[0_4px_10px_rgba(10,102,166,0.28)]"
                    : "bg-slate-100 text-slate-700"
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2-Column Rectangular Book Grid */}
      <div className="px-3.5 pt-4">
        {filtered.length === 0 ? (
          <div className="rounded-2xl bg-white p-8 text-center shadow-xs space-y-2.5">
            <p className="font-serif text-base font-bold text-[#141414]">
              No matching books
            </p>
            <p className="text-xs text-slate-500">
              Try clearing your category or format filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCat("");
                setSelectedFormat("");
                setQuery("");
              }}
              className="rounded-full bg-[#0A66A6] px-4 py-2 text-xs font-bold text-white"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {filtered.map((b) => (
              <MobileGridBookCard key={b.id} book={b} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
