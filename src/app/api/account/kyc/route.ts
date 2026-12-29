import { NextRequest, NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { sendTransactionalEmail } from "@/lib/email";

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data } = await supabase
    .from("kyc_verifications")
    .select("*")
    .eq("user_id", user.id)
    .single();

  return NextResponse.json({ kyc: data ?? null });
}

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const documentType = String(body?.documentType ?? "");
  const documentNumber = String(body?.documentNumber ?? "").trim();
  const frontAssetId = body?.frontAssetId ? String(body.frontAssetId) : null;
  const selfieAssetId = body?.selfieAssetId ? String(body.selfieAssetId) : null;
  const institutionName = body?.institutionName ? String(body.institutionName).trim() : null;
  const requestedLoanDays = Number(body?.requestedLoanDays) === 7 ? 7 : 14;

  if (!["national_id", "passport", "student_card", "university_letter"].includes(documentType)) {
    return NextResponse.json({ error: "Invalid document type" }, { status: 400 });
  }
  if (!documentNumber || !frontAssetId) {
    return NextResponse.json(
      { error: "Document number and ID front photo are required" },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { data: existing } = await admin
    .from("kyc_verifications")
    .select("id, status")
    .eq("user_id", user.id)
    .single();

  if (existing?.status === "approved") {
    return NextResponse.json({ error: "Your KYC is already approved" }, { status: 409 });
  }

  const { data: kyc, error } = await admin
    .from("kyc_verifications")
    .upsert(
      {
        user_id: user.id,
        document_type: documentType,
        document_number: documentNumber,
        front_asset_id: frontAssetId,
        selfie_asset_id: selfieAssetId,
        institution_name: institutionName,
        requested_loan_days: requestedLoanDays,
        status: "pending",
        rejection_reason: null,
        submitted_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    )
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await admin.from("business_events").insert({
    entity_type: "kyc",
    entity_id: kyc.id,
    user_id: user.id,
    actor_id: user.id,
    action: "kyc.submitted",
    title: `Lending KYC submitted (${requestedLoanDays}-day home borrowing)`,
    new_state: "pending",
    visibility: "customer",
  });

  await sendTransactionalEmail({
    to: user.email,
    subject: "Gulzar Books — We Received Your KYC Documents",
    heading: "KYC Verification Received",
    bodyHtml: `<p>Thank you for submitting your Student/Reader KYC documents (${documentType.replace(/_/g, " ")}, #${documentNumber}).</p>
      <p>Our library desk team is reviewing your documents and will email you as soon as your verification is approved so you can activate your <strong>3-Month Library Card (Rs. 500)</strong>.</p>`,
    ctaLabel: "View Profile & KYC Status",
    ctaUrl: "/account/profile",
  });

  return NextResponse.json({ kyc }, { status: 201 });
}

