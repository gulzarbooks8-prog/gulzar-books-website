// Automated Unit & Integration Tests for Gulzar Books (Promotions, Normalization, CSV Safety, PDF Generation)
import assert from "node:assert/strict";
import { calculateQuote } from "../src/lib/promotions.ts";
import { normalizeSearchText, csvSafeCell, formatMoney } from "../src/lib/format.ts";
import { validateMagicBytes } from "../src/lib/uploads.ts";
import { generateOrderPdfBuffer } from "../src/lib/pdf.ts";

async function run() {
  // 1. Search normalization (case, whitespace, Persian/Arabic variants & digits)
  assert.equal(normalizeSearchText("  كِتاب   ياسمين  ۱۲۳ "), "کِتاب یاسمین 123");
  assert.equal(normalizeSearchText("  The   GARDENS  "), "the gardens");

  // 2. CSV formula injection protection
  assert.equal(csvSafeCell("=CMD()"), `"'=CMD()"`);
  assert.equal(csvSafeCell("+123"), `"'+123"`);
  assert.equal(csvSafeCell("Normal Title"), `"Normal Title"`);

  // 3. Money formatting
  assert.equal(formatMoney(1999, "USD"), "$19.99");

  // 4. Buy 2 Get 1 Free (B2G1) promotion logic: 2 units -> 0 free, 3 units -> 1 cheapest free, 6 units -> 2 cheapest free
  const b2g1Promo = [{
    id: "p1",
    name: "Buy 2 Get 1 Free",
    discount_type: "b2g1",
    discount_value: 0,
    min_spend_minor: 0,
    max_discount_minor: null,
    stackable: false,
    eligibleEditionIds: [],
    eligibleCategoryIds: [],
  }];

  const q2 = calculateQuote({
    items: [
      { editionId: "e1", bookId: "b1", categoryIds: [], title: "A", format: "print_paperback", sku: null, unitPriceMinor: 1000, quantity: 2, isDigital: false },
    ],
    promotions: b2g1Promo,
    shippingMinor: 500,
    fulfillmentMethod: "shipping",
  });
  assert.equal(q2.discountMinor, 0);
  assert.equal(q2.totalMinor, 2500);

  const q3Mixed = calculateQuote({
    items: [
      { editionId: "e1", bookId: "b1", categoryIds: [], title: "Cheap", format: "print_paperback", sku: null, unitPriceMinor: 1000, quantity: 1, isDigital: false },
      { editionId: "e2", bookId: "b2", categoryIds: [], title: "Expensive", format: "print_hardcover", sku: null, unitPriceMinor: 2500, quantity: 2, isDigital: false },
    ],
    promotions: b2g1Promo,
    shippingMinor: 500,
    fulfillmentMethod: "shipping",
  });
  assert.equal(q3Mixed.discountMinor, 1000); // Cheapest unit free
  assert.equal(q3Mixed.totalMinor, 5500);

  const q6 = calculateQuote({
    items: [
      { editionId: "e1", bookId: "b1", categoryIds: [], title: "A", format: "print_paperback", sku: null, unitPriceMinor: 1000, quantity: 6, isDigital: false },
    ],
    promotions: b2g1Promo,
    shippingMinor: 500,
    fulfillmentMethod: "digital_only",
  });
  assert.equal(q6.discountMinor, 2000);
  assert.equal(q6.shippingMinor, 0);
  assert.equal(q6.totalMinor, 4000);

  // 5. Magic bytes validation
  assert.equal(validateMagicBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]), "application/pdf"), true);
  assert.equal(validateMagicBytes(new Uint8Array([0x00, 0x01, 0x02, 0x03]), "application/pdf"), false);

  // 6. PDF generation
  const pdf = await generateOrderPdfBuffer({
    kind: "INVOICE",
    documentNumber: "INV-20261229-TEST",
    orderReference: "ORD-20261229-TEST",
    issuedAt: new Date().toISOString(),
    customerName: "Test Reader",
    customerEmail: "reader@example.com",
    currency: "USD",
    subtotalMinor: 2000,
    discountMinor: 0,
    shippingMinor: 500,
    totalMinor: 2500,
    items: [{ title: "Test Book", format: "Paperback", quantity: 1, unitPriceMinor: 2000, lineTotalMinor: 2000 }],
  });
  assert.ok(pdf.length > 500);
  assert.equal(validateMagicBytes(pdf, "application/pdf"), true);

  console.log("ALL UNIT & INTEGRATION TESTS PASSED");
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
