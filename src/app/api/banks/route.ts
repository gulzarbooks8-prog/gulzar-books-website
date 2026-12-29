import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

export async function GET() {
  const admin = createAdminClient();
  const { data } = await admin
    .from("bank_accounts")
    .select(
      "id, bank_name, account_title, account_number, iban, branch_code, branch_name, swift_code, contact_email, contact_phone, instructions"
    )
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  return NextResponse.json({ banks: data ?? [] });
}
