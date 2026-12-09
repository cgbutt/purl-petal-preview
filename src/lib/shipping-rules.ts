/**
 * Single authoritative domestic shipping policy for Nani Ki Dukaan.
 * Orders with bag subtotal >= ₹999 (99900 paise), or with an active free-shipping coupon,
 * receive complimentary shipping (₹0). Orders below ₹999 carry a flat ₹79 (7900 paise) fee.
 */
export const FREE_SHIPPING_THRESHOLD_PAISE = 99900;
export const STANDARD_SHIPPING_FEE_PAISE = 7900;

export function calculateShippingFeePaise(params: {
  subtotalPaise: number;
  hasFreeShippingCoupon?: boolean;
  thresholdPaise?: number;
  standardFeePaise?: number;
}): number {
  if (params.subtotalPaise <= 0) return 0;
  if (params.hasFreeShippingCoupon) return 0;

  const threshold = params.thresholdPaise ?? FREE_SHIPPING_THRESHOLD_PAISE;
  const standardFee = params.standardFeePaise ?? STANDARD_SHIPPING_FEE_PAISE;

  return params.subtotalPaise >= threshold ? 0 : standardFee;
}

export function getRemainingForFreeShippingPaise(
  subtotalPaise: number,
  thresholdPaise = FREE_SHIPPING_THRESHOLD_PAISE
): number {
  return Math.max(0, thresholdPaise - subtotalPaise);
}
