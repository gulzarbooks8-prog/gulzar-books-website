import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getPublicMediaUrl } from "@/lib/r2";
import { BookDetailClient, EditionOption } from "@/components/BookDetailClient";
import { BookCard } from "@/components/BookCard";
import { mapBookToCard } from "@/lib/catalog";
import { Star, ChevronRight, ArrowLeft } from "lucide-react";

async function BookDetailContent({ slug }: { slug: string }) {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: book } = await supabase
    .from("books")
    .select(`
      *,
      publishers (name),
      editions (*, stock_levels (on_hand, reserved), library_copies (id, status)),
      book_contributors (role, authors (id, name, slug)),
      book_categories (categories (id, name, slug)),
      book_media (media_role, media_assets (object_key))
    `)
    .eq("slug", slug)
    .eq("status", "published")
    .single();

  if (!book) notFound();

  const [{ data: reviews }, { data: wishlistRow }, { data: relatedRaw }] = await Promise.all([
    supabase
      .from("reviews")
      .select("id, rating, title, body, created_at, profiles (full_name)")
      .eq("book_id", book.id)
      .eq("status", "approved")
      .order("created_at", { ascending: false }),
    user
      ? supabase
          .from("wishlist_items")
          .select("book_id")
          .eq("user_id", user.id)
          .eq("book_id", book.id)
          .single()
      : Promise.resolve({ data: null }),
    supabase
      .from("books")
      .select(`
        id, title, subtitle, slug, is_staff_pick,
        editions (id, format, price_minor, currency, status, is_sellable, is_lendable, stock_levels (on_hand, reserved), library_copies (status)),
        book_contributors (authors (name)),
        book_media (media_role, media_assets (object_key))
      `)
      .eq("status", "published")
      .neq("id", book.id)
      .limit(4),
  ]);

  const media = (book.book_media as unknown as Array<{ media_role: string; media_assets?: { object_key: string } | null }>) ?? [];
  const cover = media.find((m) => m.media_role === "cover");
  const coverUrl = cover?.media_assets?.object_key
    ? getPublicMediaUrl(cover.media_assets.object_key)
    : null;

  const contributors = (book.book_contributors as unknown as Array<{
    role: string;
    authors: { id: string; name: string; slug: string } | null;
  }>) ?? [];

  const categories = (book.book_categories as unknown as Array<{
    categories: { id: string; name: string; slug: string } | null;
  }>) ?? [];

  const editions: EditionOption[] = ((book.editions as unknown as Array<{
    id: string;
    format: string;
    title_suffix: string | null;
    isbn: string | null;
    price_minor: number;
    currency: string;
    is_sellable: boolean;
    is_lendable: boolean;
    status: string;
    stock_levels: { on_hand: number; reserved: number } | null;
    library_copies: Array<{ id: string; status: string }> | null;
  }>) ?? [])
    .filter((e) => e.status === "published")
    .map((e) => ({
      id: e.id,
      format: e.format,
      title_suffix: e.title_suffix,
      isbn: e.isbn,
      price_minor: e.price_minor,
      currency: e.currency,
      is_sellable: e.is_sellable,
      is_lendable: e.is_lendable,
      availableStock: e.stock_levels ? Math.max(0, e.stock_levels.on_hand - e.stock_levels.reserved) : 0,
      availableCopies: (e.library_copies ?? []).filter((c) => c.status === "available").length,
    }));

  const relatedCards = (relatedRaw ?? []).map((b) =>
    mapBookToCard(b as unknown as Record<string, unknown>)
  );

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Book",
    name: book.title,
    author: contributors.map((c) => ({ "@type": "Person", name: c.authors?.name })),
    inLanguage: book.language,
    isbn: editions[0]?.isbn ?? undefined,
  };

  return (
    <div className="w-full max-w-[1600px] mx-auto px-3.5 sm:px-8 lg:px-12 py-4 sm:py-8 space-y-8 sm:space-y-14">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Mobile Compact Back + Badges */}
      <div className="flex md:hidden items-center justify-between gap-2">
        <Link
          href="/books"
          className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-[#141414] active:scale-95 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Catalog</span>
        </Link>
        <div className="flex items-center gap-1.5">
          {categories[0]?.categories && (
            <Link
              href={`/categories/${categories[0].categories.slug}`}
              className="rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-[#0A66A6]"
            >
              {categories[0].categories.name}
            </Link>
          )}
          {book.is_staff_pick && (
            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#D91B5C] text-white">
              Staff Pick
            </span>
          )}
        </div>
      </div>

      {/* Desktop Breadcrumb */}
      <nav aria-label="Breadcrumb" className="hidden md:flex items-center gap-1.5 text-xs text-zinc-500">
        <Link href="/" className="hover:text-[#0A66A6]">Home</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link href="/books" className="hover:text-[#0A66A6]">Books</Link>
        {categories[0]?.categories && (
          <>
            <ChevronRight className="w-3.5 h-3.5" />
            <Link href={`/categories/${categories[0].categories.slug}`} className="hover:text-[#0A66A6]">
              {categories[0].categories.name}
            </Link>
          </>
        )}
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-[#141414] font-medium truncate">{book.title}</span>
      </nav>

      {/* Main Product Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-10 items-start">
        {/* Mobile Side-by-Side Hero (Cover + Title + Author) */}
        <div className="md:hidden rounded-3xl bg-white p-3.5 shadow-[0_6px_20px_rgba(15,23,42,0.06)] border border-slate-100 flex items-start gap-3.5">
          <div
            style={{ width: 112, height: 162 }}
            className="shrink-0 rounded-2xl overflow-hidden bg-slate-100 shadow-md"
          >
            {coverUrl ? (
              <img src={coverUrl} alt={book.title} className="w-full h-full object-cover block" />
            ) : (
              <div className="w-full h-full flex items-center justify-center p-2 text-center bg-gradient-to-br from-sky-50 to-rose-50">
                <span className="font-serif text-xs font-semibold text-[#0A66A6] line-clamp-3">
                  {book.title}
                </span>
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-1.5 py-0.5">
            <h1 className="font-serif text-xl font-bold text-[#141414] leading-snug">
              {book.title}
            </h1>
            {book.subtitle && (
              <p className="text-xs text-slate-500 line-clamp-2">{book.subtitle}</p>
            )}
            {contributors.length > 0 && (
              <div className="text-xs text-slate-700 pt-0.5">
                By{" "}
                {contributors.map(
                  (c, idx) =>
                    c.authors && (
                      <span key={c.authors.id}>
                        {idx > 0 && ", "}
                        <Link
                          href={`/authors/${c.authors.slug}`}
                          className="font-semibold text-[#0A66A6]"
                        >
                          {c.authors.name}
                        </Link>
                      </span>
                    )
                )}
              </div>
            )}
            <div className="flex flex-wrap gap-1.5 pt-1 text-[10px] font-semibold text-slate-500">
              {book.language && (
                <span className="rounded-full bg-slate-100 px-2 py-0.5 uppercase">
                  {book.language}
                </span>
              )}
              {book.publication_year && (
                <span className="rounded-full bg-slate-100 px-2 py-0.5">
                  {book.publication_year}
                </span>
              )}
              {book.page_count && (
                <span className="rounded-full bg-slate-100 px-2 py-0.5">
                  {book.page_count} pages
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Desktop Left: Cover */}
        <div className="hidden md:block lg:col-span-4 xl:col-span-3">
          <div className="clay-surface p-3 max-w-sm mx-auto">
            <div className="aspect-[2/3] w-full rounded-2xl overflow-hidden bg-zinc-50">
              {coverUrl ? (
                <img src={coverUrl} alt={book.title} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center p-6 text-center bg-gradient-to-br from-sky-50 to-rose-50">
                  <span className="font-serif text-2xl font-semibold text-[#0A66A6]">{book.title}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Desktop Header + Shared Details & Buy Box */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-6">
          <div className="hidden md:block space-y-2">
            <div className="flex flex-wrap gap-2">
              {categories.map(
                (c) =>
                  c.categories && (
                    <Link
                      key={c.categories.id}
                      href={`/categories/${c.categories.slug}`}
                      className="clay-pill px-3 py-1 text-xs font-semibold text-[#0A66A6] hover:bg-sky-50"
                    >
                      {c.categories.name}
                    </Link>
                  )
              )}
              {book.is_staff_pick && (
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#D91B5C] text-white">
                  Staff Pick
                </span>
              )}
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#141414] leading-tight">
              {book.title}
            </h1>
            {book.subtitle && <p className="text-lg text-zinc-600">{book.subtitle}</p>}

            {contributors.length > 0 && (
              <div className="text-sm text-zinc-700 pt-1">
                By{" "}
                {contributors.map(
                  (c, idx) =>
                    c.authors && (
                      <span key={c.authors.id}>
                        {idx > 0 && ", "}
                        <Link href={`/authors/${c.authors.slug}`} className="font-semibold text-[#0A66A6] hover:underline">
                          {c.authors.name}
                        </Link>
                      </span>
                    )
                )}
              </div>
            )}
          </div>

          <BookDetailClient
            bookId={book.id}
            editions={editions}
            initialWishlisted={Boolean(wishlistRow)}
            synopsis={book.synopsis}
            details={{
              language: book.language,
              publisher: (book.publishers as unknown as { name: string } | null)?.name || "Gulzar Press",
              year: book.publication_year || "—",
              pages: book.page_count || "—",
            }}
          />
        </div>
      </div>

      {/* Reader Reviews */}
      <section className="pt-8 border-t border-zinc-200 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl font-semibold text-[#141414]">
            Reader Reviews ({(reviews ?? []).length})
          </h2>
          <Link href="/account/reviews" className="clay-pill px-4 py-2 text-xs font-semibold text-[#0A66A6]">
            Write a Review
          </Link>
        </div>
        {(reviews ?? []).length === 0 ? (
          <div className="clay-surface p-8 text-center text-sm text-zinc-500">
            No approved reviews yet. Be the first reader to share your thoughts!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(reviews ?? []).map((r) => (
              <div key={r.id} className="clay-card p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1 text-amber-400">
                    {Array.from({ length: r.rating }).map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                  <span className="text-xs text-zinc-500">
                    {(r.profiles as unknown as { full_name: string } | null)?.full_name || "Reader"}
                  </span>
                </div>
                {r.title && <div className="font-semibold text-sm">{r.title}</div>}
                {r.body && <p className="text-sm text-zinc-700">{r.body}</p>}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Related Books */}
      {relatedCards.length > 0 && (
        <section className="pt-6 border-t border-zinc-200 space-y-5">
          <h2 className="font-serif text-2xl font-semibold text-[#141414]">You Might Also Enjoy</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {relatedCards.map((b) => (
              <BookCard key={b.id} book={b} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function BookDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<div className="w-full max-w-[1600px] mx-auto px-4 py-12 text-sm text-zinc-500">Loading book...</div>}>
      <BookDetailWrapper params={params} />
    </Suspense>
  );
}

async function BookDetailWrapper({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <BookDetailContent slug={slug} />;
}
