import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { getObjectBuffer, promoteObject, deleteObject, getPublicMediaUrl } from "@/lib/r2";
import { env } from "@/lib/env";
import { UPLOAD_RULES, UploadPurpose, validateMagicBytes } from "@/lib/uploads";

function extForMime(mime: string): string {
  switch (mime) {
    case "image/jpeg": return "jpg";
    case "image/png": return "png";
    case "image/webp": return "webp";
    case "image/svg+xml": return "svg";
    case "application/pdf": return "pdf";
    case "application/epub+zip": return "epub";
    default: return "bin";
  }
}

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const sessionId = String(body?.sessionId ?? "");
  const originalFilename = String(body?.filename ?? "file").slice(0, 180);
  const altText = body?.altText ? String(body.altText).slice(0, 250) : null;
  const entityId = body?.entityId ? String(body.entityId) : user.id;

  if (!sessionId) {
    return NextResponse.json({ error: "Missing sessionId" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: session, error: sessErr } = await admin
    .from("upload_sessions")
    .select("*")
    .eq("id", sessionId)
    .single();

  if (sessErr || !session) {
    return NextResponse.json({ error: "Upload session not found" }, { status: 404 });
  }
  if (session.user_id !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (session.status !== "initiated") {
    return NextResponse.json({ error: "Upload session already finalized" }, { status: 409 });
  }
  if (new Date(session.expires_at).getTime() < Date.now()) {
    await admin.from("upload_sessions").update({ status: "expired" }).eq("id", sessionId);
    return NextResponse.json({ error: "Upload session expired" }, { status: 410 });
  }

  const rule = UPLOAD_RULES[session.purpose as UploadPurpose];
  if (!rule) {
    return NextResponse.json({ error: "Invalid purpose" }, { status: 400 });
  }

  let obj;
  try {
    obj = await getObjectBuffer(env.r2PrivateBucket, session.staging_key);
  } catch {
    return NextResponse.json({ error: "Uploaded file not found in staging" }, { status: 400 });
  }

  if (obj.bytes.length === 0 || obj.bytes.length > session.max_bytes) {
    await deleteObject(env.r2PrivateBucket, session.staging_key).catch(() => {});
    await admin.from("upload_sessions").update({ status: "failed" }).eq("id", sessionId);
    return NextResponse.json({ error: "File size exceeds allowed limit" }, { status: 400 });
  }

  if (!validateMagicBytes(obj.bytes, session.expected_mime)) {
    await deleteObject(env.r2PrivateBucket, session.staging_key).catch(() => {});
    await admin.from("upload_sessions").update({ status: "failed" }).eq("id", sessionId);
    return NextResponse.json({ error: "File content does not match declared file type" }, { status: 400 });
  }

  const checksum = crypto.createHash("sha256").update(obj.bytes).digest("hex");
  const assetId = crypto.randomUUID();
  const ext = extForMime(session.expected_mime);
  const folder =
    session.purpose === "ebook_full"
      ? `ebooks/${entityId}`
      : rule.visibility === "private"
        ? `private/${session.purpose}/${user.id}`
        : `public/${session.purpose}/${entityId}`;
  const finalKey = `${folder}/${assetId}.${ext}`;

  await promoteObject({
    sourceBucket: env.r2PrivateBucket,
    sourceKey: session.staging_key,
    destBucket: session.target_bucket,
    destKey: finalKey,
    contentType: session.expected_mime,
  });

  const { data: asset, error: assetErr } = await admin
    .from("media_assets")
    .insert({
      id: assetId,
      bucket: session.target_bucket,
      object_key: finalKey,
      original_filename: originalFilename,
      mime_type: session.expected_mime,
      size_bytes: obj.bytes.length,
      checksum_sha256: checksum,
      version: 1,
      visibility: rule.visibility,
      purpose: session.purpose,
      owner_id: user.id,
      status: "ready",
      alt_text: altText,
    })
    .select("*")
    .single();

  if (assetErr) {
    return NextResponse.json({ error: "Failed to record media asset" }, { status: 500 });
  }

  await admin.from("upload_sessions").update({ status: "completed" }).eq("id", sessionId);

  return NextResponse.json({
    asset,
    publicUrl: rule.visibility === "public" ? getPublicMediaUrl(finalKey) : null,
  });
}
