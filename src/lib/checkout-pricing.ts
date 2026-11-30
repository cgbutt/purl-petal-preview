import { prisma } from "@/lib/prisma";
import {
  FREE_SHIPPING_THRESHOLD_PAISE,
  STANDARD_SHIPPING_FEE_PAISE,
  calculateShippingFeePaise,
} from "@/lib/shipping-rules";

export const DEFAULT_FREE_SHIPPING_THRESHOLD_PAISE = FREE_SHIPPING_THRESHOLD_PAISE;
export const DEFAULT_STANDARD_SHIPPING_FEE_PAISE = STANDARD_SHIPPING_FEE_PAISE;

export interface CartItemInput {
  productId: string;
  variantId?: string | null;
  title?: string;
  quantity: number;
  giftMessage?: string | null;
}

export interface PricedOrderItem {
  productId: string;
  variantId: string | null;
  title: string;
  variantName: string | null;
  image: string;
  isMadeToOrder: boolean;
  productionDays: number;
  pricePaise: number;
  quantity: number;
  totalPaise: number;
  availableStock: number;
}

export interface CheckoutQuoteResult {
  items: PricedOrderItem[];
  subtotalPaise: number;
  discountPaise: number;
  shippingFeePaise: number;
  totalPaise: number;
  estimatedProductionDays: number;
  hasMadeToOrder: boolean;
  hasReadyToShip: boolean;
  appliedCoupon: {
    code: string;
    discountPaise: number;
    freeShipping: boolean;
  } | null;
  couponError?: string;
}

export class QuoteValidationError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "QuoteValidationError";
    this.statusCode = statusCode;
  }
}

export async function getShippingSettings() {
  const settings = await prisma.storeSetting.findMany({
    where: {
      key: { in: ["standard_shipping_fee_paise", "free_shipping_threshold_paise"] },
    },
  });
  const map = new Map(settings.map((s) => [s.key, Number(s.value)]));
  const standardFee = map.get("standard_shipping_fee_paise");
  const freeThreshold = map.get("free_shipping_threshold_paise");

  return {
    standardShippingFeePaise:
      standardFee !== undefined && !Number.isNaN(standardFee) && standardFee >= 0
        ? standardFee
        : DEFAULT_STANDARD_SHIPPING_FEE_PAISE,
    freeShippingThresholdPaise:
      freeThreshold !== undefined && !Number.isNaN(freeThreshold) && freeThreshold >= 0
        ? freeThreshold
        : DEFAULT_FREE_SHIPPING_THRESHOLD_PAISE,
  };
}

/**
 * Authoritative server-side pricing, stock availability, and coupon calculator.
 * Never trusts client-submitted prices, totals, discounts, or lead times.
 */
export async function calculateCheckoutQuote(params: {
  items: CartItemInput[];
  couponCode?: string | null;
}): Promise<CheckoutQuoteResult> {
  if (!params.items || params.items.length === 0) {
    throw new QuoteValidationError("Your bag is empty.");
  }

  let subtotalPaise = 0;
  let estimatedProductionDays = 0;
  let hasMadeToOrder = false;
  let hasReadyToShip = false;

  // Consolidate duplicate (productId, variantId) lines so total qty is validated accurately
  const mergedItems = new Map<string, CartItemInput>();
  for (const raw of params.items) {
    const qty = Number(raw.quantity);
    if (!Number.isInteger(qty) || qty <= 0 || qty > 50) {
      throw new QuoteValidationError("Item quantity must be between 1 and 50.");
    }
    const key = `${raw.productId}::${raw.variantId || "NONE"}`;
    const prev = mergedItems.get(key);
    if (prev) {
      prev.quantity += qty;
    } else {
      mergedItems.set(key, { ...raw, quantity: qty });
    }
  }

  const pricedItems: PricedOrderItem[] = [];

  for (const item of mergedItems.values()) {
    const dbProduct = await prisma.product.findUnique({
      where: { id: item.productId },
      include: {
        variants: true,
        images: { orderBy: { displayOrder: "asc" } },
        inventory: true,
      },
    });

    if (!dbProduct || dbProduct.isArchived || !dbProduct.isPublished) {
      throw new QuoteValidationError(
        `Product "${item.title || item.productId}" is no longer available.`
      );
    }

    let unitPricePaise = dbProduct.pricePaise;
    let variantName: string | null = null;
    let availableStock = 0;

    if (item.variantId) {
      const variant = dbProduct.variants.find((v) => v.id === item.variantId);
      if (!variant || !variant.isAvailable) {
        throw new QuoteValidationError(
          `Selected option for "${dbProduct.title}" is currently unavailable.`
        );
      }
      unitPricePaise = Math.max(100, dbProduct.pricePaise + (variant.priceAdjustmentPaise || 0));
      variantName = variant.name;
      availableStock = Math.max(0, variant.stock - variant.reservedStock);
    } else {
      const inv = dbProduct.inventory;
      availableStock = inv ? Math.max(0, inv.stockQuantity - inv.reservedQuantity) : 0;
    }

    if (dbProduct.isMadeToOrder) {
      hasMadeToOrder = true;
      estimatedProductionDays = Math.max(estimatedProductionDays, dbProduct.productionDays || 3);
    } else {
      hasReadyToShip = true;
      if (item.quantity > availableStock) {
        throw new QuoteValidationError(
          availableStock <= 0
            ? `"${dbProduct.title}${variantName ? ` (${variantName})` : ""}" is currently out of stock.`
            : `Only ${availableStock} unit(s) of "${dbProduct.title}${
                variantName ? ` (${variantName})` : ""
              }" are available right now.`,
          409
        );
      }
    }

    const totalPaise = unitPricePaise * item.quantity;
    subtotalPaise += totalPaise;

    pricedItems.push({
      productId: dbProduct.id,
      variantId: item.variantId || null,
      title: dbProduct.title,
      variantName,
      image: dbProduct.images[0]?.url || "/products/forever-rose-bouquet.svg",
      isMadeToOrder: dbProduct.isMadeToOrder,
      productionDays: dbProduct.isMadeToOrder ? dbProduct.productionDays || 3 : 0,
      pricePaise: unitPricePaise,
      quantity: item.quantity,
      totalPaise,
      availableStock,
    });
  }

  // Coupon validation
  let discountPaise = 0;
  let freeShipping = false;
  let appliedCoupon: CheckoutQuoteResult["appliedCoupon"] = null;
  let couponError: string | undefined;

  if (params.couponCode && params.couponCode.trim()) {
    const cleanCode = params.couponCode.trim().toUpperCase();
    const coupon = await prisma.coupon.findUnique({ where: { code: cleanCode } });

    if (!coupon || !coupon.isActive) {
      couponError = `Coupon "${cleanCode}" is invalid or inactive.`;
    } else if (coupon.expiresAt && coupon.expiresAt < new Date()) {
      couponError = `Coupon "${cleanCode}" has expired.`;
    } else if (coupon.usedCount >= coupon.maxUses) {
      couponError = `Coupon "${cleanCode}" has reached its redemption limit.`;
    } else if (subtotalPaise < coupon.minSpendPaise) {
      couponError = `Coupon "${cleanCode}" requires a minimum spend of ₹${(
        coupon.minSpendPaise / 100
      ).toFixed(0)}.`;
    } else {
      if (coupon.discountPercentage) {
        discountPaise = Math.round((subtotalPaise * coupon.discountPercentage) / 100);
      } else if (coupon.discountPaise) {
        discountPaise = Math.min(coupon.discountPaise, subtotalPaise);
      }
      if (coupon.freeShipping) {
        freeShipping = true;
      }
      appliedCoupon = {
        code: coupon.code,
        discountPaise,
        freeShipping,
      };
    }
  }

  const { standardShippingFeePaise, freeShippingThresholdPaise } = await getShippingSettings();
  const shippingFeePaise = calculateShippingFeePaise({
    subtotalPaise,
    hasFreeShippingCoupon: freeShipping,
    thresholdPaise: freeShippingThresholdPaise,
    standardFeePaise: standardShippingFeePaise,
  });

  const totalPaise = Math.max(0, subtotalPaise - discountPaise + shippingFeePaise);

  return {
    items: pricedItems,
    subtotalPaise,
    discountPaise,
    shippingFeePaise,
    totalPaise,
    estimatedProductionDays,
    hasMadeToOrder,
    hasReadyToShip,
    appliedCoupon,
    couponError,
  };
}
