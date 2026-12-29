import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const bookId = String(body?.bookId ?? "");
  const rating = Math.min(5, Math.max(1, Math.round(Number(body?.rating ?? 5))));
  const title = body?.title ? String(body.title).slice(0, 120) : null;
  const reviewBody = body?.body ? String(body.body).slice(0, 2000) : null;

  if (!bookId) return NextResponse.json({ error: "bookId required" }, { status: 400 });

  const { data, error } = await supabase
    .from("reviews")
    .upsert({
      book_id: bookId,
      user_id: user.id,
      rating,
      title,
      body: reviewBody,
      status: "pending",
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ review: data }, { status: 201 });
}
