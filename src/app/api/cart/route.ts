import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import crypto from "node:crypto";
import { createClient, createAdminClient } from "@/lib/supabase/server";

const GUEST_COOKIE = "gulzar_guest_cart";

async function resolveCartId(createIfMissing: boolean): Promise<{ cartId: string | null; guestToken?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const admin = createAdminClient();

  if (user) {
    const { data: existing } = await admin
      .from("carts")
      .select("id")
      .eq("user_id", user.id)
      .single();
    if (existing) return { cartId: existing.id };
    if (!createIfMissing) return { cartId: null };
    const { data: created } = await admin
      .from("carts")
      .insert({ user_id: user.id })
      .select("id")
      .single();
    return { cartId: created?.id ?? null };
  }

  const cookieStore = await cookies();
  let token = cookieStore.get(GUEST_COOKIE)?.value;
  if (token) {
    const { data: existing } = await admin
      .from("carts")
      .select("id")
      .eq("guest_token", token)
      .single();
    if (existing) return { cartId: existing.id };
  }

  if (!createIfMissing) return { cartId: null };
  token = crypto.randomBytes(24).toString("hex");
  const { data: created } = await admin
    .from("carts")
    .insert({ guest_token: token })
    .select("id")
    .single();
  return { cartId: created?.id ?? null, guestToken: token };
}

export async function GET() {
  const { cartId } = await resolveCartId(false);
  if (!cartId) return NextResponse.json({ items: [] });

  const admin = createAdminClient();
  const { data } = await admin
    .from("cart_items")
    .select(`
      id, quantity, edition_id,
      editions (
        id, format, price_minor, currency, is_sellable,
        books (id, title, slug, book_media (media_role, media_assets (object_key))),
        stock_levels (on_hand, reserved)
      )
    `)
    .eq("cart_id", cartId)
    .order("created_at");

  return NextResponse.json({ items: data ?? [] });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const editionId = String(body?.editionId ?? "");
  const quantity = Math.max(1, Math.round(Number(body?.quantity ?? 1)));
  if (!editionId) {
    return NextResponse.json({ error: "editionId is required" }, { status: 400 });
  }

  const { cartId, guestToken } = await resolveCartId(true);
  if (!cartId) {
    return NextResponse.json({ error: "Could not initialize cart" }, { status: 500 });
  }

  const admin = createAdminClient();
  const { data: existing } = await admin
    .from("cart_items")
    .select("id, quantity")
    .eq("cart_id", cartId)
    .eq("edition_id", editionId)
    .single();

  if (existing) {
    await admin
      .from("cart_items")
      .update({ quantity: existing.quantity + quantity })
      .eq("id", existing.id);
  } else {
    await admin.from("cart_items").insert({ cart_id: cartId, edition_id: editionId, quantity });
  }

  const res = NextResponse.json({ ok: true });
  if (guestToken) {
    res.cookies.set(GUEST_COOKIE, guestToken, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  return res;
}

export async function PATCH(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const itemId = String(body?.itemId ?? "");
  const quantity = Math.round(Number(body?.quantity ?? 1));
  const { cartId } = await resolveCartId(false);
  if (!cartId || !itemId) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const admin = createAdminClient();
  if (quantity <= 0) {
    await admin.from("cart_items").delete().eq("id", itemId).eq("cart_id", cartId);
  } else {
    await admin.from("cart_items").update({ quantity }).eq("id", itemId).eq("cart_id", cartId);
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const itemId = req.nextUrl.searchParams.get("itemId") ?? "";
  const { cartId } = await resolveCartId(false);
  if (!cartId || !itemId) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const admin = createAdminClient();
  await admin.from("cart_items").delete().eq("id", itemId).eq("cart_id", cartId);
  return NextResponse.json({ ok: true });
}
