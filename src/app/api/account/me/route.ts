import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient, createAdminClient } from "@/lib/supabase/server";

const GUEST_COOKIE = "gulzar_guest_cart";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const admin = createAdminClient();

  let cartCount = 0;
  let wishlistCount = 0;

  if (user) {
    const [{ data: profile }, { count: wishCount }, { data: cart }] = await Promise.all([
      admin.from("profiles").select("full_name, avatar_asset_id").eq("id", user.id).single(),
      admin
        .from("wishlist_items")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id),
      admin.from("carts").select("id").eq("user_id", user.id).maybeSingle(),
    ]);

    wishlistCount = wishCount ?? 0;

    if (cart?.id) {
      const { data: items } = await admin
        .from("cart_items")
        .select("quantity")
        .eq("cart_id", cart.id);
      cartCount = (items ?? []).reduce((sum, it) => sum + (it.quantity ?? 0), 0);
    }

    return NextResponse.json(
      {
        user: {
          id: user.id,
          email: user.email ?? "",
          fullName: profile?.full_name || user.email?.split("@")[0] || "Reader",
          avatarAssetId: profile?.avatar_asset_id ?? null,
        },
        wishlistCount,
        cartCount,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  // Guest cart count
  const cookieStore = await cookies();
  const token = cookieStore.get(GUEST_COOKIE)?.value;
  if (token) {
    const { data: cart } = await admin
      .from("carts")
      .select("id")
      .eq("guest_token", token)
      .maybeSingle();
    if (cart?.id) {
      const { data: items } = await admin
        .from("cart_items")
        .select("quantity")
        .eq("cart_id", cart.id);
      cartCount = (items ?? []).reduce((sum, it) => sum + (it.quantity ?? 0), 0);
    }
  }

  return NextResponse.json(
    { user: null, wishlistCount: 0, cartCount },
    { headers: { "Cache-Control": "no-store" } }
  );
}
