import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { createPresignedDownloadUrl, putObjectBuffer } from "@/lib/r2";
import { generateOrderPdfBuffer } from "@/lib/pdf";
import { env } from "@/lib/env";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });

  const { id } = await context.params;
  const kind = req.nextUrl.searchParams.get("type") === "invoice" ? "invoice" : "receipt";
  const admin = createAdminClient();

  const table = kind === "invoice" ? "invoices" : "receipts";
  const { data: docRow } = await admin.from(table).select("*").eq("id", id).single();

  if (!docRow || docRow.owner_id !== user.id) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  let assetId = docRow.asset_id as string | null;
  if (!assetId) {
    const [{ data: order }, { data: items }, { data: profile }] = await Promise.all([
      admin.from("orders").select("*").eq("id", docRow.order_id).single(),
      admin.from("order_items").select("*").eq("order_id", docRow.order_id),
      admin.from("profiles").select("full_name, email").eq("id", user.id).single(),
    ]);
    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

    const pdfBytes = await generateOrderPdfBuffer({
      kind:
        kind === "invoice"
          ? "INVOICE"
          : docRow.document_type === "refund_confirmation"
            ? "REFUND CONFIRMATION"
            : "PAYMENT RECEIPT",
      documentNumber: docRow.document_number,
      orderReference: order.reference,
      issuedAt: docRow.created_at,
      customerName: profile?.full_name || "Customer",
      customerEmail: profile?.email || order.guest_email || "",
      currency: order.currency,
      subtotalMinor: order.subtotal_minor,
      discountMinor: order.discount_minor,
      shippingMinor: order.shipping_minor,
      totalMinor: order.total_minor,
      refundAmountMinor: docRow.document_type === "refund_confirmation" ? docRow.amount_minor : undefined,
      items: (items ?? []).map((it) => ({
        title: it.title_snapshot,
        format: it.format_snapshot,
        quantity: it.quantity,
        unitPriceMinor: it.unit_price_minor,
        lineTotalMinor: it.line_total_minor,
      })),
    });

    const newAssetId = crypto.randomUUID();
    const key = `documents/${order.id}/${newAssetId}.pdf`;
    await putObjectBuffer({
      bucket: env.r2PrivateBucket,
      key,
      body: pdfBytes,
      contentType: "application/pdf",
    });

    await admin.from("media_assets").insert({
      id: newAssetId,
      bucket: env.r2PrivateBucket,
      object_key: key,
      original_filename: `${docRow.document_number}.pdf`,
      mime_type: "application/pdf",
      size_bytes: pdfBytes.length,
      visibility: "private",
      purpose: "document",
      owner_id: user.id,
      status: "ready",
    });

    await admin.from(table).update({ asset_id: newAssetId, status: "ready" }).eq("id", id);
    assetId = newAssetId;
  }

  const { data: asset } = await admin.from("media_assets").select("*").eq("id", assetId).single();
  if (!asset) return NextResponse.json({ error: "Document asset missing" }, { status: 404 });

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
