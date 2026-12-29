import Link from "next/link";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { BookCard } from "@/components/BookCard";
import { mapBookToCard } from "@/lib/catalog";
import { WishlistCardActions } from "@/components/WishlistCardActions";
import { Heart } from "lucide-react";

export default async function AccountWishlistPage() {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: items } = await supabase
    .from("wishlist_items")
    .select(`
      books (
        id, title, subtitle, slug, is_staff_pick,
        editions (id, format, price_minor, currency, status, is_sellable, is_lendable, stock_levels (on_hand, reserved), library_copies (status)),
        book_contributors (authors (name)),
        book_media (media_role, media_assets (object_key))
      )
    `)
    .eq("user_id", user!.id);

  const rawBooks = (items ?? []).map((i) => i.books).filter(Boolean) as unknown as Array<Record<string, unknown>>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#141414]">Saved Wishlist</h1>
          <p className="text-sm text-zinc-600 mt-0.5">Save titles for later and move them to your cart anytime.</p>
        </div>
        <span className="clay-pill px-4 py-1.5 text-xs font-semibold text-[#D91B5C]">
          {rawBooks.length} Saved
        </span>
      </div>

      {rawBooks.length === 0 ? (
        <div className="clay-surface p-12 text-center space-y-3">
          <Heart className="w-10 h-10 text-[#D91B5C] mx-auto" />
          <h2 className="font-serif text-xl font-semibold">Your wishlist is empty</h2>
          <Link href="/books" className="clay-btn-primary inline-block px-5 py-2.5 text-xs font-semibold">
            Discover Books
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
          {rawBooks.map((raw) => {
            const card = mapBookToCard(raw);
            const eds = (raw.editions as Array<{ id: string; is_sellable: boolean; status: string }>) ?? [];
            const firstSellable = eds.find((e) => e.is_sellable && e.status === "published")?.id ?? null;
            return (
              <div key={card.id} className="flex flex-col justify-between gap-2 h-full">
                <div className="flex-1">
                  <BookCard book={card} hideActions />
                </div>
                <WishlistCardActions
                  bookId={card.id}
                  slug={card.slug}
                  firstSellableEditionId={firstSellable}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
