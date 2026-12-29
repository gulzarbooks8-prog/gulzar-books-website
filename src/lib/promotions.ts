export interface QuoteLineInput {
  editionId: string;
  bookId: string;
  categoryIds: string[];
  title: string;
  format: string;
  sku: string | null;
  unitPriceMinor: number;
  quantity: number;
  isDigital: boolean;
}

export interface PromotionInput {
  id: string;
  name: string;
  discount_type: "percentage" | "fixed" | "b2g1";
  discount_value: number;
  min_spend_minor: number;
  max_discount_minor: number | null;
  stackable: boolean;
  eligibleEditionIds: string[];
  eligibleCategoryIds: string[];
}

export interface ComputedQuoteLine extends QuoteLineInput {
  discountMinor: number;
  lineTotalMinor: number;
}

export interface ComputedQuote {
  lines: ComputedQuoteLine[];
  subtotalMinor: number;
  discountMinor: number;
  shippingMinor: number;
  totalMinor: number;
  appliedPromotions: string[];
}

export function calculateQuote(params: {
  items: QuoteLineInput[];
  promotions: PromotionInput[];
  shippingMinor: number;
  freeShippingThresholdMinor?: number | null;
  fulfillmentMethod: "shipping" | "pickup" | "digital_only" | "mixed";
}): ComputedQuote {
  const lines: ComputedQuoteLine[] = params.items.map((item) => ({
    ...item,
    discountMinor: 0,
    lineTotalMinor: item.unitPriceMinor * item.quantity,
  }));

  const subtotalMinor = lines.reduce((sum, l) => sum + l.unitPriceMinor * l.quantity, 0);
  let totalDiscountMinor = 0;
  const appliedPromotions: string[] = [];

  for (const promo of params.promotions) {
    if (subtotalMinor < promo.min_spend_minor) continue;

    const eligibleIndexes = lines
      .map((line, idx) => ({ line, idx }))
      .filter(({ line }) => {
        if (promo.eligibleEditionIds.length === 0 && promo.eligibleCategoryIds.length === 0) {
          return true;
        }
        return (
          promo.eligibleEditionIds.includes(line.editionId) ||
          line.categoryIds.some((c) => promo.eligibleCategoryIds.includes(c))
        );
      })
      .map((x) => x.idx);

    if (eligibleIndexes.length === 0) continue;

    let promoDiscount = 0;
    const perLineDiscounts = new Map<number, number>();

    if (promo.discount_type === "b2g1") {
      // Expand units to sort cheapest qualifying units first
      const unitPrices: { idx: number; price: number }[] = [];
      for (const idx of eligibleIndexes) {
        const l = lines[idx];
        for (let q = 0; q < l.quantity; q++) {
          unitPrices.push({ idx, price: l.unitPriceMinor });
        }
      }
      unitPrices.sort((a, b) => a.price - b.price);
      const freeCount = Math.floor(unitPrices.length / 3);
      for (let i = 0; i < freeCount; i++) {
        const u = unitPrices[i];
        promoDiscount += u.price;
        perLineDiscounts.set(u.idx, (perLineDiscounts.get(u.idx) ?? 0) + u.price);
      }
    } else if (promo.discount_type === "percentage") {
      const eligibleSum = eligibleIndexes.reduce(
        (sum, idx) => sum + lines[idx].lineTotalMinor,
        0
      );
      promoDiscount = Math.round((eligibleSum * promo.discount_value) / 100);
      if (promo.max_discount_minor != null) {
        promoDiscount = Math.min(promoDiscount, promo.max_discount_minor);
      }
      // Allocate proportionally
      let remaining = promoDiscount;
      eligibleIndexes.forEach((idx, pos) => {
        const share =
          pos === eligibleIndexes.length - 1
            ? remaining
            : Math.floor((lines[idx].lineTotalMinor / Math.max(1, eligibleSum)) * promoDiscount);
        const clamped = Math.min(share, lines[idx].lineTotalMinor);
        perLineDiscounts.set(idx, clamped);
        remaining -= clamped;
      });
    } else if (promo.discount_type === "fixed") {
      const eligibleSum = eligibleIndexes.reduce(
        (sum, idx) => sum + lines[idx].lineTotalMinor,
        0
      );
      promoDiscount = Math.min(promo.discount_value, eligibleSum);
      if (promo.max_discount_minor != null) {
        promoDiscount = Math.min(promoDiscount, promo.max_discount_minor);
      }
      let remaining = promoDiscount;
      eligibleIndexes.forEach((idx, pos) => {
        const share =
          pos === eligibleIndexes.length - 1
            ? remaining
            : Math.floor((lines[idx].lineTotalMinor / Math.max(1, eligibleSum)) * promoDiscount);
        const clamped = Math.min(share, lines[idx].lineTotalMinor);
        perLineDiscounts.set(idx, clamped);
        remaining -= clamped;
      });
    }

    if (promoDiscount > 0) {
      for (const [idx, d] of perLineDiscounts.entries()) {
        const actual = Math.min(d, lines[idx].lineTotalMinor);
        lines[idx].discountMinor += actual;
        lines[idx].lineTotalMinor = Math.max(0, lines[idx].lineTotalMinor - actual);
      }
      totalDiscountMinor += promoDiscount;
      appliedPromotions.push(promo.name);
      if (!promo.stackable) break;
    }
  }

  const afterDiscount = Math.max(0, subtotalMinor - totalDiscountMinor);
  let effectiveShipping =
    params.fulfillmentMethod === "digital_only" || params.fulfillmentMethod === "pickup"
      ? 0
      : params.shippingMinor;

  if (
    effectiveShipping > 0 &&
    params.freeShippingThresholdMinor != null &&
    afterDiscount >= params.freeShippingThresholdMinor
  ) {
    effectiveShipping = 0;
  }

  return {
    lines,
    subtotalMinor,
    discountMinor: totalDiscountMinor,
    shippingMinor: effectiveShipping,
    totalMinor: Math.max(0, afterDiscount + effectiveShipping),
    appliedPromotions,
  };
}
