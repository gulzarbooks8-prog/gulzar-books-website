import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { normalizeSearchText } from "@/lib/format";
import { BookCard } from "@/components/BookCard";
import { MobileCatalogView } from "@/components/MobileCatalogView";
import { mapBookToCard } from "@/lib/catalog";

async function BooksCatalogContent({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; format?: string; language?: string; sort?: string }>;
}) {
  await connection();
  const sp = await searchParams;
  const supabase = await createClient();

  let query = supabase
    .from("books")
    .select(`
      id, title, subtitle, slug, language, published_at, is_staff_pick,
      editions (id, format, price_minor, currency, status, is_sellable, is_lendable, stock_levels (on_hand, reserved), library_copies (status)),
      book_contributors (authors (name)),
      book_categories (categories (slug)),
      book_media (media_role, media_assets (object_key))
    `)
    .eq("status", "published");

  if (sp.q?.trim()) {
    query = query.ilike("search_text", `%${normalizeSearchText(sp.q)}%`);
  }
  if (sp.language) {
    query = query.eq("language", sp.language);
  }
  if (sp.sort === "title") {
    query = query.order("title", { ascending: true });
  } else {
    query = query.order("published_at", { ascending: false, nullsFirst: false });
  }

  const [{ data: rawBooks }, { data: categories }] = await Promise.all([
    query.limit(60),
    supabase.from("categories").select("id, name, slug").order("sort_order"),
  ]);

  let filtered = rawBooks ?? [];
  if (sp.category) {
    filtered = filtered.filter((b) =>
      (b.book_categories as unknown as Array<{ categories?: { slug: string } | null }>).some(
        (bc) => bc.categories?.slug === sp.category
      )
    );
  }
  if (sp.format) {
    filtered = filtered.filter((b) =>
      (b.editions as unknown as Array<{ format: string; status: string }>).some(
        (e) => e.format === sp.format && e.status === "published"
      )
    );
  }

  const cards = filtered.map((b) => mapBookToCard(b as unknown as Record<string, unknown>));
  const mobileBooks = filtered.map((b) => ({
    ...mapBookToCard(b as unknown as Record<string, unknown>),
    categorySlugs: ((b.book_categories as unknown as Array<{ categories?: { slug: string } | null }>) ?? [])
      .map((bc) => bc.categories?.slug)
      .filter((s): s is string => Boolean(s)),
  }));

  return (
    <>
      <MobileCatalogView
        title={sp.q ? `Search: "${sp.q}"` : "Catalog"}
        books={mobileBooks}
        categories={(categories ?? []).map((c) => ({ id: c.id, name: c.name, slug: c.slug }))}
        initialCategory={sp.category ?? ""}
        initialFormat={sp.format ?? ""}
        initialQuery={sp.q ?? ""}
      />
      <div className="hidden md:block w-full max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12 py-8 space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold">
          {sp.q ? `Search: "${sp.q}"` : "Browse Books"}
        </h1>
        <p className="text-sm text-zinc-600 mt-1">{cards.length} matching titles</p>
      </div>

      <form className="clay-surface p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <input
          type="search"
          name="q"
          defaultValue={sp.q ?? ""}
          placeholder="Title, author, ISBN..."
          className="px-3.5 py-2 rounded-lg border border-zinc-300 text-sm"
        />
        <select
          name="category"
          defaultValue={sp.category ?? ""}
          className="px-3 py-2 rounded-lg border border-zinc-300 text-sm bg-white"
        >
          <option value="">All Categories</option>
          {(categories ?? []).map((c) => (
            <option key={c.id} value={c.slug}>{c.name}</option>
          ))}
        </select>
        <select
          name="format"
          defaultValue={sp.format ?? ""}
          className="px-3 py-2 rounded-lg border border-zinc-300 text-sm bg-white"
        >
          <option value="">All Formats</option>
          <option value="print_paperback">Paperback</option>
          <option value="print_hardcover">Hardcover</option>
          <option value="ebook_pdf">eBook (PDF)</option>
          <option value="ebook_epub">eBook (EPUB)</option>
          <option value="lending_copy">Library Copy</option>
        </select>
        <select
          name="sort"
          defaultValue={sp.sort ?? "newest"}
          className="px-3 py-2 rounded-lg border border-zinc-300 text-sm bg-white"
        >
          <option value="newest">Newest Arrivals</option>
          <option value="title">Title (A–Z)</option>
        </select>
        <button type="submit" className="px-4 py-2 rounded-lg clay-btn-primary text-sm font-medium">
          Apply Filters
        </button>
      </form>

      {cards.length === 0 ? (
        <div className="clay-surface p-12 text-center space-y-3">
          <h2 className="font-serif text-xl font-semibold">No matching books found</h2>
          <p className="text-sm text-zinc-600">
            Try clearing some filters or browsing all categories.
          </p>
          <Link
            href="/books"
            className="inline-block px-5 py-2.5 rounded-full clay-btn-primary text-sm font-medium"
          >
            Reset Filters
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {cards.map((b) => (
            <BookCard key={b.id} book={b} />
          ))}
        </div>
      )}
      </div>
    </>
  );
}

export default function BooksPage(props: {
  searchParams: Promise<{ q?: string; category?: string; format?: string; language?: string; sort?: string }>;
}) {
  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-12 text-sm text-zinc-500">Loading catalog...</div>}>
      <BooksCatalogContent searchParams={props.searchParams} />
    </Suspense>
  );
}
