import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const subject = String(body?.subject ?? "").trim();
  const message = String(body?.body ?? "").trim();
  const orderId = body?.orderId ? String(body.orderId) : null;

  if (!subject || !message) {
    return NextResponse.json({ error: "Subject and message are required" }, { status: 400 });
  }

  const { data: ticket, error: tErr } = await supabase
    .from("tickets")
    .insert({ user_id: user.id, order_id: orderId, subject, status: "open" })
    .select("*")
    .single();

  if (tErr || !ticket) {
    return NextResponse.json({ error: tErr?.message || "Failed to create ticket" }, { status: 400 });
  }

  await supabase.from("ticket_messages").insert({
    ticket_id: ticket.id,
    sender_id: user.id,
    is_staff: false,
    is_internal_note: false,
    body: message,
  });

  return NextResponse.json({ ticket }, { status: 201 });
}
