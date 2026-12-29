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
import { BookCard, type BookCardData } from "@/components/BookCard";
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
    <div className="md:hidden bg-[#F7F9FC] min-h-screen pb-24">
      {/* Native App Top Search & Greeting Strip */}
      <div className="bg-white px-4 pt-3 pb-4 rounded-b-[28px] shadow-[0_8px_24px_rgba(15,23,42,0.05)] border-b border-slate-100 space-y-3.5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#0A66A6]">
              Gulzar Books App
            </p>
            <h1 className="font-serif text-xl font-bold text-[#141414] leading-tight">
              Discover your next read
            </h1>
          </div>
          <Link
            href="/offers"
            className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1.5 text-[11px] font-bold text-[#D91B5C] border border-rose-100 active:scale-95 transition"
          >
            <Tag className="w-3 h-3" />
            <span>Offers</span>
          </Link>
        </div>

        {/* Native Search Pill */}
        <LiveSearchBar />

        {/* 4-Column Native App Launcher Tiles */}
        <div className="grid grid-cols-4 gap-2.5 pt-1">
          <Link
            href="/books"
            className="flex flex-col items-center gap-1.5 rounded-2xl bg-sky-50/90 py-2.5 px-1 border border-sky-100 active:scale-95 transition"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#0095D9] to-[#0A66A6] text-white shadow-sm">
              <BookOpen className="w-4 h-4" />
            </span>
            <span className="text-[11px] font-bold text-[#141414]">Catalog</span>
          </Link>

          <Link
            href="/account/library"
            className="flex flex-col items-center gap-1.5 rounded-2xl bg-rose-50/90 py-2.5 px-1 border border-rose-100 active:scale-95 transition"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#EC4899] to-[#D91B5C] text-white shadow-sm">
              <Sparkles className="w-4 h-4" />
            </span>
            <span className="text-[11px] font-bold text-[#141414]">eBooks</span>
          </Link>

          <Link
            href="/account/loans"
            className="flex flex-col items-center gap-1.5 rounded-2xl bg-lime-50/90 py-2.5 px-1 border border-lime-100 active:scale-95 transition"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#84CC16] to-[#4D7C0F] text-white shadow-sm">
              <Library className="w-4 h-4" />
            </span>
            <span className="text-[11px] font-bold text-[#141414]">Borrow</span>
          </Link>

          <Link
            href="/account/card"
            className="flex flex-col items-center gap-1.5 rounded-2xl bg-amber-50/90 py-2.5 px-1 border border-amber-100 active:scale-95 transition"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#F59E0B] to-[#EA580C] text-white shadow-sm">
              <CreditCard className="w-4 h-4" />
            </span>
            <span className="text-[11px] font-bold text-[#141414]">Card</span>
          </Link>
        </div>
      </div>

      <div className="space-y-6 pt-5">
        {/* Horizontal Snap Spotlight Cards (Replaces Desktop Hero) */}
        {heroShowcase.length > 0 && (
          <section className="space-y-2.5">
            <div className="flex items-center justify-between px-4">
              <h2 className="text-sm font-bold text-[#141414] tracking-tight">
                Spotlight Picks
              </h2>
              <Link href="/books" className="text-xs font-semibold text-[#0A66A6]">
                See all →
              </Link>
            </div>
            <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory px-4 no-scrollbar pb-1">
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
                    className={`snap-start shrink-0 w-[84vw] max-w-[330px] rounded-3xl bg-gradient-to-br ${bg} p-4 text-white shadow-lg flex items-center gap-3.5 active:scale-[0.98] transition`}
                  >
                    <div className="w-20 aspect-[2/3] shrink-0 rounded-2xl overflow-hidden bg-white/15 shadow-md border border-white/25">
                      {coverUrl ? (
                        <img src={coverUrl} alt={b.title} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center p-1.5 text-center text-[10px] font-bold">
                          {b.title}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <span className="inline-block rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                        Featured
                      </span>
                      <h3 className="font-serif text-base font-bold leading-snug line-clamp-2">
                        {b.title}
                      </h3>
                      {b.authorName && (
                        <p className="text-xs text-white/80 truncate">{b.authorName}</p>
                      )}
                      <div className="pt-1 flex items-center justify-between">
                        <span className="text-xs font-extrabold">
                          {b.lowestPriceMinor != null
                            ? formatMoney(b.lowestPriceMinor, b.currency ?? "PKR")
                            : "Library Copy"}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-white text-[#141414] px-2.5 py-1 text-[10px] font-bold">
                          Open <ArrowRight className="w-3 h-3" />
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
          <section className="space-y-2">
            <div className="px-4 flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#141414]">Categories</h2>
              <Link href="/books" className="text-xs font-semibold text-[#0A66A6]">
                All ({allCards.length})
              </Link>
            </div>
            <div className="flex gap-2 overflow-x-auto px-4 no-scrollbar pb-1">
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/categories/${cat.slug}`}
                  className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-white border border-slate-200/80 px-3.5 py-2 text-xs font-semibold text-[#141414] shadow-xs active:scale-95 transition"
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
          <section className="px-4">
            <Link
              href="/offers"
              className="flex items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-[#0A66A6] via-[#D91B5C] to-[#F15A24] p-4 text-white shadow-md active:scale-[0.99] transition"
            >
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-white/85">
                  Special Offer
                </div>
                <div className="font-serif text-base font-bold truncate">{promos[0].name}</div>
              </div>
              <span className="shrink-0 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-[#141414]">
                View
              </span>
            </Link>
          </section>
        )}

        {/* Horizontal Carousel: New Arrivals */}
        {newArrivals.length > 0 && (
          <section className="space-y-2.5">
            <div className="flex items-center justify-between px-4">
              <h2 className="text-sm font-bold text-[#141414]">New Arrivals</h2>
              <Link href="/books" className="text-xs font-semibold text-[#0A66A6]">
                Browse all →
              </Link>
            </div>
            <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory px-4 no-scrollbar pb-2">
              {newArrivals.map((b) => (
                <div key={b.id} className="snap-start shrink-0 w-[160px]">
                  <BookCard book={b} />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Horizontal Carousel: Featured */}
        {featured.length > 0 && (
          <section className="space-y-2.5">
            <div className="flex items-center justify-between px-4">
              <h2 className="text-sm font-bold text-[#141414]">Featured Collection</h2>
              <Link href="/books" className="text-xs font-semibold text-[#D91B5C]">
                See all →
              </Link>
            </div>
            <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory px-4 no-scrollbar pb-2">
              {featured.map((b) => (
                <div key={b.id} className="snap-start shrink-0 w-[160px]">
                  <BookCard book={b} />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Horizontal Carousel: Staff Picks */}
        {staffPicks.length > 0 && (
          <section className="space-y-2.5">
            <div className="flex items-center justify-between px-4">
              <h2 className="text-sm font-bold text-[#141414]">Staff Picks</h2>
              <Link href="/books" className="text-xs font-semibold text-[#F15A24]">
                More →
              </Link>
            </div>
            <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory px-4 no-scrollbar pb-2">
              {staffPicks.map((b) => (
                <div key={b.id} className="snap-start shrink-0 w-[160px]">
                  <BookCard book={b} />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* News & Events Compact Horizontal Feed */}
        {(posts.length > 0 || events.length > 0) && (
          <section className="space-y-2.5">
            <div className="flex items-center justify-between px-4">
              <h2 className="text-sm font-bold text-[#141414]">Community &amp; Updates</h2>
              <Link href="/news" className="text-xs font-semibold text-[#65A30D]">
                All updates →
              </Link>
            </div>
            <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory px-4 no-scrollbar pb-2">
              {posts.map((p) => (
                <Link
                  key={p.id}
                  href="/news"
                  className="snap-start shrink-0 w-[72vw] max-w-[270px] rounded-2xl bg-white border border-slate-200/80 p-4 shadow-xs space-y-1.5"
                >
                  <div className="inline-flex items-center gap-1.5 text-[10px] font-bold text-[#65A30D] uppercase">
                    <Newspaper className="w-3.5 h-3.5" />
                    News
                  </div>
                  <h3 className="font-serif text-sm font-bold text-[#141414] line-clamp-2">
                    {p.title}
                  </h3>
                  {p.excerpt && (
                    <p className="text-xs text-slate-500 line-clamp-2">{p.excerpt}</p>
                  )}
                </Link>
              ))}
              {events.map((ev) => (
                <Link
                  key={ev.id}
                  href="/events"
                  className="snap-start shrink-0 w-[72vw] max-w-[270px] rounded-2xl bg-white border border-slate-200/80 p-4 shadow-xs space-y-1.5"
                >
                  <div className="inline-flex items-center gap-1.5 text-[10px] font-bold text-[#F15A24] uppercase">
                    <Calendar className="w-3.5 h-3.5" />
                    Event
                  </div>
                  <h3 className="font-serif text-sm font-bold text-[#141414] line-clamp-2">
                    {ev.title}
                  </h3>
                  <p className="text-xs text-slate-500 truncate">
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
