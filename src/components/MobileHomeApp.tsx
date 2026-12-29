import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CreditCard,
  Library,
  Newspaper,
  Sparkles,
  Tag,
} from "lucide-react";
import type { BookCardData } from "@/components/BookCard";
import { BookCardAddButton, BookCardWishlistButton } from "@/components/BookCardActions";
import { LiveSearchBar } from "@/components/LiveSearchBar";
import { formatDateLocal, formatMoney } from "@/lib/format";
import { getPublicMediaUrl } from "@/lib/r2";

interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  count: number;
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

function MobileBookTile({ book }: { book: BookCardData }) {
  const coverUrl = book.coverKey ? getPublicMediaUrl(book.coverKey) : null;
  const priceText =
    book.lowestPriceMinor != null
      ? formatMoney(book.lowestPriceMinor, book.currency ?? "PKR")
      : "Lending";

  return (
    <div className="snap-start shrink-0 w-[124px] min-w-[124px] max-w-[124px] rounded-2xl bg-white border border-slate-200/80 shadow-[0_4px_14px_rgba(15,23,42,0.05)] overflow-hidden flex flex-col">
      <div className="relative w-[124px] h-[168px] bg-slate-100 overflow-hidden shrink-0">
        <Link href={`/books/${book.slug}`} className="block w-full h-full">
          {coverUrl ? (
            <img
              src={coverUrl}
              alt={book.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center p-2 text-center bg-gradient-to-br from-sky-50 via-white to-rose-50">
              <span className="font-serif font-semibold text-xs text-[#141414] line-clamp-3">
                {book.title}
              </span>
            </div>
          )}
        </Link>
        {book.is_staff_pick && (
          <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-[#D91B5C] text-white shadow-xs pointer-events-none">
            Pick
          </span>
        )}
        <BookCardWishlistButton bookId={book.id} />
      </div>

      <div className="p-2 flex-1 flex flex-col justify-between gap-1 bg-white">
        <Link href={`/books/${book.slug}`} className="block">
          <h3 className="font-serif font-semibold text-[11px] leading-tight text-[#141414] line-clamp-2">
            {book.title}
          </h3>
          {book.authorName && (
            <p className="text-[10px] text-slate-500 mt-0.5 truncate">{book.authorName}</p>
          )}
        </Link>

        <div className="pt-1 border-t border-slate-100 space-y-1">
          <div className="text-[11px] font-bold text-[#0A66A6] truncate">{priceText}</div>
          {book.defaultEditionId ? (
            <div className="[&_button]:!mt-0 [&_button]:!py-1 [&_button]:!px-2 [&_button]:!text-[10px] [&_button]:!rounded-lg">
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
              className="w-full py-1 px-2 rounded-lg bg-sky-50 text-[10px] font-semibold text-[#0A66A6] inline-flex items-center justify-center"
            >
              Details
            </Link>
          )}
        </div>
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
  heroShowcase,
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
  return (
    <div className="md:hidden bg-[#F4F7FB] min-h-screen pb-24">
      {/* Native App Top Bar + Search + Quick Actions */}
      <div className="bg-white px-3.5 pt-2.5 pb-3.5 rounded-b-3xl shadow-[0_6px_18px_rgba(15,23,42,0.05)] border-b border-slate-100 space-y-3">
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
            className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-[#D91B5C] border border-rose-100 active:scale-95 transition"
          >
            <Tag className="w-3 h-3" />
            <span>Offers</span>
          </Link>
        </div>

        <LiveSearchBar />

        {/* 4-Column Compact App Launcher */}
        <div className="grid grid-cols-4 gap-2">
          <Link
            href="/books"
            className="flex flex-col items-center gap-1 rounded-xl bg-sky-50/80 py-2 px-1 border border-sky-100 active:scale-95 transition"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#0095D9] to-[#0A66A6] text-white shadow-xs">
              <BookOpen className="w-4 h-4" />
            </span>
            <span className="text-[10px] font-bold text-[#141414]">Catalog</span>
          </Link>

          <Link
            href="/account/library"
            className="flex flex-col items-center gap-1 rounded-xl bg-rose-50/80 py-2 px-1 border border-rose-100 active:scale-95 transition"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#EC4899] to-[#D91B5C] text-white shadow-xs">
              <Sparkles className="w-4 h-4" />
            </span>
            <span className="text-[10px] font-bold text-[#141414]">eBooks</span>
          </Link>

          <Link
            href="/account/loans"
            className="flex flex-col items-center gap-1 rounded-xl bg-lime-50/80 py-2 px-1 border border-lime-100 active:scale-95 transition"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#84CC16] to-[#4D7C0F] text-white shadow-xs">
              <Library className="w-4 h-4" />
            </span>
            <span className="text-[10px] font-bold text-[#141414]">Borrow</span>
          </Link>

          <Link
            href="/account/card"
            className="flex flex-col items-center gap-1 rounded-xl bg-amber-50/80 py-2 px-1 border border-amber-100 active:scale-95 transition"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#F59E0B] to-[#EA580C] text-white shadow-xs">
              <CreditCard className="w-4 h-4" />
            </span>
            <span className="text-[10px] font-bold text-[#141414]">Card</span>
          </Link>
        </div>
      </div>

      <div className="space-y-5 pt-4">
        {/* Compact Horizontal Spotlight Cards */}
        {heroShowcase.length > 0 && (
          <section className="space-y-2">
            <div className="flex items-center justify-between px-3.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Spotlight Picks
              </h2>
              <Link href="/books" className="text-xs font-semibold text-[#0A66A6]">
                See all →
              </Link>
            </div>
            <div className="flex gap-2.5 overflow-x-auto snap-x snap-mandatory px-3.5 no-scrollbar pb-1">
              {heroShowcase.map((b, idx) => {
                const coverUrl = b.coverKey ? getPublicMediaUrl(b.coverKey) : null;
                const gradients = [
                  "from-[#0A66A6] via-[#0E7490] to-[#0095D9]",
                  "from-[#9D174D] via-[#D91B5C] to-[#F43F5E]",
                  "from-[#3F6212] via-[#4D7C0F] to-[#65A30D]",
                ];
                const bg = gradients[idx % gradients.length];
                return (
                  <Link
                    key={b.id}
                    href={`/books/${b.slug}`}
                    className={`snap-start shrink-0 w-[268px] h-[120px] rounded-2xl bg-gradient-to-br ${bg} p-3 text-white shadow-md flex items-center gap-3 active:scale-[0.98] transition`}
                  >
                    <div className="w-[66px] h-[96px] shrink-0 rounded-xl overflow-hidden bg-white/15 shadow-sm border border-white/25">
                      {coverUrl ? (
                        <img src={coverUrl} alt={b.title} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center p-1 text-center text-[9px] font-bold">
                          {b.title}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1 flex flex-col justify-between h-full py-0.5">
                      <div>
                        <span className="inline-block rounded-full bg-white/20 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider">
                          Featured
                        </span>
                        <h3 className="font-serif text-sm font-bold leading-snug line-clamp-2 mt-1">
                          {b.title}
                        </h3>
                        {b.authorName && (
                          <p className="text-[11px] text-white/80 truncate">{b.authorName}</p>
                        )}
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold">
                          {b.lowestPriceMinor != null
                            ? formatMoney(b.lowestPriceMinor, b.currency ?? "PKR")
                            : "Library Copy"}
                        </span>
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-white text-[#141414] px-2 py-0.5 text-[10px] font-bold">
                          Open <ArrowRight className="w-2.5 h-2.5" />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Horizontal Scrollable Category Chips */}
        {categories.length > 0 && (
          <section className="space-y-1.5">
            <div className="px-3.5 flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Categories
              </h2>
              <Link href="/books" className="text-xs font-semibold text-[#0A66A6]">
                All ({allCards.length})
              </Link>
            </div>
            <div className="flex gap-2 overflow-x-auto px-3.5 no-scrollbar pb-1">
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/categories/${cat.slug}`}
                  className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-white border border-slate-200/80 px-3 py-1.5 text-xs font-semibold text-[#141414] shadow-2xs active:scale-95 transition"
                >
                  <span>{cat.name}</span>
                  <span className="rounded-full bg-sky-50 px-1.5 py-0.5 text-[10px] font-bold text-[#0A66A6]">
                    {cat.count}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Compact App Promo Strip */}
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

        {/* Compact Horizontal Carousel: New Arrivals */}
        {newArrivals.length > 0 && (
          <section className="space-y-2">
            <div className="flex items-center justify-between px-3.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                New Arrivals
              </h2>
              <Link href="/books" className="text-xs font-semibold text-[#0A66A6]">
                Browse all →
              </Link>
            </div>
            <div className="flex gap-2.5 overflow-x-auto snap-x snap-mandatory px-3.5 no-scrollbar pb-1">
              {newArrivals.map((b) => (
                <MobileBookTile key={b.id} book={b} />
              ))}
            </div>
          </section>
        )}

        {/* Compact Horizontal Carousel: Featured */}
        {featured.length > 0 && (
          <section className="space-y-2">
            <div className="flex items-center justify-between px-3.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Featured Collection
              </h2>
              <Link href="/books" className="text-xs font-semibold text-[#D91B5C]">
                See all →
              </Link>
            </div>
            <div className="flex gap-2.5 overflow-x-auto snap-x snap-mandatory px-3.5 no-scrollbar pb-1">
              {featured.map((b) => (
                <MobileBookTile key={b.id} book={b} />
              ))}
            </div>
          </section>
        )}

        {/* Compact Horizontal Carousel: Staff Picks */}
        {staffPicks.length > 0 && (
          <section className="space-y-2">
            <div className="flex items-center justify-between px-3.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Staff Picks
              </h2>
              <Link href="/books" className="text-xs font-semibold text-[#F15A24]">
                More →
              </Link>
            </div>
            <div className="flex gap-2.5 overflow-x-auto snap-x snap-mandatory px-3.5 no-scrollbar pb-1">
              {staffPicks.map((b) => (
                <MobileBookTile key={b.id} book={b} />
              ))}
            </div>
          </section>
        )}

        {/* News & Events Compact Horizontal Feed */}
        {(posts.length > 0 || events.length > 0) && (
          <section className="space-y-2">
            <div className="flex items-center justify-between px-3.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Community &amp; Updates
              </h2>
              <Link href="/news" className="text-xs font-semibold text-[#65A30D]">
                All →
              </Link>
            </div>
            <div className="flex gap-2.5 overflow-x-auto snap-x snap-mandatory px-3.5 no-scrollbar pb-1">
              {posts.map((p) => (
                <Link
                  key={p.id}
                  href="/news"
                  className="snap-start shrink-0 w-[220px] rounded-2xl bg-white border border-slate-200/80 p-3 shadow-2xs space-y-1"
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
                  className="snap-start shrink-0 w-[220px] rounded-2xl bg-white border border-slate-200/80 p-3 shadow-2xs space-y-1"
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
