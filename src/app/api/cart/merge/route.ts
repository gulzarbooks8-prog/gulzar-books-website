import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient, createAdminClient } from "@/lib/supabase/server";

export async function POST() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: true, merged: 0 });

  const cookieStore = await cookies();
  const guestToken = cookieStore.get("gulzar_guest_cart")?.value;
  if (!guestToken) return NextResponse.json({ ok: true, merged: 0 });

  const admin = createAdminClient();
  const { data: guestCart } = await admin
    .from("carts")
    .select("id, cart_items (edition_id, quantity)")
    .eq("guest_token", guestToken)
    .single();

  if (!guestCart) return NextResponse.json({ ok: true, merged: 0 });

  let { data: userCart } = await admin
    .from("carts")
    .select("id")
    .eq("user_id", user.id)
    .single();

  if (!userCart) {
    const { data: created } = await admin
      .from("carts")
      .insert({ user_id: user.id })
      .select("id")
      .single();
    userCart = created;
  }

  let merged = 0;
  if (userCart) {
    const items = (guestCart.cart_items as unknown as Array<{ edition_id: string; quantity: number }>) ?? [];
    for (const item of items) {
      const { data: existing } = await admin
        .from("cart_items")
        .select("id, quantity")
        .eq("cart_id", userCart.id)
        .eq("edition_id", item.edition_id)
        .single();

      if (existing) {
        await admin
          .from("cart_items")
          .update({ quantity: existing.quantity + item.quantity })
          .eq("id", existing.id);
      } else {
        await admin.from("cart_items").insert({
          cart_id: userCart.id,
          edition_id: item.edition_id,
          quantity: item.quantity,
        });
      }
      merged++;
    }
    await admin.from("carts").delete().eq("id", guestCart.id);
  }

  const res = NextResponse.json({ ok: true, merged });
  res.cookies.delete("gulzar_guest_cart");
  return res;
}
