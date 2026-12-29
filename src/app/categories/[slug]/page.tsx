import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { BookCard } from "@/components/BookCard";
import { MobileCatalogView } from "@/components/MobileCatalogView";
import { mapBookToCard } from "@/lib/catalog";

async function CategoryContent({ slug }: { slug: string }) {
  await connection();
  const supabase = await createClient();
  const { data: cat } = await supabase.from("categories").select("*").eq("slug", slug).single();
  if (!cat) notFound();

  const { data: links } = await supabase
    .from("book_categories")
    .select(`
      books!inner (
        id, title, subtitle, slug, status, is_staff_pick,
        editions (id, format, price_minor, currency, status, is_sellable, is_lendable, stock_levels (on_hand, reserved), library_copies (status)),
        book_contributors (authors (name)),
        book_media (media_role, media_assets (object_key))
      )
    `)
    .eq("category_id", cat.id)
    .eq("books.status", "published");

  const cards = (links ?? []).map((l) => mapBookToCard(l.books as unknown as Record<string, unknown>));
  const mobileBooks = cards.map((c) => ({ ...c, categorySlugs: [slug] }));

  return (
    <>
      <MobileCatalogView
        title={cat.name}
        subtitle={cat.description ?? `${cards.length} books in ${cat.name}`}
        backHref="/books"
        books={mobileBooks}
      />
      <div className="hidden md:block w-full max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12 py-8 space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold">{cat.name}</h1>
        {cat.description && <p className="text-sm text-zinc-600 mt-1">{cat.description}</p>}
      </div>
      {cards.length === 0 ? (
        <p className="text-sm text-zinc-500">No published books in this category yet.</p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {cards.map((b) => <BookCard key={b.id} book={b} />)}
        </div>
      )}
      </div>
    </>
  );
}

export default function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-12 text-sm text-zinc-500">Loading category...</div>}>
      <CategoryWrapper params={params} />
    </Suspense>
  );
}

async function CategoryWrapper({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <CategoryContent slug={slug} />;
}
