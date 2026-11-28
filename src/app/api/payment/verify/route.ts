import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  fetchRazorpayPayment,
  isRazorpayConfigured,
  verifyRazorpayCheckoutSignature,
} from "@/lib/providers/payment";
import {
  finalizeCapturedPayment,
  FulfillmentValidationError,
  markPaymentAuthorizedPendingCapture,
  markPaymentFailedOrCancelled,
} from "@/lib/order-fulfillment";

const verifySchema = z.object({
  orderId: z.string().min(1),
  trackingToken: z.string().min(8),
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    if (!isRazorpayConfigured()) {
      return NextResponse.json(
        { success: false, error: "Payment gateway is not configured." },
        { status: 503 }
      );
    }

    const body = await req.json();
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Missing required Razorpay verification fields." },
        { status: 400 }
      );
    }

    const {
      orderId,
      trackingToken,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = parsed.data;

    // 1. Verify customer owns this pending order via trackingToken
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order || order.trackingToken !== trackingToken) {
      return NextResponse.json({ success: false, error: "Order not found." }, { status: 404 });
    }

    if (order.razorpayOrderId && order.razorpayOrderId !== razorpay_order_id) {
      return NextResponse.json(
        { success: false, error: "Order payment reference mismatch." },
        { status: 400 }
      );
    }

    // If already finalized (e.g. webhook beat client callback), return idempotent success
    if (order.paymentStatus === "PAID") {
      return NextResponse.json({
        success: true,
        status: "CAPTURED",
        orderId: order.id,
        orderNumber: order.orderNumber,
        trackingToken: order.trackingToken,
        alreadyProcessed: true,
      });
    }

    // 2. Cryptographically verify Razorpay Checkout HMAC-SHA256 signature
    const sigValid = verifyRazorpayCheckoutSignature({
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
    });

    if (!sigValid) {
      await prisma.auditLog.create({
        data: {
          action: "INVALID_CHECKOUT_SIGNATURE",
          entityType: "ORDER",
          entityId: order.id,
          details: `Invalid Razorpay signature for payment ${razorpay_payment_id}`,
        },
      });
      return NextResponse.json(
        { success: false, error: "Payment signature verification failed." },
        { status: 400 }
      );
    }

    // 3. Query Razorpay Payment API directly to verify order_id, amount, currency & CAPTURE status
    const paymentEntity = await fetchRazorpayPayment(razorpay_payment_id);

    if (paymentEntity.order_id !== razorpay_order_id) {
      return NextResponse.json(
        { success: false, error: "Provider payment does not belong to this order." },
        { status: 400 }
      );
    }

    if (paymentEntity.currency?.toUpperCase() !== "INR" || paymentEntity.amount !== order.totalPaise) {
      return NextResponse.json(
        { success: false, error: "Provider payment amount or currency mismatch." },
        { status: 400 }
      );
    }

    if (paymentEntity.status === "captured") {
      const result = await finalizeCapturedPayment({
        orderId: order.id,
        razorpayOrderId: razorpay_order_id,
        razorpayPaymentId: paymentEntity.id,
        amountPaise: paymentEntity.amount,
        currency: paymentEntity.currency,
        method: paymentEntity.method,
      });

      return NextResponse.json({
        success: true,
        status: "CAPTURED",
        ...result,
      });
    }

    if (paymentEntity.status === "authorized") {
      await markPaymentAuthorizedPendingCapture({
        razorpayOrderId: razorpay_order_id,
        razorpayPaymentId: paymentEntity.id,
        amountPaise: paymentEntity.amount,
        method: paymentEntity.method,
      });

      return NextResponse.json(
        {
          success: false,
          status: "PENDING_CAPTURE",
          error:
            "Payment is authorized and awaiting final bank capture confirmation. Your order will automatically confirm once captured.",
        },
        { status: 202 }
      );
    }

    await markPaymentFailedOrCancelled({
      orderId: order.id,
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: paymentEntity.id,
      outcome: "FAILED",
      reason: paymentEntity.error_description || `Payment status: ${paymentEntity.status}`,
      releaseStock: false,
    });

    return NextResponse.json(
      {
        success: false,
        status: paymentEntity.status.toUpperCase(),
        error: paymentEntity.error_description || "Payment was not captured.",
      },
      { status: 400 }
    );
  } catch (err: any) {
    if (err instanceof FulfillmentValidationError) {
      return NextResponse.json({ success: false, error: err.message }, { status: err.statusCode });
    }
    console.error("Razorpay verification error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Payment verification failed." },
      { status: 500 }
    );
  }
}
