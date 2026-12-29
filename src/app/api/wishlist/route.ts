import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const bookId = String(body?.bookId ?? "");
  if (!bookId) return NextResponse.json({ error: "bookId is required" }, { status: 400 });

  const { data: existing } = await supabase
    .from("wishlist_items")
    .select("book_id")
    .eq("user_id", user.id)
    .eq("book_id", bookId)
    .single();

  if (existing) {
    await supabase.from("wishlist_items").delete().eq("user_id", user.id).eq("book_id", bookId);
    return NextResponse.json({ saved: false });
  } else {
    await supabase.from("wishlist_items").insert({ user_id: user.id, book_id: bookId });
    return NextResponse.json({ saved: true });
  }
}
