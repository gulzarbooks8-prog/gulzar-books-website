import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { env } from "@/lib/env";

export async function POST(req: NextRequest) {
  const auth = req.headers.get("authorization") ?? "";
  if (env.jobsSecret && auth !== `Bearer ${env.jobsSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data: releasedHolds } = await admin.rpc("release_expired_holds");

  // Mark overdue loans
  const { data: overdueLoans } = await admin
    .from("loans")
    .update({ status: "overdue" })
    .eq("status", "checked_out")
    .lt("due_at", new Date().toISOString())
    .select("id, user_id");

  for (const l of overdueLoans ?? []) {
    await admin
      .from("notifications")
      .insert({
        user_id: l.user_id,
        type: "library_overdue",
        title: "Library loan overdue",
        body: "One of your borrowed books is past its due date. Please return it to Gulzar Books.",
        link_url: "/account/loans",
        dedup_key: `overdue:${l.id}:${new Date().toISOString().slice(0, 10)}`,
      })
      .then(() => {});
  }

  return NextResponse.json({
    ok: true,
    releasedHolds: releasedHolds ?? 0,
    markedOverdue: (overdueLoans ?? []).length,
  });
}
