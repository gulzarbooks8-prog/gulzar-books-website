import { NextRequest, NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { sendTransactionalEmail } from "@/lib/email";
import { formatMoney } from "@/lib/format";
import { calculateQuote, PromotionInput, QuoteLineInput } from "@/lib/promotions";

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const admin = createAdminClient();

  const body = await req.json().catch(() => null);
  const itemsInput = Array.isArray(body?.items) ? body.items : [];
  const couponCode = body?.couponCode ? String(body.couponCode).trim().toUpperCase() : null;
  const idempotencyKey = body?.idempotencyKey ? String(body.idempotencyKey) : null;
  const fulfillmentInput = (body?.fulfillmentMethod ?? "shipping") as "shipping" | "pickup" | "digital_only" | "mixed";
  const paymentMethod = String(body?.paymentMethod ?? "bank_transfer");

  if (itemsInput.length === 0) {
    return NextResponse.json({ error: "No items in order" }, { status: 400 });
  }

  const { data: settings } = await admin.from("store_settings").select("*").eq("id", 1).single();
  if (!settings?.checkout_enabled) {
    return NextResponse.json({ error: "Checkout is currently disabled" }, { status: 403 });
  }

  const editionIds = itemsInput.map((i: { editionId: string }) => i.editionId);
  const [{ data: editions }, { data: activePromos }] = await Promise.all([
    admin
      .from("editions")
      .select("id, book_id, format, sku, price_minor, currency, status, is_sellable, books (title, book_categories (category_id))")
      .in("id", editionIds),
    admin.from("promotions").select("*, promotion_rules (edition_id, category_id)").eq("is_active", true),
  ]);

  const quoteItems: QuoteLineInput[] = [];
  for (const reqItem of itemsInput) {
    const ed = (editions ?? []).find((e) => e.id === reqItem.editionId);
    if (!ed || !ed.is_sellable || ed.status !== "published") {
      return NextResponse.json({ error: "One or more editions are unavailable" }, { status: 409 });
    }
    const isDigital = ed.format === "ebook_pdf" || ed.format === "ebook_epub";
    if (isDigital && !user) {
      return NextResponse.json({ error: "Please sign in to purchase digital editions" }, { status: 401 });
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
      isDigital,
    });
  }

  const hasDigital = quoteItems.some((i) => i.isDigital);
  if (hasDigital && paymentMethod === "cash_on_delivery") {
    return NextResponse.json(
      { error: "Cash on delivery cannot be used for digital ebooks" },
      { status: 400 }
    );
  }

  const now = Date.now();
  const promoInputs: PromotionInput[] = [];
  let matchedCouponId: string | null = null;
  for (const p of activePromos ?? []) {
    if (p.starts_at && new Date(p.starts_at).getTime() > now) continue;
    if (p.ends_at && new Date(p.ends_at).getTime() < now) continue;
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
      matchedCouponId = matched.id;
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
  const resolvedFulfillment = !hasPhysical
    ? "digital_only"
    : hasDigital && fulfillmentInput === "shipping"
      ? "mixed"
      : fulfillmentInput;

  const quote = calculateQuote({
    items: quoteItems,
    promotions: promoInputs,
    shippingMinor: settings.shipping_flat_minor ?? 0,
    freeShippingThresholdMinor: settings.free_shipping_threshold_minor,
    fulfillmentMethod: resolvedFulfillment,
  });

  const rpcItems = quote.lines.map((l) => ({
    edition_id: l.editionId,
    book_id: l.bookId,
    title_snapshot: l.title,
    format_snapshot: l.format,
    sku_snapshot: l.sku,
    quantity: l.quantity,
    unit_price_minor: l.unitPriceMinor,
    discount_minor: l.discountMinor,
    line_total_minor: l.lineTotalMinor,
    is_digital: l.isDigital,
  }));

  const { data: orderId, error: rpcErr } = await admin.rpc("reserve_stock_and_create_order", {
    p_user_id: user?.id ?? null,
    p_guest_email: body?.guestEmail || user?.email || null,
    p_fulfillment_method: resolvedFulfillment,
    p_currency: settings.currency ?? "PKR",
    p_subtotal_minor: quote.subtotalMinor,
    p_discount_minor: quote.discountMinor,
    p_shipping_minor: quote.shippingMinor,
    p_total_minor: quote.totalMinor,
    p_coupon_code: couponCode,
    p_shipping_address: body?.shippingAddress ?? null,
    p_customer_note: body?.customerNote ?? null,
    p_idempotency_key: idempotencyKey,
    p_hold_minutes: settings.hold_minutes ?? 15,
    p_items: rpcItems,
  });

  if (rpcErr) {
    return NextResponse.json({ error: rpcErr.message }, { status: 409 });
  }

  if (matchedCouponId && orderId) {
    await admin.from("coupon_redemptions").insert({
      coupon_id: matchedCouponId,
      user_id: user?.id ?? null,
      order_id: orderId,
    }).then(() => {});
  }

  // Create initial payment attempt
  const { data: attempt } = await admin
    .from("payment_attempts")
    .insert({
      order_id: orderId,
      provider: paymentMethod === "bank_transfer" ? "manual" : paymentMethod,
      method: paymentMethod,
      amount_minor: Math.max(1, quote.totalMinor),
      currency: settings.currency ?? "PKR",
      status: paymentMethod === "bank_transfer" && body?.evidenceAssetId ? "processing" : "created",
      evidence_asset_id: body?.evidenceAssetId ?? null,
    })
    .select("*")
    .single();

  // Clear user cart after order creation
  if (user) {
    const { data: cart } = await admin.from("carts").select("id").eq("user_id", user.id).single();
    if (cart) await admin.from("cart_items").delete().eq("cart_id", cart.id);
  }

  const { data: order } = await admin.from("orders").select("*").eq("id", orderId).single();
  const recipientEmail = body?.guestEmail || user?.email;
  if (order && recipientEmail) {
    await sendTransactionalEmail({
      to: recipientEmail,
      subject: `Gulzar Books — Order ${order.reference} Received`,
      heading: `Order ${order.reference} Confirmed`,
      bodyHtml: `<p>Thank you for your order with Gulzar Books!</p>
        <p><strong>Order Reference:</strong> ${order.reference}<br/>
        <strong>Total:</strong> ${formatMoney(order.total_minor, order.currency || "PKR")}<br/>
        <strong>Fulfillment:</strong> ${String(order.fulfillment_method).replace(/_/g, " ")}</p>`,
      ctaLabel: "Track My Order",
      ctaUrl: `/account/orders/${order.id}`,
    });
  }
  return NextResponse.json({ order, paymentAttempt: attempt }, { status: 201 });
}
