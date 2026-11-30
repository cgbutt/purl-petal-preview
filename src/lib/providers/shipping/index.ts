import { NEON_TX_OPTIONS, prisma } from "@/lib/prisma";
import { estimateIndiaPincode } from "./pincode-estimator";
import {
  checkShiprocketServiceability,
  createAndAssignShiprocketShipment,
  isShiprocketConfigured,
} from "./shiprocket-provider";
import type {
  ManualShipmentInput,
  PincodeValidationResult,
  ShipmentRecordResult,
} from "./types";

export * from "./types";
export { isShiprocketConfigured };

export function getShippingMode(): "shiprocket" | "manual" {
  return isShiprocketConfigured() ? "shiprocket" : "manual";
}

export async function validatePincode(pincode: string): Promise<PincodeValidationResult> {
  const clean = pincode.trim().replace(/\s+/g, "");
  const estimatorResult = estimateIndiaPincode(clean);
  if (!estimatorResult.valid) {
    return estimatorResult;
  }

  if (isShiprocketConfigured()) {
    try {
      const srResult = await checkShiprocketServiceability(clean);
      if (srResult) {
        return {
          ...srResult,
          city: srResult.city || estimatorResult.city,
          state: srResult.state || estimatorResult.state,
        };
      }
    } catch (err) {
      console.warn("Shiprocket serviceability fallback to PIN estimator:", err);
    }
  }

  return estimatorResult;
}

/**
 * Idempotently attaches manual courier tracking to a paid order.
 * Never creates duplicate shipments for the same order.
 */
export async function createOrUpdateManualShipment(
  input: ManualShipmentInput
): Promise<ShipmentRecordResult> {
  const trackingNumber = input.trackingNumber.trim();
  const carrier = input.courierName.trim();
  const trackingUrl = input.trackingUrl?.trim() || null;

  if (!carrier || !trackingNumber) {
    throw new Error("Courier name and AWB / tracking number are required.");
  }

  const order = await prisma.order.findUnique({
    where: { id: input.orderId },
    include: { shipments: true },
  });

  if (!order) throw new Error("Order not found.");
  if (order.paymentStatus !== "PAID") {
    throw new Error("Cannot dispatch an unpaid order. Payment must be captured first.");
  }

  const nextStatus = input.markShipped !== false ? "SHIPPED" : order.shippingStatus;
  const existing = order.shipments[0];

  const shipment = await prisma.$transaction(async (tx) => {
    let saved;
    if (existing) {
      saved = await tx.shipment.update({
        where: { id: existing.id },
        data: {
          provider: existing.provider === "SHIPROCKET" ? "SHIPROCKET" : "MANUAL",
          carrier,
          trackingNumber,
          trackingUrl,
          awbCode: trackingNumber,
          status: nextStatus,
          estimatedDeliveryDays: input.estimatedDeliveryDays || existing.estimatedDeliveryDays,
          dispatchedAt: nextStatus === "SHIPPED" && !existing.dispatchedAt ? new Date() : existing.dispatchedAt,
          notes: input.notes ?? existing.notes,
        },
      });
    } else {
      saved = await tx.shipment.create({
        data: {
          orderId: order.id,
          provider: "MANUAL",
          carrier,
          trackingNumber,
          trackingUrl,
          awbCode: trackingNumber,
          status: nextStatus,
          estimatedDeliveryDays: input.estimatedDeliveryDays || order.estimatedTransitDays || 4,
          dispatchedAt: nextStatus === "SHIPPED" ? new Date() : null,
          idempotencyKey: `manual:${order.id}`,
          notes: input.notes || "Dispatched manually via Admin Console",
        },
      });
    }

    await tx.order.update({
      where: { id: order.id },
      data: {
        shippingStatus: nextStatus,
        status: nextStatus === "SHIPPED" ? "SHIPPED" : "PROCESSING",
      },
    });

    return saved;
  }, NEON_TX_OPTIONS);

  return {
    shipmentId: shipment.id,
    provider: shipment.provider,
    trackingNumber: shipment.trackingNumber,
    carrier: shipment.carrier,
    trackingUrl: shipment.trackingUrl,
    status: shipment.status,
    estimatedDeliveryDays: shipment.estimatedDeliveryDays,
    alreadyExisted: Boolean(existing),
  };
}

/**
 * Books a shipment with Shiprocket ONCE per order.
 * Enforces idempotency via Shipment.orderId (@unique) so retries NEVER book two shipments.
 */
export async function bookOrderWithShiprocket(orderId: string): Promise<ShipmentRecordResult> {
  if (!isShiprocketConfigured()) {
    throw new Error("Shiprocket integration is not configured. Use manual tracking or add Shiprocket credentials.");
  }

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: { include: { variant: true, product: true } },
      shippingAddress: true,
      shipments: true,
    },
  });

  if (!order) throw new Error("Order not found.");
  if (order.paymentStatus !== "PAID") {
    throw new Error("Cannot book shipment for an unpaid order.");
  }

  const existing = order.shipments[0];
  if (existing && (existing.shiprocketShipmentId || existing.trackingNumber)) {
    return {
      shipmentId: existing.id,
      provider: existing.provider,
      trackingNumber: existing.trackingNumber,
      carrier: existing.carrier,
      trackingUrl: existing.trackingUrl,
      status: existing.status,
      estimatedDeliveryDays: existing.estimatedDeliveryDays,
      shiprocketOrderId: existing.shiprocketOrderId,
      shiprocketShipmentId: existing.shiprocketShipmentId,
      alreadyExisted: true,
    };
  }

  if (!order.shippingAddress) {
    throw new Error("Order is missing a shipping address.");
  }

  const srResult = await createAndAssignShiprocketShipment({
    orderNumber: order.orderNumber,
    orderDateIso: order.createdAt.toISOString(),
    customerName: order.shippingAddress.fullName || order.customerName,
    customerEmail: order.customerEmail,
    customerPhone: order.shippingAddress.phone || order.customerPhone,
    streetAddress: order.shippingAddress.streetAddress,
    landmark: order.shippingAddress.landmark,
    city: order.shippingAddress.city,
    state: order.shippingAddress.state,
    postalCode: order.shippingAddress.postalCode,
    subtotalRupees: Math.round(order.subtotalPaise / 100),
    items: order.items.map((item) => ({
      name: item.variantName ? `${item.title} (${item.variantName})` : item.title,
      sku: item.variant?.sku || item.product?.slug?.toUpperCase().slice(0, 20) || "ARTISAN",
      units: item.quantity,
      sellingPriceRupees: Math.round(item.pricePaise / 100),
    })),
  });

  const saved = await prisma.$transaction(async (tx) => {
    const shipment = await tx.shipment.create({
      data: {
        orderId: order.id,
        provider: "SHIPROCKET",
        carrier: srResult.courierName,
        trackingNumber: srResult.awbCode,
        trackingUrl: srResult.trackingUrl,
        shiprocketOrderId: srResult.shiprocketOrderId,
        shiprocketShipmentId: srResult.shiprocketShipmentId,
        awbCode: srResult.awbCode,
        status: "SHIPPED",
        estimatedDeliveryDays: order.estimatedTransitDays || 4,
        dispatchedAt: new Date(),
        idempotencyKey: `shiprocket:${order.id}`,
      },
    });

    await tx.order.update({
      where: { id: order.id },
      data: {
        status: "SHIPPED",
        shippingStatus: "SHIPPED",
      },
    });

    return shipment;
  }, NEON_TX_OPTIONS);

  return {
    shipmentId: saved.id,
    provider: saved.provider,
    trackingNumber: saved.trackingNumber,
    carrier: saved.carrier,
    trackingUrl: saved.trackingUrl,
    status: saved.status,
    estimatedDeliveryDays: saved.estimatedDeliveryDays,
    shiprocketOrderId: saved.shiprocketOrderId,
    shiprocketShipmentId: saved.shiprocketShipmentId,
    alreadyExisted: false,
  };
}
