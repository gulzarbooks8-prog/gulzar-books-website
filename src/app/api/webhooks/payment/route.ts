import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { createAdminClient } from "@/lib/supabase/server";
import { env } from "@/lib/env";

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const sig = req.headers.get("x-gulzar-signature") ?? "";

  if (env.paymentWebhookSecret) {
    const expected = crypto
      .createHmac("sha256", env.paymentWebhookSecret)
      .update(rawBody)
      .digest("hex");
    const valid =
      sig.length === expected.length &&
      crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
    if (!valid) {
      return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
    }
  }

  const event = JSON.parse(rawBody || "{}");
  const eventId = String(event?.eventId ?? "");
  const attemptId = String(event?.attemptId ?? "");
  const status = String(event?.status ?? "");
  const amountMinor = Number(event?.amountMinor ?? 0);
  const currency = String(event?.currency ?? "");

  if (!eventId || !attemptId) {
    return NextResponse.json({ error: "Missing eventId or attemptId" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: existingEvent } = await admin
    .from("payment_events")
    .select("id")
    .eq("provider_event_id", eventId)
    .single();

  if (existingEvent) {
    return NextResponse.json({ ok: true, deduplicated: true });
  }

  const { data: attempt } = await admin
    .from("payment_attempts")
    .select("*")
    .eq("id", attemptId)
    .single();

  if (!attempt) {
    return NextResponse.json({ error: "Payment attempt not found" }, { status: 404 });
  }

  await admin.from("payment_events").insert({
    payment_attempt_id: attemptId,
    provider_event_id: eventId,
    event_type: status,
    payload: event,
  });

  if (status === "collected") {
    if (amountMinor !== attempt.amount_minor || currency !== attempt.currency) {
      await admin.from("reconciliation_cases").insert({
        order_id: attempt.order_id,
        payment_attempt_id: attemptId,
        reason: `Mismatched webhook amount/currency: got ${amountMinor} ${currency}, expected ${attempt.amount_minor} ${attempt.currency}`,
      });
      return NextResponse.json({ error: "Amount or currency mismatch" }, { status: 409 });
    }

    await admin.rpc("confirm_payment_collected", {
      p_attempt_id: attemptId,
      p_provider_reference: event?.providerReference || eventId,
      p_actor_id: null,
    });
  } else if (status === "failed") {
    await admin.from("payment_attempts").update({ status: "failed" }).eq("id", attemptId);
  }

  return NextResponse.json({ ok: true });
}
