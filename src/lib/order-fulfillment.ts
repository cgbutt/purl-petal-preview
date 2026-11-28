import crypto from "crypto";
import { NEON_TX_OPTIONS, prisma } from "@/lib/prisma";
import {
  consumeReservationsForOrder,
  releaseReservationsForOrder,
  restoreStockForOrder,
} from "@/lib/inventory";
import {
  createRazorpayRefund,
  fetchRazorpayOrderPayments,
  fetchRazorpayRefund,
} from "@/lib/providers/payment";
import {
  getConfiguredSellerEmail,
  sendTransactionalEmail,
} from "@/lib/providers/email/email-service";

export class FulfillmentValidationError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "FulfillmentValidationError";
    this.statusCode = statusCode;
  }
}

export function generateTrackingToken(): string {
  return crypto.randomBytes(24).toString("hex");
}

export function generateOrderNumber(): string {
  const year = new Date().getFullYear();
  const timePart = Date.now().toString(36).toUpperCase().slice(-4);
  const randPart = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `PNP-${year}-${timePart}${randPart}`;
}

/**
 * Idempotently marks an order PAID and fulfills stock deduction + notifications
 * ONLY after confirmed payment capture and strict order/amount/currency matching.
 */
export async function finalizeCapturedPayment(params: {
  orderId?: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  amountPaise: number;
  currency: string;
  method?: string;
  webhookEventId?: string;
}) {
  if (params.currency.toUpperCase() !== "INR") {
    throw new FulfillmentValidationError(
      `Invalid payment currency "${params.currency}". Expected INR.`,
      400
    );
  }

  const order = await prisma.order.findFirst({
    where: params.orderId
      ? { id: params.orderId }
      : { razorpayOrderId: params.razorpayOrderId },
    include: {
      items: true,
      shippingAddress: true,
    },
  });

  if (!order) {
    throw new FulfillmentValidationError("Order not found for Razorpay payment.", 404);
  }

  if (order.razorpayOrderId && order.razorpayOrderId !== params.razorpayOrderId) {
    await prisma.auditLog.create({
      data: {
        action: "PAYMENT_ORDER_MISMATCH",
        entityType: "ORDER",
        entityId: order.id,
        details: `Expected Razorpay order ${order.razorpayOrderId}, got ${params.razorpayOrderId}`,
      },
    });
    throw new FulfillmentValidationError("Razorpay order ID mismatch.", 400);
  }

  if (order.totalPaise !== params.amountPaise) {
    await prisma.auditLog.create({
      data: {
        action: "PAYMENT_AMOUNT_MISMATCH",
        entityType: "ORDER",
        entityId: order.id,
        details: `Expected ${order.totalPaise} paise, captured ${params.amountPaise} paise`,
      },
    });
    throw new FulfillmentValidationError("Captured payment amount does not match order total.", 400);
  }

  let stockShortageWarning: string | undefined;
  let alreadyProcessed = false;

  await prisma.$transaction(async (tx) => {
    // Atomic claim: prevents duplicate capture from concurrent webhook + callback + double-click
    const claim = await tx.order.updateMany({
      where: {
        id: order.id,
        paymentStatus: { not: "PAID" },
      },
      data: {
        paymentStatus: "PAID",
        status: "CONFIRMED",
        shippingStatus: "PREPARING",
        confirmedAt: new Date(),
        razorpayOrderId: params.razorpayOrderId,
      },
    });

    if (claim.count === 0) {
      alreadyProcessed = true;
      return;
    }

    const consumption = await consumeReservationsForOrder(tx, order.id);
    if (consumption.stockShortage) {
      stockShortageWarning = consumption.shortageDetails.join("; ");
      await tx.order.update({
        where: { id: order.id },
        data: { status: "NEEDS_ATTENTION" },
      });
    }

    // Record captured payment idempotently by providerPaymentId
    const normalizedMethod = (params.method || "RAZORPAY_CHECKOUT").toUpperCase();
    const existingPayment = await tx.payment.findUnique({
      where: { providerPaymentId: params.razorpayPaymentId },
    });

    if (existingPayment) {
      await tx.payment.update({
        where: { id: existingPayment.id },
        data: {
          status: "CAPTURED",
          method: normalizedMethod,
          capturedAt: new Date(),
          webhookEventId: params.webhookEventId || existingPayment.webhookEventId,
        },
      });
    } else {
      const pendingPayment = await tx.payment.findFirst({
        where: { orderId: order.id, providerOrderId: params.razorpayOrderId },
      });

      if (pendingPayment) {
        await tx.payment.update({
          where: { id: pendingPayment.id },
          data: {
            providerPaymentId: params.razorpayPaymentId,
            transactionRef: params.razorpayPaymentId,
            status: "CAPTURED",
            method: normalizedMethod,
            capturedAt: new Date(),
            webhookEventId: params.webhookEventId || null,
          },
        });
      } else {
        await tx.payment.create({
          data: {
            orderId: order.id,
            amountPaise: params.amountPaise,
            currency: "INR",
            provider: "RAZORPAY",
            method: normalizedMethod,
            status: "CAPTURED",
            providerOrderId: params.razorpayOrderId,
            providerPaymentId: params.razorpayPaymentId,
            transactionRef: params.razorpayPaymentId,
            capturedAt: new Date(),
            webhookEventId: params.webhookEventId || null,
          },
        });
      }
    }

    // Increment coupon usage ONCE on actual payment capture
    if (order.couponCode && !order.couponRedemptionRecorded) {
      await tx.coupon.updateMany({
        where: { code: order.couponCode },
        data: { usedCount: { increment: 1 } },
      });
      await tx.order.update({
        where: { id: order.id },
        data: { couponRedemptionRecorded: true },
      });
    }

    // Update customer lifetime stats ONCE on actual payment capture
    if (order.customerId && !order.customerStatsRecorded) {
      await tx.customer.update({
        where: { id: order.customerId },
        data: {
          totalOrders: { increment: 1 },
          totalSpendPaise: { increment: order.totalPaise },
        },
      });
      await tx.order.update({
        where: { id: order.id },
        data: { customerStatsRecorded: true },
      });
    }

    await tx.auditLog.create({
      data: {
        action: "PAYMENT_CAPTURED",
        entityType: "ORDER",
        entityId: order.id,
        details: `Captured ${params.amountPaise} INR paise (${params.razorpayPaymentId}) via ${normalizedMethod}.${
          stockShortageWarning ? ` STOCK WARNING: ${stockShortageWarning}` : ""
        }`,
      },
    });
  }, NEON_TX_OPTIONS);

  if (alreadyProcessed) {
    return {
      orderId: order.id,
      orderNumber: order.orderNumber,
      trackingToken: order.trackingToken,
      alreadyProcessed: true,
    };
  }

  // Non-blocking notifications (an email failure NEVER loses a paid order)
  const itemSummary = order.items.map((i) => ({
    title: i.title,
    variantName: i.variantName,
    quantity: i.quantity,
    pricePaise: i.pricePaise,
    isMadeToOrder: i.isMadeToOrder,
    productionDays: i.productionDays,
  }));

  await sendTransactionalEmail("PAYMENT_CONFIRMATION", {
    recipient: order.customerEmail,
    recipientRole: "CUSTOMER",
    recipientName: order.customerName,
    orderNumber: order.orderNumber,
    orderId: order.id,
    trackingToken: order.trackingToken,
    subtotalPaise: order.subtotalPaise,
    discountPaise: order.discountPaise,
    shippingFeePaise: order.shippingFeePaise,
    totalPaise: order.totalPaise,
    paymentRef: params.razorpayPaymentId,
    estimatedProductionDays: order.estimatedProductionDays,
    estimatedTransitDays: order.estimatedTransitDays,
    giftMessage: order.giftMessage,
    items: itemSummary,
  });

  const sellerEmail = await getConfiguredSellerEmail();
  if (sellerEmail) {
    await sendTransactionalEmail("SELLER_NEW_ORDER", {
      recipient: sellerEmail,
      recipientRole: "SELLER",
      recipientName: order.customerName,
      orderNumber: order.orderNumber,
      orderId: order.id,
      trackingToken: order.trackingToken,
      totalPaise: order.totalPaise,
      paymentRef: params.razorpayPaymentId,
      giftMessage: order.giftMessage,
      shippingCityState: order.shippingAddress
        ? `${order.shippingAddress.city}, ${order.shippingAddress.state} ${order.shippingAddress.postalCode}`
        : undefined,
      stockWarning: stockShortageWarning,
      items: itemSummary,
    });
  } else {
    await prisma.localEmail.create({
      data: {
        recipient: "unconfigured-seller@localhost",
        recipientRole: "SELLER",
        subject: `[Action Required] New Paid Order #${order.orderNumber}`,
        template: "SELLER_NEW_ORDER",
        htmlContent: `<p>Seller notification skipped: SELLER_NOTIFICATION_EMAIL is not configured.</p>`,
        orderId: order.id,
        status: "FAILED",
        provider: "unconfigured",
        attempts: 1,
        lastError: "SELLER_NOTIFICATION_EMAIL is not set in environment or Store Settings.",
      },
    });
  }

  return {
    orderId: order.id,
    orderNumber: order.orderNumber,
    trackingToken: order.trackingToken,
    alreadyProcessed: false,
    stockShortageWarning,
  };
}

/**
 * Records non-captured authorized payment status (does NOT mark PAID or deduct stock).
 */
export async function markPaymentAuthorizedPendingCapture(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  amountPaise: number;
  method?: string;
}) {
  const order = await prisma.order.findFirst({
    where: { razorpayOrderId: params.razorpayOrderId },
  });
  if (!order || order.paymentStatus === "PAID") return;

  await prisma.$transaction(async (tx) => {
    await tx.order.update({
      where: { id: order.id },
      data: { paymentStatus: "AUTHORIZED" },
    });

    await tx.payment.updateMany({
      where: { orderId: order.id, providerOrderId: params.razorpayOrderId },
      data: {
        providerPaymentId: params.razorpayPaymentId,
        status: "AUTHORIZED",
        method: (params.method || "RAZORPAY_CHECKOUT").toUpperCase(),
      },
    });
  });
}

/**
 * Handles failed or cancelled payment attempt and optionally releases reservations.
 */
export async function markPaymentFailedOrCancelled(params: {
  orderId?: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  outcome: "FAILED" | "CANCELLED";
  reason?: string;
  releaseStock?: boolean;
}) {
  const order = await prisma.order.findFirst({
    where: params.orderId
      ? { id: params.orderId }
      : { razorpayOrderId: params.razorpayOrderId },
  });
  if (!order || order.paymentStatus === "PAID") {
    return { skipped: true };
  }

  await prisma.$transaction(async (tx) => {
    await tx.order.update({
      where: { id: order.id },
      data: {
        paymentStatus: params.outcome,
        status: params.outcome === "CANCELLED" ? "CANCELLED" : "PENDING_PAYMENT",
        shippingStatus: params.outcome === "CANCELLED" ? "CANCELLED" : "AWAITING_PAYMENT",
        cancelledAt: params.outcome === "CANCELLED" ? new Date() : undefined,
        cancellationReason: params.reason || undefined,
      },
    });

    await tx.payment.updateMany({
      where: { orderId: order.id },
      data: {
        status: params.outcome,
        providerPaymentId: params.razorpayPaymentId || undefined,
        failureReason: params.reason || `Payment ${params.outcome.toLowerCase()}`,
      },
    });

    if (params.releaseStock !== false) {
      await releaseReservationsForOrder(tx, order.id);
    }

    await tx.auditLog.create({
      data: {
        action: `PAYMENT_${params.outcome}`,
        entityType: "ORDER",
        entityId: order.id,
        details: params.reason || `Payment marked ${params.outcome}`,
      },
    });
  }, NEON_TX_OPTIONS);

  return { skipped: false, orderId: order.id };
}

/**
 * Reconciles an order directly against Razorpay Orders Payments API
 * so orders are recovered even if customer closed the browser right after paying.
 */
export async function reconcileOrderWithRazorpay(orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { payments: true },
  });
  if (!order) {
    throw new FulfillmentValidationError("Order not found.", 404);
  }
  if (order.paymentStatus === "PAID") {
    return { status: "PAID", reconciled: false, order };
  }
  if (!order.razorpayOrderId) {
    return { status: order.paymentStatus, reconciled: false, order };
  }

  const rzpPayments = await fetchRazorpayOrderPayments(order.razorpayOrderId);
  const captured = rzpPayments.items.find((p) => p.status === "captured");
  if (captured) {
    await finalizeCapturedPayment({
      orderId: order.id,
      razorpayOrderId: order.razorpayOrderId,
      razorpayPaymentId: captured.id,
      amountPaise: captured.amount,
      currency: captured.currency,
      method: captured.method,
    });
    const refreshed = await prisma.order.findUnique({ where: { id: order.id } });
    return { status: "PAID", reconciled: true, order: refreshed };
  }

  const authorized = rzpPayments.items.find((p) => p.status === "authorized");
  if (authorized) {
    await markPaymentAuthorizedPendingCapture({
      razorpayOrderId: order.razorpayOrderId,
      razorpayPaymentId: authorized.id,
      amountPaise: authorized.amount,
      method: authorized.method,
    });
    const refreshed = await prisma.order.findUnique({ where: { id: order.id } });
    return { status: "AUTHORIZED", reconciled: true, order: refreshed };
  }

  return { status: order.paymentStatus, reconciled: false, order };
}

/**
 * Cancels an order and restores ready-to-ship stock idempotently.
 */
export async function cancelOrderAndRestoreStock(params: {
  orderId: string;
  reason: string;
  performedBy: string;
}) {
  const order = await prisma.order.findUnique({
    where: { id: params.orderId },
    include: { items: true },
  });

  if (!order) throw new FulfillmentValidationError("Order not found.", 404);
  if (["SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED"].includes(order.shippingStatus)) {
    throw new FulfillmentValidationError(
      "Cannot cancel an order that has already shipped. Issue a refund/return instead.",
      400
    );
  }
  if (order.status === "CANCELLED") {
    return { alreadyCancelled: true, restoredUnits: 0 };
  }

  let restoredUnits = 0;

  await prisma.$transaction(async (tx) => {
    const claim = await tx.order.updateMany({
      where: { id: order.id, status: { not: "CANCELLED" } },
      data: {
        status: "CANCELLED",
        shippingStatus: "CANCELLED",
        cancelledAt: new Date(),
        cancellationReason: params.reason,
      },
    });
    if (claim.count !== 1) return;

    restoredUnits = await restoreStockForOrder(tx, order.id, "ORDER_CANCELLED_RESTORE");

    await tx.auditLog.create({
      data: {
        action: "ORDER_CANCELLED",
        entityType: "ORDER",
        entityId: order.id,
        details: `Cancelled (${params.reason}). Restored ${restoredUnits} ready-to-ship units.`,
        performedBy: params.performedBy,
      },
    });
  }, NEON_TX_OPTIONS);

  await sendTransactionalEmail("CANCELLATION", {
    recipient: order.customerEmail,
    recipientRole: "CUSTOMER",
    recipientName: order.customerName,
    orderNumber: order.orderNumber,
    orderId: order.id,
    trackingToken: order.trackingToken,
    totalPaise: order.totalPaise,
    cancellationReason: params.reason,
  });

  return { alreadyCancelled: false, restoredUnits };
}

/**
 * Initiates a real refund via Razorpay API and reflects Razorpay's actual refund status.
 * Guards against double-refunding and over-refunding.
 */
export async function initiateOrderRefund(params: {
  orderId: string;
  amountPaise?: number;
  reason: string;
  performedBy: string;
}) {
  const order = await prisma.order.findUnique({
    where: { id: params.orderId },
    include: {
      payments: {
        include: { refunds: true },
      },
    },
  });

  if (!order) throw new FulfillmentValidationError("Order not found.", 404);
  if (order.paymentStatus !== "PAID") {
    throw new FulfillmentValidationError(
      `Cannot refund order with payment status "${order.paymentStatus}".`,
      400
    );
  }

  const capturedPayment = order.payments.find(
    (p) => (p.status === "CAPTURED" || p.status === "SUCCESS") && p.providerPaymentId
  );
  if (!capturedPayment || !capturedPayment.providerPaymentId) {
    throw new FulfillmentValidationError(
      "No captured Razorpay payment ID found for this order.",
      400
    );
  }

  const existingRefunded = capturedPayment.refunds
    .filter((r) => r.status !== "FAILED")
    .reduce((sum, r) => sum + r.amountPaise, 0);

  const refundAmount = params.amountPaise ?? order.totalPaise - existingRefunded;
  if (refundAmount <= 0 || existingRefunded + refundAmount > order.totalPaise) {
    throw new FulfillmentValidationError(
      "Order has already been refunded or requested refund exceeds captured amount.",
      400
    );
  }

  const rzpRefund = await createRazorpayRefund({
    providerPaymentId: capturedPayment.providerPaymentId,
    amountPaise: refundAmount,
    reason: params.reason,
    orderNumber: order.orderNumber,
  });

  const normalizedStatus =
    rzpRefund.status === "processed"
      ? "PROCESSED"
      : rzpRefund.status === "failed"
      ? "FAILED"
      : "PENDING";

  const refundRecord = await prisma.$transaction(async (tx) => {
    const rec = await tx.refund.create({
      data: {
        paymentId: capturedPayment.id,
        orderId: order.id,
        providerRefundId: rzpRefund.id,
        amountPaise: rzpRefund.amount,
        currency: rzpRefund.currency || "INR",
        reason: params.reason,
        status: normalizedStatus,
        speedProcessed: rzpRefund.speed_processed || null,
        metadataJson: JSON.stringify(rzpRefund),
      },
    });

    if (normalizedStatus === "PROCESSED") {
      await tx.payment.update({
        where: { id: capturedPayment.id },
        data: { status: "REFUNDED" },
      });
      await tx.order.update({
        where: { id: order.id },
        data: {
          status: "REFUNDED",
          paymentStatus: "REFUNDED",
          shippingStatus: ["SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED"].includes(
            order.shippingStatus
          )
            ? order.shippingStatus
            : "CANCELLED",
        },
      });
      if (!["SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED"].includes(order.shippingStatus)) {
        await restoreStockForOrder(tx, order.id, "REFUND_RESTORE");
      }
    } else if (normalizedStatus === "PENDING") {
      await tx.payment.update({
        where: { id: capturedPayment.id },
        data: { status: "REFUND_PENDING" },
      });
      await tx.order.update({
        where: { id: order.id },
        data: { paymentStatus: "REFUND_PENDING" },
      });
    }

    await tx.auditLog.create({
      data: {
        action: `REFUND_${normalizedStatus}`,
        entityType: "ORDER",
        entityId: order.id,
        details: `Razorpay refund ${rzpRefund.id} (${refundAmount} paise) status: ${normalizedStatus}. Reason: ${params.reason}`,
        performedBy: params.performedBy,
      },
    });

    return rec;
  }, NEON_TX_OPTIONS);

  await sendTransactionalEmail("REFUND_CONFIRMATION", {
    recipient: order.customerEmail,
    recipientRole: "CUSTOMER",
    recipientName: order.customerName,
    orderNumber: order.orderNumber,
    orderId: order.id,
    trackingToken: order.trackingToken,
    totalPaise: order.totalPaise,
    refundAmountPaise: refundAmount,
    refundReason: params.reason,
    refundStatus: normalizedStatus,
    providerRefundId: rzpRefund.id,
  });

  return refundRecord;
}

/**
 * Syncs refund status from Razorpay webhook (`refund.processed` / `refund.failed`) or manual check.
 */
export async function applyRefundStatusUpdate(params: {
  providerRefundId: string;
  providerPaymentId?: string;
  status: "processed" | "failed" | "pending";
  speedProcessed?: string;
}) {
  const existing = await prisma.refund.findUnique({
    where: { providerRefundId: params.providerRefundId },
  });
  if (!existing) return { found: false };

  const normalized =
    params.status === "processed"
      ? "PROCESSED"
      : params.status === "failed"
      ? "FAILED"
      : "PENDING";

  if (existing.status === normalized) {
    return { found: true, unchanged: true, status: normalized };
  }

  const order = await prisma.order.findUnique({ where: { id: existing.orderId } });
  if (!order) return { found: false };

  await prisma.$transaction(async (tx) => {
    await tx.refund.update({
      where: { id: existing.id },
      data: {
        status: normalized,
        speedProcessed: params.speedProcessed || existing.speedProcessed,
      },
    });

    if (normalized === "PROCESSED") {
      await tx.payment.update({
        where: { id: existing.paymentId },
        data: { status: "REFUNDED" },
      });
      await tx.order.update({
        where: { id: order.id },
        data: {
          status: "REFUNDED",
          paymentStatus: "REFUNDED",
          shippingStatus: ["SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED"].includes(
            order.shippingStatus
          )
            ? order.shippingStatus
            : "CANCELLED",
        },
      });
      if (!["SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED"].includes(order.shippingStatus)) {
        await restoreStockForOrder(tx, order.id, "REFUND_PROCESSED_RESTORE");
      }
    } else if (normalized === "FAILED") {
      await tx.payment.update({
        where: { id: existing.paymentId },
        data: { status: "CAPTURED" },
      });
      await tx.order.update({
        where: { id: order.id },
        data: { paymentStatus: "PAID" },
      });
    }

    await tx.auditLog.create({
      data: {
        action: `REFUND_STATUS_${normalized}`,
        entityType: "ORDER",
        entityId: order.id,
        details: `Refund ${params.providerRefundId} transitioned to ${normalized}`,
      },
    });
  }, NEON_TX_OPTIONS);

  if (normalized === "PROCESSED") {
    await sendTransactionalEmail("REFUND_CONFIRMATION", {
      recipient: order.customerEmail,
      recipientRole: "CUSTOMER",
      recipientName: order.customerName,
      orderNumber: order.orderNumber,
      orderId: order.id,
      trackingToken: order.trackingToken,
      totalPaise: order.totalPaise,
      refundAmountPaise: existing.amountPaise,
      refundReason: existing.reason,
      refundStatus: "PROCESSED",
      providerRefundId: params.providerRefundId,
    });
  }

  return { found: true, unchanged: false, status: normalized };
}

export async function refreshRefundStatusFromRazorpay(refundId: string) {
  const rec = await prisma.refund.findUnique({ where: { id: refundId } });
  if (!rec || !rec.providerRefundId) {
    throw new FulfillmentValidationError("Refund record missing Razorpay refund ID.", 404);
  }
  const remote = await fetchRazorpayRefund(rec.providerRefundId);
  return applyRefundStatusUpdate({
    providerRefundId: remote.id,
    providerPaymentId: remote.payment_id,
    status: remote.status,
    speedProcessed: remote.speed_processed,
  });
}
