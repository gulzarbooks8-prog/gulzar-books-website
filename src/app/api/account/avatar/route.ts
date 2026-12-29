import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { getObjectBuffer, putObjectBuffer } from "@/lib/r2";
import { env } from "@/lib/env";
import { validateMagicBytes } from "@/lib/uploads";

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .select("avatar_asset_id")
    .eq("id", user.id)
    .single();

  if (!profile?.avatar_asset_id) {
    return NextResponse.json({ error: "No avatar" }, { status: 404 });
  }

  const { data: asset } = await admin
    .from("media_assets")
    .select("bucket, object_key, mime_type")
    .eq("id", profile.avatar_asset_id)
    .single();

  if (!asset) return NextResponse.json({ error: "Avatar asset missing" }, { status: 404 });

  const obj = await getObjectBuffer(asset.bucket, asset.object_key);
  return new NextResponse(Buffer.from(obj.bytes), {
    status: 200,
    headers: {
      "Content-Type": asset.mime_type || obj.contentType,
      "Cache-Control": "private, max-age=86400",
    },
  });
}

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const formData = await req.formData().catch(() => null);
  const file = formData?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Image file is required" }, { status: 400 });
  }

  const allowed = ["image/webp", "image/jpeg", "image/png"];
  if (!allowed.includes(file.type)) {
    return NextResponse.json({ error: "Unsupported image format" }, { status: 400 });
  }
  if (file.size === 0 || file.size > 5 * 1024 * 1024) {
    return NextResponse.json({ error: "Image must be under 5 MB" }, { status: 400 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!validateMagicBytes(bytes, file.type)) {
    return NextResponse.json({ error: "Invalid image signature" }, { status: 400 });
  }

  const ext = file.type === "image/webp" ? "webp" : file.type === "image/jpeg" ? "jpg" : "png";
  const assetId = crypto.randomUUID();
  const key = `avatars/${user.id}/${assetId}.${ext}`;
  const checksum = crypto.createHash("sha256").update(bytes).digest("hex");

  await putObjectBuffer({
    bucket: env.r2AvatarsBucket,
    key,
    body: bytes,
    contentType: file.type,
  });

  const admin = createAdminClient();
  const { error: assetErr } = await admin.from("media_assets").insert({
    id: assetId,
    bucket: env.r2AvatarsBucket,
    object_key: key,
    original_filename: `avatar.${ext}`,
    mime_type: file.type,
    size_bytes: bytes.length,
    checksum_sha256: checksum,
    version: 1,
    visibility: "private",
    purpose: "profile_avatar",
    owner_id: user.id,
    status: "ready",
  });
  if (assetErr) {
    return NextResponse.json({ error: assetErr.message }, { status: 500 });
  }

  await admin.from("profiles").update({ avatar_asset_id: assetId }).eq("id", user.id);

  return NextResponse.json({ ok: true, assetId });
}
