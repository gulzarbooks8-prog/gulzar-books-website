import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { calculateQuote, PromotionInput, QuoteLineInput } from "@/lib/promotions";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const itemsInput = Array.isArray(body?.items) ? body.items : [];
  const couponCode = body?.couponCode ? String(body.couponCode).trim().toUpperCase() : null;
  const fulfillmentMethod = (body?.fulfillmentMethod ?? "shipping") as
    | "shipping"
    | "pickup"
    | "digital_only"
    | "mixed";

  if (itemsInput.length === 0) {
    return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
  }

  const admin = createAdminClient();
  const editionIds = itemsInput.map((i: { editionId: string }) => i.editionId);

  const [{ data: editions }, { data: settings }, { data: activePromos }] = await Promise.all([
    admin
      .from("editions")
      .select("id, book_id, format, sku, price_minor, currency, status, is_sellable, books (title, book_categories (category_id))")
      .in("id", editionIds),
    admin.from("store_settings").select("*").eq("id", 1).single(),
    admin.from("promotions").select("*, promotion_rules (edition_id, category_id)").eq("is_active", true),
  ]);

  const quoteItems: QuoteLineInput[] = [];
  for (const reqItem of itemsInput) {
    const ed = (editions ?? []).find((e) => e.id === reqItem.editionId);
    if (!ed || !ed.is_sellable || ed.status !== "published") {
      return NextResponse.json({ error: "One or more items are unavailable" }, { status: 409 });
    }
    const book = ed.books as unknown as { title: string; book_categories: Array<{ category_id: string }> } | null;
    quoteItems.push({
      editionId: ed.id,
      bookId: ed.book_id,
      categoryIds: (book?.book_categories ?? []).map((c) => c.category_id),
      title: book?.title ?? "Book",
      format: ed.format,
      sku: ed.sku,
      unitPriceMinor: ed.price_minor,
      quantity: Math.max(1, Math.round(Number(reqItem.quantity ?? 1))),
      isDigital: ed.format === "ebook_pdf" || ed.format === "ebook_epub",
    });
  }

  const now = Date.now();
  const promoInputs: PromotionInput[] = [];
  for (const p of activePromos ?? []) {
    if (p.starts_at && new Date(p.starts_at).getTime() > now) continue;
    if (p.ends_at && new Date(p.ends_at).getTime() < now) continue;
    // Check if coupon-gated
    const { data: couponRows } = await admin.from("coupons").select("*").eq("promotion_id", p.id);
    if (couponRows && couponRows.length > 0) {
      if (!couponCode) continue;
      const matched = couponRows.find(
        (c) =>
          c.code === couponCode &&
          c.is_active &&
          (!c.expires_at || new Date(c.expires_at).getTime() >= now) &&
          (c.max_redemptions == null || c.redemptions_count < c.max_redemptions)
      );
      if (!matched) continue;
    }
    const rules = (p.promotion_rules as unknown as Array<{ edition_id: string | null; category_id: string | null }>) ?? [];
    promoInputs.push({
      id: p.id,
      name: p.name,
      discount_type: p.discount_type,
      discount_value: p.discount_value,
      min_spend_minor: p.min_spend_minor,
      max_discount_minor: p.max_discount_minor,
      stackable: p.stackable,
      eligibleEditionIds: rules.map((r) => r.edition_id).filter(Boolean) as string[],
      eligibleCategoryIds: rules.map((r) => r.category_id).filter(Boolean) as string[],
    });
  }

  const hasPhysical = quoteItems.some((i) => !i.isDigital);
  const resolvedFulfillment = !hasPhysical ? "digital_only" : fulfillmentMethod;

  const quote = calculateQuote({
    items: quoteItems,
    promotions: promoInputs,
    shippingMinor: settings?.shipping_flat_minor ?? 0,
    freeShippingThresholdMinor: settings?.free_shipping_threshold_minor,
    fulfillmentMethod: resolvedFulfillment,
  });

  return NextResponse.json({
    quote,
    currency: settings?.currency ?? "PKR",
    fulfillmentMethod: resolvedFulfillment,
  });
}
