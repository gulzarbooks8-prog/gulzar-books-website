import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { BookCard } from "@/components/BookCard";
import { LiveSearchBar } from "@/components/LiveSearchBar";
import { MobileHomeApp } from "@/components/MobileHomeApp";
import { mapBookToCard } from "@/lib/catalog";
import { formatDateLocal } from "@/lib/format";
import { getPublicMediaUrl } from "@/lib/r2";
import {
  ArrowRight,
  BookOpen,
  Sparkles,
  Calendar,
  Search,
  Library,
  ShieldCheck,
  Store,
  Award,
  Newspaper,
} from "lucide-react";

const CATEGORY_ACCENTS = [
  "border-sky-200 text-[#0A66A6] bg-sky-50/50 hover:bg-sky-50",
  "border-rose-200 text-[#D91B5C] bg-rose-50/50 hover:bg-rose-50",
  "border-lime-200 text-[#4D7C0F] bg-lime-50/50 hover:bg-lime-50",
  "border-orange-200 text-[#F15A24] bg-orange-50/50 hover:bg-orange-50",
  "border-amber-200 text-amber-700 bg-amber-50/50 hover:bg-amber-50",
];

async function HomeContent() {
  await connection();
  const supabase = await createClient();

  const [
    { data: categories },
    { data: books },
    { data: posts },
    { data: events },
    { data: promos },
  ] = await Promise.all([
    supabase
      .from("categories")
      .select("id, name, slug, book_categories(book_id)")
      .order("sort_order")
      .limit(9),
    supabase
      .from("books")
      .select(`
        id, title, subtitle, slug, is_featured, is_staff_pick, staff_pick_note, published_at,
        editions (id, format, price_minor, currency, status, is_sellable, is_lendable, stock_levels (on_hand, reserved), library_copies (status)),
        book_contributors (authors (name)),
        book_media (media_role, media_assets (object_key))
      `)
      .eq("status", "published")
      .order("published_at", { ascending: false, nullsFirst: false })
      .limit(24),
    supabase
      .from("posts")
      .select("id, title, slug, excerpt, published_at")
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(3),
    supabase
      .from("events")
      .select("id, title, slug, venue, starts_at, timezone")
      .eq("status", "published")
      .order("starts_at", { ascending: true })
      .limit(3),
    supabase.from("promotions").select("id, name, description").eq("is_active", true).limit(2),
  ]);

  const allCards = (books ?? []).map((b) => mapBookToCard(b as unknown as Record<string, unknown>));
  const featured = (books ?? [])
    .filter((b) => b.is_featured)
    .map((b) => mapBookToCard(b as unknown as Record<string, unknown>));
  const staffPicks = (books ?? [])
    .filter((b) => b.is_staff_pick)
    .map((b) => mapBookToCard(b as unknown as Record<string, unknown>));
  const newArrivals = allCards.slice(0, 8);
  const heroShowcase = (featured.length > 0 ? featured : allCards).slice(0, 3);
  const cardById = new Map(allCards.map((c) => [c.id, c]));
  const mobileCategories = (categories ?? []).map((c) => {
    const bookLinks = (c.book_categories as unknown as Array<{ book_id: string }>) ?? [];
    const catBooks = bookLinks
      .map((bl) => cardById.get(bl.book_id))
      .filter((b): b is NonNullable<typeof b> => Boolean(b));
    return {
      id: c.id,
      name: c.name,
      slug: c.slug,
      count: bookLinks.length,
      books: catBooks,
    };
  });

  return (
    <>
      <MobileHomeApp
        categories={mobileCategories}
        allCards={allCards}
        featured={featured}
        staffPicks={staffPicks}
        newArrivals={newArrivals}
        heroShowcase={heroShowcase}
        posts={(posts ?? []).map((p) => ({
          id: p.id,
          title: p.title,
          slug: p.slug,
          excerpt: p.excerpt ?? null,
        }))}
        events={(events ?? []).map((ev) => ({
          id: ev.id,
          title: ev.title,
          slug: ev.slug,
          venue: ev.venue ?? null,
          starts_at: ev.starts_at,
          timezone: ev.timezone,
        }))}
        promos={(promos ?? []).map((pr) => ({
          id: pr.id,
          name: pr.name,
          description: pr.description ?? null,
        }))}
      />
      <div className="hidden md:block bg-white">
        <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12 pt-6 pb-14 space-y-16">
        {/* 1. Flagship Claymorphism Hero */}
        <section className="relative overflow-hidden clay-surface p-6 sm:p-10 lg:p-14">
          {/* Soft ambient logo glows on pure white */}
          <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-[#0095D9]/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -right-24 w-72 h-72 rounded-full bg-[#D91B5C]/10 blur-3xl" />
          <div className="pointer-events-none absolute top-1/2 right-1/3 w-56 h-56 rounded-full bg-[#FBB03B]/10 blur-3xl" />

          <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 clay-pill px-4 py-1.5 text-xs font-semibold text-[#0A66A6]">
                <Sparkles className="w-3.5 h-3.5 text-[#D91B5C]" />
                <span>International Bookstore &amp; Community Library</span>
              </div>

              <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.4rem] font-semibold text-[#141414] leading-[1.12] tracking-tight">
                Where timeless stories, scholarship, and readers meet.
              </h1>

              <p className="text-zinc-600 text-base sm:text-lg leading-relaxed max-w-xl">
                Discover curated hardcover and paperback editions, instant digital PDF &amp; EPUB books, and borrow physical copies from the Gulzar Books lending library.
              </p>

              {/* Inline Hero Live Search */}
              <div className="max-w-xl">
                <LiveSearchBar />
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/books"
                  className="clay-pill inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#0A66A6] hover:text-[#0095D9] transition"
                >
                  <span>Explore All {allCards.length > 0 ? `${allCards.length} Titles` : "Books"}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/account/library"
                  className="clay-pill inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#D91B5C] hover:bg-rose-50/60 transition"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>My Digital Library</span>
                </Link>
                <Link
                  href="/account/loans"
                  className="clay-pill inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#4D7C0F] hover:bg-lime-50/60 transition"
                >
                  <Library className="w-4 h-4" />
                  <span>Library Loans</span>
                </Link>
              </div>
            </div>

            {/* Right: Real Book Cover Showcase */}
            <div className="lg:col-span-5">
              {heroShowcase.length > 0 ? (
                <div className="grid grid-cols-3 gap-3 sm:gap-4 items-end">
                  {heroShowcase.map((b, idx) => {
                    const coverUrl = b.coverKey ? getPublicMediaUrl(b.coverKey) : null;
                    return (
                      <Link
                        key={b.id}
                        href={`/books/${b.slug}`}
                        className={`group block clay-card overflow-hidden p-1.5 transition ${
                          idx === 1 ? "-translate-y-3 sm:-translate-y-5" : ""
                        }`}
                      >
                        <div className="aspect-[2/3] w-full rounded-2xl overflow-hidden bg-zinc-50">
                          {coverUrl ? (
                            <img
                              src={coverUrl}
                              alt={b.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center p-2 text-center text-xs font-serif font-semibold text-[#141414]">
                              {b.title}
                            </div>
                          )}
                        </div>
                        <div className="pt-2 px-1 pb-1">
                          <div className="text-[11px] font-serif font-semibold text-[#141414] truncate">
                            {b.title}
                          </div>
                          <div className="text-[10px] text-zinc-500 truncate">{b.authorName}</div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <div className="clay-card p-8 text-center space-y-3">
                  <img
                    src="/gulzar-logo.png"
                    alt="Gulzar Books"
                    className="h-36 mx-auto mix-blend-multiply"
                  />
                  <p className="text-xs text-zinc-500">Curated print, digital &amp; lending editions</p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 2. Categories Bento Strip */}
        {(categories ?? []).length > 0 && (
          <section className="space-y-5">
            <div className="flex items-end justify-between gap-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-widest text-[#0095D9]">
                  Collections by Subject
                </div>
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#141414] mt-1">
                  Browse Categories
                </h2>
              </div>
              <Link href="/books" className="text-sm font-semibold text-[#0A66A6] hover:underline shrink-0">
                View full catalog →
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {(categories ?? []).map((cat, idx) => {
                const count = ((cat.book_categories as unknown as Array<{ book_id: string }>) ?? []).length;
                const accent = CATEGORY_ACCENTS[idx % CATEGORY_ACCENTS.length];
                return (
                  <Link
                    key={cat.id}
                    href={`/categories/${cat.slug}`}
                    className={`clay-card px-4 py-3.5 border flex items-center justify-between gap-2 ${accent}`}
                  >
                    <span className="font-semibold text-sm truncate">{cat.name}</span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white/90 text-[#141414] shadow-2xs">
                      {count}
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* 3. Active Offers Banner (only shown when promotions exist) */}
        {(promos ?? []).length > 0 && (
          <section className="clay-surface overflow-hidden bg-gradient-to-r from-[#0A66A6] via-[#D91B5C] to-[#F15A24] text-white p-7 sm:p-9 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="space-y-1">
              <span className="inline-block px-3 py-0.5 rounded-full bg-white/20 text-xs font-semibold uppercase tracking-wider">
                Limited Offer
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold">{promos![0].name}</h2>
              {promos![0].description && (
                <p className="text-sm text-white/90 max-w-2xl">{promos![0].description}</p>
              )}
            </div>
            <Link
              href="/offers"
              className="clay-pill shrink-0 px-6 py-3 text-sm font-semibold text-[#141414] hover:scale-[1.02] transition"
            >
              Explore Offers
            </Link>
          </section>
        )}

        {/* 4. Catalog Grids */}
        {allCards.length === 0 ? (
          <section className="clay-surface p-12 text-center space-y-3">
            <img
              src="/gulzar-mark.png"
              alt="Gulzar Books"
              className="h-16 w-auto mx-auto mix-blend-multiply"
            />
            <h2 className="font-serif text-2xl font-semibold text-[#141414]">
              Our shelves are being prepared
            </h2>
            <p className="text-sm text-zinc-600 max-w-md mx-auto">
              Gulzar Books is adding our curated catalog of print and digital titles. Check back soon or explore our categories above.
            </p>
          </section>
        ) : (
          <>
            {featured.length > 0 && (
              <section className="space-y-5">
                <div className="flex items-end justify-between">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-widest text-[#D91B5C]">
                      Curated Spotlight
                    </div>
                    <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#141414] mt-1">
                      Featured Collection
                    </h2>
                  </div>
                  <Link href="/books" className="text-sm font-semibold text-[#0A66A6] hover:underline">
                    See all →
                  </Link>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                  {featured.slice(0, 4).map((b) => (
                    <BookCard key={b.id} book={b} />
                  ))}
                </div>
              </section>
            )}

            <section className="space-y-5">
              <div className="flex items-end justify-between">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-widest text-[#65A30D]">
                    Fresh on the Shelves
                  </div>
                  <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#141414] mt-1">
                    New Arrivals
                  </h2>
                </div>
                <Link href="/books" className="text-sm font-semibold text-[#0A66A6] hover:underline">
                  Browse all →
                </Link>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                {newArrivals.map((b) => (
                  <BookCard key={b.id} book={b} />
                ))}
              </div>
            </section>

            {staffPicks.length > 0 && (
              <section className="space-y-5">
                <div className="flex items-end justify-between">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-widest text-[#F15A24]">
                      Handpicked by Our Team
                    </div>
                    <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#141414] mt-1">
                      Staff Picks
                    </h2>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                  {staffPicks.slice(0, 4).map((b) => (
                    <BookCard key={b.id} book={b} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}

        {/* 5. Four Claymorphism Store Pillars */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="clay-card p-6 space-y-2.5 border border-sky-100">
            <div className="w-11 h-11 rounded-2xl bg-sky-50 text-[#0095D9] flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </div>
            <h3 className="font-serif text-lg font-semibold text-[#141414]">Print &amp; Digital</h3>
            <p className="text-sm text-zinc-600 leading-relaxed">
              Compare hardcover, paperback, PDF, and EPUB editions seamlessly on every book page.
            </p>
          </div>
          <div className="clay-card p-6 space-y-2.5 border border-lime-100">
            <div className="w-11 h-11 rounded-2xl bg-lime-50 text-[#65A30D] flex items-center justify-center">
              <Library className="w-5 h-5" />
            </div>
            <h3 className="font-serif text-lg font-semibold text-[#141414]">Lending Library</h3>
            <p className="text-sm text-zinc-600 leading-relaxed">
              Reserve available copies online, track queue positions, and renew active loans in one click.
            </p>
          </div>
          <div className="clay-card p-6 space-y-2.5 border border-rose-100">
            <div className="w-11 h-11 rounded-2xl bg-rose-50 text-[#D91B5C] flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="font-serif text-lg font-semibold text-[#141414]">Verified Access</h3>
            <p className="text-sm text-zinc-600 leading-relaxed">
              Download official PDF invoices, payment receipts, and licensed eBooks securely anytime.
            </p>
          </div>
          <div className="clay-card p-6 space-y-2.5 border border-orange-100">
            <div className="w-11 h-11 rounded-2xl bg-orange-50 text-[#F15A24] flex items-center justify-center">
              <Store className="w-5 h-5" />
            </div>
            <h3 className="font-serif text-lg font-semibold text-[#141414]">Store Pickup</h3>
            <p className="text-sm text-zinc-600 leading-relaxed">
              Choose home delivery or free in-store pickup at the Gulzar Books desk.
            </p>
          </div>
        </section>

        {/* 6. News & Events */}
        {((posts ?? []).length > 0 || (events ?? []).length > 0) && (
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {(posts ?? []).length > 0 && (
              <div className="clay-surface p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Newspaper className="w-5 h-5 text-[#65A30D]" />
                    <h2 className="font-serif text-xl font-semibold text-[#141414]">Latest News</h2>
                  </div>
                  <Link href="/news" className="text-xs font-semibold text-[#65A30D] hover:underline">
                    All news
                  </Link>
                </div>
                <div className="divide-y divide-zinc-100">
                  {(posts ?? []).map((p) => (
                    <div key={p.id} className="py-3">
                      <h3 className="font-medium text-[#141414]">{p.title}</h3>
                      {p.excerpt && <p className="text-xs text-zinc-600 mt-1">{p.excerpt}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(events ?? []).length > 0 && (
              <div className="clay-surface p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Award className="w-5 h-5 text-[#F15A24]" />
                    <h2 className="font-serif text-xl font-semibold text-[#141414]">Upcoming Events</h2>
                  </div>
                  <Link href="/events" className="text-xs font-semibold text-[#F15A24] hover:underline">
                    All events
                  </Link>
                </div>
                <div className="divide-y divide-zinc-100">
                  {(events ?? []).map((ev) => (
                    <div key={ev.id} className="py-3 flex items-start gap-3">
                      <Calendar className="w-4 h-4 text-[#F15A24] mt-1 shrink-0" />
                      <div>
                        <h3 className="font-medium text-[#141414]">{ev.title}</h3>
                        <p className="text-xs text-zinc-600">
                          {ev.venue} · {formatDateLocal(ev.starts_at, ev.timezone)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}
        </div>
      </div>
    </>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-12 text-sm text-zinc-500">Loading Gulzar Books...</div>}>
      <HomeContent />
    </Suspense>
  );
}
