import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { BookCard } from "@/components/BookCard";
import { mapBookToCard } from "@/lib/catalog";

async function AuthorContent({ slug }: { slug: string }) {
  await connection();
  const supabase = await createClient();
  const { data: author } = await supabase.from("authors").select("*").eq("slug", slug).single();
  if (!author) notFound();

  const { data: links } = await supabase
    .from("book_contributors")
    .select(`
      books!inner (
        id, title, subtitle, slug, status, is_staff_pick,
        editions (id, format, price_minor, currency, status, is_sellable, is_lendable, stock_levels (on_hand, reserved), library_copies (status)),
        book_contributors (authors (name)),
        book_media (media_role, media_assets (object_key))
      )
    `)
    .eq("author_id", author.id)
    .eq("books.status", "published");

  const cards = (links ?? []).map((l) => mapBookToCard(l.books as unknown as Record<string, unknown>));

  return (
    <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12 py-8 space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold">{author.name}</h1>
        {author.bio && <p className="text-sm text-zinc-600 mt-2 max-w-2xl">{author.bio}</p>}
      </div>
      {cards.length === 0 ? (
        <p className="text-sm text-zinc-500">No published works by this contributor yet.</p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {cards.map((b) => <BookCard key={b.id} book={b} />)}
        </div>
      )}
    </div>
  );
}

export default function AuthorPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-12 text-sm text-zinc-500">Loading author...</div>}>
      <AuthorWrapper params={params} />
    </Suspense>
  );
}

async function AuthorWrapper({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <AuthorContent slug={slug} />;
}
