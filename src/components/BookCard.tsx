import Link from "next/link";
import { formatMoney, formatEditionLabel } from "@/lib/format";
import { getPublicMediaUrl } from "@/lib/r2";
import {
  BookCardAddButton,
  BookCardWishlistButton,
} from "@/components/BookCardActions";

export interface BookCardData {
  id: string;
  slug: string;
  title: string;
  subtitle?: string | null;
  is_staff_pick?: boolean;
  authorName?: string | null;
  coverKey?: string | null;
  lowestPriceMinor?: number | null;
  currency?: string;
  formats?: string[];
  stockLabel?: string;
  stockTone?: "in" | "low" | "out" | "digital";
  defaultEditionId?: string | null;
}

const STOCK_CLASSES: Record<NonNullable<BookCardData["stockTone"]>, string> = {
  in: "bg-lime-50 text-[#4D7C0F]",
  low: "bg-amber-50 text-amber-700",
  out: "bg-rose-50 text-[#D91B5C]",
  digital: "bg-sky-50 text-[#0A66A6]",
};

export function BookCard({
  book,
  hideActions = false,
}: {
  book: BookCardData;
  hideActions?: boolean;
}) {
  const coverUrl = book.coverKey ? getPublicMediaUrl(book.coverKey) : null;
  const tone = book.stockTone ?? "in";
  const priceText =
    book.lowestPriceMinor != null
      ? formatMoney(book.lowestPriceMinor, book.currency ?? "PKR")
      : "Lending";

  return (
    <div className="clay-card group flex flex-col overflow-hidden hover:border-[#0095D9] relative">
      <div className="aspect-[2/3] w-full bg-zinc-50 relative overflow-hidden">
        <Link href={`/books/${book.slug}`} className="block w-full h-full">
          {coverUrl ? (
            <img
              src={coverUrl}
              alt={book.title}
              className="w-full h-full object-cover group-hover:scale-[1.03] transition duration-300"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-gradient-to-br from-sky-50 via-white to-rose-50">
              <span className="font-serif font-semibold text-sm text-[#141414] line-clamp-3">
                {book.title}
              </span>
            </div>
          )}
        </Link>

        {book.is_staff_pick && (
          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#D91B5C] text-white shadow-xs pointer-events-none">
            Staff Pick
          </span>
        )}

        {!hideActions && <BookCardWishlistButton bookId={book.id} />}

        {book.stockLabel && (
          <span
            className={`absolute bottom-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-semibold shadow-xs pointer-events-none ${STOCK_CLASSES[tone]}`}
          >
            {book.stockLabel}
          </span>
        )}
      </div>

      <div className="p-3 flex-1 flex flex-col justify-between gap-1.5 bg-white">
        <Link href={`/books/${book.slug}`} className="block">
          <h3 className="font-serif font-semibold text-sm text-[#141414] line-clamp-2 group-hover:text-[#0A66A6]">
            {book.title}
          </h3>
          {book.authorName && (
            <p className="text-[11px] text-zinc-500 mt-0.5 truncate">{book.authorName}</p>
          )}
        </Link>

        <div className="pt-2 border-t border-zinc-100">
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-xs font-bold text-[#0A66A6]">{priceText}</span>
            {book.formats && book.formats.length > 0 && (
              <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-sky-50 text-[#0A66A6] truncate">
                {formatEditionLabel(book.formats[0])}
              </span>
            )}
          </div>

          {!hideActions &&
            (book.defaultEditionId ? (
              <BookCardAddButton
                editionId={book.defaultEditionId}
                title={book.title}
                coverUrl={coverUrl}
                priceText={priceText}
              />
            ) : (
              <Link
                href={`/books/${book.slug}`}
                className="w-full mt-2 py-2 px-3 rounded-xl clay-pill text-xs font-semibold text-[#0A66A6] inline-flex items-center justify-center hover:bg-sky-50"
              >
                Reserve / Details
              </Link>
            ))}
        </div>
      </div>
    </div>
  );
}
