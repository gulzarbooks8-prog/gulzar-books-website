import { NextRequest, NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { sendTransactionalEmail } from "@/lib/email";
import { formatDateLocal, formatMoney } from "@/lib/format";

function isQuettaCity(city: string) {
  const c = city.trim().toLowerCase();
  return c === "quetta" || c === "کویته" || c === "کوئٹہ";
}

function addMonthsExact(date: Date, months: number): Date {
  const d = new Date(date.getTime());
  const targetMonth = d.getMonth() + months;
  d.setMonth(targetMonth);
  return d;
}

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const planId = String(body?.planId ?? "").trim();
  const fulfillmentMethod = body?.fulfillmentMethod === "delivery" ? "delivery" : "pickup";
  const deliveryCity = String(body?.deliveryCity ?? "").trim();
  const deliveryAddress = String(body?.deliveryAddress ?? "").trim();
  const contactPhone = String(body?.contactPhone ?? "").trim();
  const notes = String(body?.notes ?? "").trim();

  if (!contactPhone) {
    return NextResponse.json({ error: "Contact phone number is required." }, { status: 400 });
  }

  if (fulfillmentMethod === "delivery") {
    if (!deliveryCity || !deliveryAddress) {
      return NextResponse.json(
        { error: "Delivery city and full street address are required." },
        { status: 400 }
      );
    }
    if (!isQuettaCity(deliveryCity)) {
      return NextResponse.json(
        {
          error:
            "This physical library card is only available in Quetta. It is not required or delivered in other cities.",
        },
        { status: 400 }
      );
    }
  }

  const admin = createAdminClient();
  const [{ data: card }, { data: kyc }, { data: plan }] = await Promise.all([
    admin.from("library_cards").select("id, card_number").eq("user_id", user.id).single(),
    admin.from("kyc_verifications").select("status").eq("user_id", user.id).maybeSingle(),
    planId
      ? admin
          .from("library_card_plans")
          .select("*")
          .eq("id", planId)
          .eq("is_active", true)
          .maybeSingle()
      : admin
          .from("library_card_plans")
          .select("*")
          .eq("is_active", true)
          .order("sort_order", { ascending: true })
          .limit(1)
          .maybeSingle(),
  ]);

  if (!card) {
    return NextResponse.json({ error: "Library card record not found." }, { status: 404 });
  }

  if (!plan) {
    return NextResponse.json({ error: "Selected library card plan is unavailable." }, { status: 400 });
  }

  if (kyc?.status !== "approved") {
    return NextResponse.json(
      {
        error: `Please complete and get your Student/Reader KYC approved first before ordering your ${plan.name}.`,
      },
      { status: 403 }
    );
  }

  const startDate = new Date();
  const endDate = addMonthsExact(startDate, plan.duration_months);
  const fullAddress =
    fulfillmentMethod === "delivery" ? `${deliveryAddress}, ${deliveryCity}` : null;

  const { data: requestRow, error: insErr } = await admin
    .from("library_card_requests")
    .insert({
      user_id: user.id,
      card_id: card.id,
      plan_id: plan.id,
      duration_days: plan.duration_days,
      request_type: "membership_plan",
      fee_minor: plan.price_minor,
      currency: plan.currency || "PKR",
      fulfillment_method: fulfillmentMethod,
      delivery_address: fullAddress,
      contact_phone: contactPhone,
      payment_status: "pending",
      status: "requested",
      notes: notes || null,
    })
    .select("*")
    .single();

  if (insErr) return NextResponse.json({ error: insErr.message }, { status: 400 });

  await admin
    .from("library_cards")
    .update({
      plan_id: plan.id,
      duration_days: plan.duration_days,
      membership_status: "pending_payment",
      membership_started_at: startDate.toISOString(),
      membership_expires_at: endDate.toISOString(),
      membership_fee_minor: plan.price_minor,
    })
    .eq("id", card.id);

  const feeFormatted = formatMoney(plan.price_minor, plan.currency || "PKR");

  await admin.from("notifications").insert({
    user_id: user.id,
    type: "library_card",
    title: `${plan.name} Ordered (${feeFormatted})`,
    body: `Your ${plan.name} & printed PVC card (${card.card_number}) for ${formatDateLocal(startDate)} – ${formatDateLocal(endDate)} has been received. Fee: ${feeFormatted}.`,
  });

  await sendTransactionalEmail({
    to: user.email,
    subject: `Gulzar Books — ${plan.name} Order (${card.card_number})`,
    heading: `Your ${plan.name} Order is Received`,
    bodyHtml: `<p>Thank you! We received your order for the <strong>${plan.name} (${feeFormatted})</strong>, which includes your printed PVC card and ${plan.duration_months} months of free home book borrowing in Quetta.</p>
      <p><strong>Card Number:</strong> ${card.card_number}<br/>
      <strong>Plan:</strong> ${plan.name} (${plan.duration_days} days)<br/>
      <strong>Start Date:</strong> ${formatDateLocal(startDate)}<br/>
      <strong>Expiry Date:</strong> ${formatDateLocal(endDate)}<br/>
      <strong>Fulfillment:</strong> ${fulfillmentMethod === "pickup" ? "Store Pickup (Quetta)" : `Quetta Home Delivery (${fullAddress})`}</p>`,
    ctaLabel: "View My Library Card",
    ctaUrl: "/account/card",
  });

  return NextResponse.json(
    {
      request: requestRow,
      plan,
      membership_started_at: startDate.toISOString(),
      membership_expires_at: endDate.toISOString(),
    },
    { status: 201 }
  );
}
