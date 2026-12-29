import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { createPresignedUploadUrl } from "@/lib/r2";
import { env } from "@/lib/env";
import { UPLOAD_RULES, UploadPurpose } from "@/lib/uploads";

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const purpose = body?.purpose as UploadPurpose;
  const mimeType = String(body?.mimeType ?? "");
  const sizeBytes = Number(body?.sizeBytes ?? 0);
  const filename = String(body?.filename ?? "upload");

  const rule = UPLOAD_RULES[purpose];
  if (!rule) {
    return NextResponse.json({ error: "Invalid upload purpose" }, { status: 400 });
  }

  const admin = createAdminClient();
  if (rule.staffOnly) {
    const { data: staff } = await admin
      .from("staff_members")
      .select("role_id, is_active")
      .eq("user_id", user.id)
      .single();
    if (!staff?.is_active) {
      return NextResponse.json({ error: "Staff permission required" }, { status: 403 });
    }
  }

  if (!rule.allowedMimes.includes(mimeType)) {
    return NextResponse.json(
      { error: `Unsupported file type. Allowed: ${rule.allowedMimes.join(", ")}` },
      { status: 400 }
    );
  }
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0 || sizeBytes > rule.maxBytes) {
    return NextResponse.json(
      { error: `File size must be between 1 byte and ${Math.round(rule.maxBytes / (1024 * 1024))} MB` },
      { status: 400 }
    );
  }

  const sessionId = crypto.randomUUID();
  const stagingKey = `staging/${user.id}/${sessionId}`;
  const targetBucket =
    purpose === "profile_avatar"
      ? env.r2AvatarsBucket
      : rule.visibility === "public"
        ? env.r2PublicBucket
        : env.r2PrivateBucket;
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

  const { error: insertErr } = await admin.from("upload_sessions").insert({
    id: sessionId,
    user_id: user.id,
    purpose,
    staging_key: stagingKey,
    target_bucket: targetBucket,
    expected_mime: mimeType,
    max_bytes: rule.maxBytes,
    status: "initiated",
    expires_at: expiresAt,
  });

  if (insertErr) {
    return NextResponse.json({ error: "Failed to create upload session" }, { status: 500 });
  }

  const uploadUrl = await createPresignedUploadUrl({
    bucket: env.r2PrivateBucket,
    key: stagingKey,
    contentType: mimeType,
    expiresInSeconds: 300,
  });

  return NextResponse.json({
    sessionId,
    uploadUrl,
    stagingKey,
    filename,
    expiresAt,
  });
}
