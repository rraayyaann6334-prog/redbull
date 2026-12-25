export const CURRENCY_CONFIG = {
  code: 'INR' as const,
  symbol: '₹' as const,
  locale: 'en-IN' as const,
  bulkDiscountMinQty: 4,
  bulkDiscountRate: 0.1,
  freeShippingThresholdInr: 999,
  standardShippingInr: 79,
};

/** Formats monetary values using authentic Indian Rupee numbering (e.g. ₹149.00, ₹1,499.00). */
export function formatInr(amount: number): string {
  return `${CURRENCY_CONFIG.symbol}${amount.toLocaleString(CURRENCY_CONFIG.locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export interface CartTotalsSummary {
  totalCount: number;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  total: number;
  freeShippingRemaining: number;
}

export function calculateCartTotals(
  items: { unitPrice: number; quantity: number }[]
): CartTotalsSummary {
  let totalCount = 0;
  let subtotal = 0;

  for (const item of items) {
    totalCount += item.quantity;
    subtotal += item.unitPrice * item.quantity;
  }

  const discountAmount =
    totalCount >= CURRENCY_CONFIG.bulkDiscountMinQty
      ? Math.round(subtotal * CURRENCY_CONFIG.bulkDiscountRate)
      : 0;

  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const shippingFee =
    afterDiscount === 0 || afterDiscount >= CURRENCY_CONFIG.freeShippingThresholdInr
      ? 0
      : CURRENCY_CONFIG.standardShippingInr;

  const freeShippingRemaining = Math.max(
    0,
    CURRENCY_CONFIG.freeShippingThresholdInr - afterDiscount
  );

  return {
    totalCount,
    subtotal,
    discountAmount,
    shippingFee,
    total: afterDiscount + shippingFee,
    freeShippingRemaining,
  };
}
