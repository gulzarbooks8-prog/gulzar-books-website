import { BookCardData } from "@/components/BookCard";

export function mapBookToCard(b: Record<string, unknown>): BookCardData {
  const editions = (b.editions as Array<{
    id?: string;
    price_minor: number;
    currency: string;
    format: string;
    status: string;
    is_sellable: boolean;
    is_lendable?: boolean;
    stock_levels?: { on_hand: number; reserved: number } | null;
    library_copies?: Array<{ status: string }> | null;
  }> | null) ?? [];

  const publishedEds = editions.filter((e) => e.status === "published");
  const sellableEds = publishedEds.filter((e) => e.is_sellable);
  const inStockSellable = sellableEds.filter((e) => {
    const isDigital = e.format === "ebook_pdf" || e.format === "ebook_epub";
    if (isDigital) return true;
    const avail = e.stock_levels
      ? Math.max(0, e.stock_levels.on_hand - e.stock_levels.reserved)
      : 0;
    return avail > 0;
  });
  const sortedSellable = [...(inStockSellable.length > 0 ? inStockSellable : sellableEds)].sort(
    (a, c) => a.price_minor - c.price_minor
  );
  const defaultEditionId =
    inStockSellable.length > 0 ? sortedSellable[0]?.id ?? null : null;
  const sellablePrices = sellableEds.map((e) => e.price_minor);
  const lowestPriceMinor =
    sellablePrices.length > 0 ? Math.min(...sellablePrices) : null;

  let stockLabel = "Available";
  let stockTone: "in" | "low" | "out" | "digital" = "in";

  const printEds = sellableEds.filter(
    (e) => e.format === "print_paperback" || e.format === "print_hardcover"
  );
  const digitalEds = sellableEds.filter(
    (e) => e.format === "ebook_pdf" || e.format === "ebook_epub"
  );
  const lendingEds = publishedEds.filter(
    (e) => e.format === "lending_copy" || e.is_lendable
  );

  if (printEds.length > 0) {
    const totalAvail = printEds.reduce((sum, e) => {
      const avail = e.stock_levels
        ? Math.max(0, e.stock_levels.on_hand - e.stock_levels.reserved)
        : 0;
      return sum + avail;
    }, 0);
    if (totalAvail === 0) {
      stockLabel = "Out of stock";
      stockTone = "out";
    } else if (totalAvail <= 5) {
      stockLabel = `Only ${totalAvail} left`;
      stockTone = "low";
    } else {
      stockLabel = `${totalAvail} in stock`;
      stockTone = "in";
    }
  } else if (digitalEds.length > 0) {
    stockLabel = "Instant eBook";
    stockTone = "digital";
  } else if (lendingEds.length > 0) {
    const availCopies = lendingEds.reduce(
      (sum, e) => sum + (e.library_copies ?? []).filter((c) => c.status === "available").length,
      0
    );
    if (availCopies > 0) {
      stockLabel = `${availCopies} copy avail.`;
      stockTone = "in";
    } else {
      stockLabel = "Queue only";
      stockTone = "low";
    }
  }

  const media = (b.book_media as Array<{
    media_role: string;
    media_assets?: { object_key: string } | null;
  }> | null) ?? [];
  const cover = media.find((m) => m.media_role === "cover");

  const contributors = (b.book_contributors as Array<{
    authors?: { name: string } | null;
  }> | null) ?? [];
  const authorName = contributors[0]?.authors?.name ?? null;

  return {
    id: String(b.id),
    slug: String(b.slug),
    title: String(b.title),
    subtitle: b.subtitle ? String(b.subtitle) : null,
    is_staff_pick: Boolean(b.is_staff_pick),
    authorName,
    coverKey: cover?.media_assets?.object_key ?? null,
    lowestPriceMinor,
    currency: publishedEds[0]?.currency ?? "PKR",
    formats: Array.from(new Set(publishedEds.map((e) => e.format))),
    stockLabel,
    stockTone,
    defaultEditionId,
  };
}
