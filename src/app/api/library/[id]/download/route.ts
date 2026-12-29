import { NextRequest, NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { createPresignedDownloadUrl } from "@/lib/r2";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });

  const { id } = await context.params;
  const admin = createAdminClient();

  const { data: entitlement } = await admin
    .from("digital_entitlements")
    .select("*")
    .eq("id", id)
    .single();

  if (!entitlement || entitlement.user_id !== user.id || entitlement.status !== "active") {
    await admin.from("download_events").insert({
      entitlement_id: entitlement?.id ?? null,
      user_id: user.id,
      edition_id: entitlement?.edition_id ?? null,
      outcome: "denied",
      reason: "Unauthorized or inactive entitlement",
    });
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  const { data: editionFile } = await admin
    .from("edition_files")
    .select("*, media_assets (*)")
    .eq("edition_id", entitlement.edition_id)
    .eq("file_kind", "full_ebook")
    .eq("is_active", true)
    .order("file_version", { ascending: false })
    .limit(1)
    .single();

  const asset = editionFile?.media_assets as unknown as {
    bucket: string;
    object_key: string;
    original_filename: string;
  } | null;

  if (!asset) {
    return NextResponse.json({ error: "Digital file not yet uploaded for this edition" }, { status: 404 });
  }

  await admin.from("download_events").insert({
    entitlement_id: entitlement.id,
    user_id: user.id,
    edition_id: entitlement.edition_id,
    outcome: "authorized",
    reason: "Signed URL issued",
  });

  const signedUrl = await createPresignedDownloadUrl({
    bucket: asset.bucket,
    key: asset.object_key,
    filename: asset.original_filename,
    expiresInSeconds: 90,
  });

  return NextResponse.redirect(signedUrl, {
    headers: { "Cache-Control": "no-store" },
  });
}
