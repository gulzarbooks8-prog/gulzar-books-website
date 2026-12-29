import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { normalizeSearchText } from "@/lib/format";

export async function GET(req: NextRequest) {
  const supabase = await createClient();
  const q = req.nextUrl.searchParams.get("q") ?? "";
  const category = req.nextUrl.searchParams.get("category") ?? "";
  const language = req.nextUrl.searchParams.get("language") ?? "";
  const format = req.nextUrl.searchParams.get("format") ?? "";
  const sort = req.nextUrl.searchParams.get("sort") ?? "newest";
  const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") ?? 1));
  const limit = 24;
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  let query = supabase
    .from("books")
    .select(
      `
      id, title, subtitle, slug, language, published_at, is_featured, is_staff_pick,
      editions (id, format, price_minor, currency, is_sellable, is_lendable, status, stock_levels (on_hand, reserved)),
      book_contributors (role, authors (id, name, slug)),
      book_categories (categories (id, name, slug)),
      book_media (media_role, media_assets (object_key))
    `,
      { count: "exact" }
    )
    .eq("status", "published");

  if (q.trim()) {
    query = query.ilike("search_text", `%${normalizeSearchText(q)}%`);
  }
  if (language) {
    query = query.eq("language", language);
  }
  if (sort === "title") {
    query = query.order("title", { ascending: true });
  } else {
    query = query.order("published_at", { ascending: false, nullsFirst: false });
  }

  const { data, count, error } = await query.range(from, to);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  let books = data ?? [];
  if (category) {
    books = books.filter((b) =>
      (b.book_categories as unknown as Array<{ categories?: { slug: string } | null }>).some(
        (bc) => bc.categories?.slug === category
      )
    );
  }
  if (format) {
    books = books.filter((b) =>
      (b.editions as unknown as Array<{ format: string; status: string }>).some(
        (e) => e.format === format && e.status === "published"
      )
    );
  }

  return NextResponse.json({ books, total: count ?? books.length, page, limit });
}
