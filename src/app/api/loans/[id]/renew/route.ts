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
  const { data: loan } = await admin.from("loans").select("user_id").eq("id", id).single();
  if (!loan || loan.user_id !== user.id) {
    return NextResponse.json({ error: "Loan not found" }, { status: 404 });
  }

  const { data: newDue, error: rpcErr } = await admin.rpc("renew_library_loan", {
    p_loan_id: id,
    p_actor_id: user.id,
  });
  if (rpcErr) return NextResponse.json({ error: rpcErr.message }, { status: 409 });
  return NextResponse.json({ newDue });
}
