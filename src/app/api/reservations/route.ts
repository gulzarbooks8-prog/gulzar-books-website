import { NextRequest, NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required to borrow" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const editionId = String(body?.editionId ?? "");
  const pickupLocation = String(body?.pickupLocation ?? "Main Desk");
  if (!editionId) return NextResponse.json({ error: "editionId required" }, { status: 400 });

  const admin = createAdminClient();
  const { data: resId, error: rpcErr } = await admin.rpc("request_library_reservation", {
    p_user_id: user.id,
    p_edition_id: editionId,
    p_pickup_location: pickupLocation,
  });

  if (rpcErr) return NextResponse.json({ error: rpcErr.message }, { status: 409 });
  return NextResponse.json({ reservationId: resId }, { status: 201 });
}
