import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { formatMoney } from "./format";

export interface DocumentLineItem {
  title: string;
  format: string;
  quantity: number;
  unitPriceMinor: number;
  lineTotalMinor: number;
}

export async function generateOrderPdfBuffer(params: {
  kind: "INVOICE" | "PAYMENT RECEIPT" | "REFUND CONFIRMATION";
  documentNumber: string;
  orderReference: string;
  issuedAt: string;
  customerName: string;
  customerEmail: string;
  currency: string;
  subtotalMinor: number;
  discountMinor: number;
  shippingMinor: number;
  totalMinor: number;
  refundAmountMinor?: number;
  refundReason?: string;
  items: DocumentLineItem[];
}): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595.28, 841.89]); // A4
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);

  const navy = rgb(0.118, 0.227, 0.373); // #1E3A5F
  const ink = rgb(0.094, 0.094, 0.106);
  const muted = rgb(0.42, 0.44, 0.48);

  let y = 790;
  page.drawText("GULZAR BOOKS", { x: 50, y, size: 18, font: fontBold, color: navy });
  page.drawText(params.kind, { x: 380, y, size: 13, font: fontBold, color: navy });

  y -= 24;
  page.drawText(`Document #: ${params.documentNumber}`, { x: 50, y, size: 10, font: fontRegular, color: ink });
  page.drawText(`Order Ref: ${params.orderReference}`, { x: 380, y, size: 10, font: fontRegular, color: ink });

  y -= 16;
  page.drawText(`Issued: ${new Date(params.issuedAt).toUTCString()}`, { x: 50, y, size: 9, font: fontRegular, color: muted });

  y -= 26;
  page.drawLine({ start: { x: 50, y }, end: { x: 545, y }, thickness: 1, color: rgb(0.85, 0.85, 0.88) });

  y -= 22;
  page.drawText("Customer:", { x: 50, y, size: 10, font: fontBold, color: ink });
  page.drawText(`${params.customerName || "Customer"} (${params.customerEmail || "—"})`, {
    x: 115,
    y,
    size: 10,
    font: fontRegular,
    color: ink,
  });

  y -= 28;
  page.drawText("Item", { x: 50, y, size: 10, font: fontBold, color: navy });
  page.drawText("Qty", { x: 340, y, size: 10, font: fontBold, color: navy });
  page.drawText("Unit", { x: 395, y, size: 10, font: fontBold, color: navy });
  page.drawText("Total", { x: 475, y, size: 10, font: fontBold, color: navy });

  y -= 8;
  page.drawLine({ start: { x: 50, y }, end: { x: 545, y }, thickness: 0.5, color: rgb(0.85, 0.85, 0.88) });

  for (const item of params.items) {
    y -= 20;
    if (y < 140) break;
    const label = `${item.title} (${item.format})`.slice(0, 48);
    page.drawText(label, { x: 50, y, size: 9.5, font: fontRegular, color: ink });
    page.drawText(String(item.quantity), { x: 345, y, size: 9.5, font: fontRegular, color: ink });
    page.drawText(formatMoney(item.unitPriceMinor, params.currency), { x: 395, y, size: 9.5, font: fontRegular, color: ink });
    page.drawText(formatMoney(item.lineTotalMinor, params.currency), { x: 475, y, size: 9.5, font: fontRegular, color: ink });
  }

  y -= 24;
  page.drawLine({ start: { x: 330, y }, end: { x: 545, y }, thickness: 0.5, color: rgb(0.85, 0.85, 0.88) });

  y -= 18;
  page.drawText("Subtotal:", { x: 340, y, size: 10, font: fontRegular, color: muted });
  page.drawText(formatMoney(params.subtotalMinor, params.currency), { x: 475, y, size: 10, font: fontRegular, color: ink });

  if (params.discountMinor > 0) {
    y -= 16;
    page.drawText("Discount:", { x: 340, y, size: 10, font: fontRegular, color: muted });
    page.drawText(`-${formatMoney(params.discountMinor, params.currency)}`, { x: 475, y, size: 10, font: fontRegular, color: ink });
  }

  y -= 16;
  page.drawText("Shipping:", { x: 340, y, size: 10, font: fontRegular, color: muted });
  page.drawText(formatMoney(params.shippingMinor, params.currency), { x: 475, y, size: 10, font: fontRegular, color: ink });

  y -= 20;
  page.drawText("Order Total:", { x: 340, y, size: 11, font: fontBold, color: navy });
  page.drawText(formatMoney(params.totalMinor, params.currency), { x: 475, y, size: 11, font: fontBold, color: navy });

  if (params.kind === "REFUND CONFIRMATION" && params.refundAmountMinor != null) {
    y -= 28;
    page.drawText(`Refunded Amount: ${formatMoney(params.refundAmountMinor, params.currency)}`, {
      x: 50,
      y,
      size: 11,
      font: fontBold,
      color: rgb(0.745, 0.094, 0.365),
    });
    if (params.refundReason) {
      y -= 16;
      page.drawText(`Reason: ${params.refundReason.slice(0, 80)}`, {
        x: 50,
        y,
        size: 9.5,
        font: fontRegular,
        color: ink,
      });
    }
  }

  page.drawText("Thank you for reading with Gulzar Books.", {
    x: 50,
    y: 50,
    size: 9,
    font: fontRegular,
    color: muted,
  });

  return doc.save();
}
