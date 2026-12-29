import { NextRequest, NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const admin = createAdminClient();
  const { data: res } = await admin.from("reservations").select("*").eq("id", id).single();
  if (!res || res.user_id !== user.id) {
    return NextResponse.json({ error: "Reservation not found" }, { status: 404 });
  }
  if (!["queued", "ready_for_pickup"].includes(res.status)) {
    return NextResponse.json({ error: "Cannot cancel in current state" }, { status: 409 });
  }

  await admin.from("reservations").update({ status: "cancelled" }).eq("id", id);
  if (res.copy_id) {
    await admin.from("library_copies").update({ status: "available" }).eq("id", res.copy_id);
  }
  return NextResponse.json({ ok: true });
}
