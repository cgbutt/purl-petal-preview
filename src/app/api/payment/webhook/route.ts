import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyRazorpayWebhookSignature } from "@/lib/providers/payment";
import {
  applyRefundStatusUpdate,
  finalizeCapturedPayment,
  markPaymentAuthorizedPendingCapture,
  markPaymentFailedOrCancelled,
} from "@/lib/order-fulfillment";

export async function POST(req: NextRequest) {
  let rawBody = "";
  try {
    // Must read exact raw text body BEFORE parsing JSON for HMAC verification
    rawBody = await req.text();
  } catch {
    return NextResponse.json({ success: false, error: "Invalid request body." }, { status: 400 });
  }

  const signature = req.headers.get("x-razorpay-signature");
  if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
    return NextResponse.json(
      { success: false, error: "Invalid Razorpay webhook signature." },
      { status: 401 }
    );
  }

  let payload: any;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ success: false, error: "Malformed JSON payload." }, { status: 400 });
  }

  const eventType: string = payload?.event || "unknown";
  const payloadHash = crypto.createHash("sha256").update(rawBody).digest("hex");
  const headerEventId = req.headers.get("x-razorpay-event-id")?.trim();
  const eventId = headerEventId || `rzp:${eventType}:${payloadHash.slice(0, 32)}`;

  // Idempotency guard against duplicate webhook deliveries
  try {
    await prisma.webhookEvent.create({
      data: {
        provider: "RAZORPAY",
        eventId,
        eventType,
        payloadHash,
        status: "PROCESSING",
      },
    });
  } catch (err: any) {
    // Unique constraint hit => exact duplicate delivery already seen
    if (err?.code === "P2002") {
      return NextResponse.json({ success: true, duplicate: true });
    }
    throw err;
  }

  try {
    const paymentEntity = payload?.payload?.payment?.entity;
    const orderEntity = payload?.payload?.order?.entity;
    const refundEntity = payload?.payload?.refund?.entity;

    if (eventType === "payment.captured" && paymentEntity) {
      if (paymentEntity.order_id && paymentEntity.status === "captured") {
        await finalizeCapturedPayment({
          razorpayOrderId: paymentEntity.order_id,
          razorpayPaymentId: paymentEntity.id,
          amountPaise: paymentEntity.amount,
          currency: paymentEntity.currency || "INR",
          method: paymentEntity.method,
          webhookEventId: eventId,
        });
      }
    } else if (eventType === "order.paid" && orderEntity && paymentEntity) {
      if (paymentEntity.status === "captured") {
        await finalizeCapturedPayment({
          razorpayOrderId: orderEntity.id,
          razorpayPaymentId: paymentEntity.id,
          amountPaise: paymentEntity.amount,
          currency: paymentEntity.currency || orderEntity.currency || "INR",
          method: paymentEntity.method,
          webhookEventId: eventId,
        });
      }
    } else if (eventType === "payment.authorized" && paymentEntity) {
      if (paymentEntity.order_id) {
        await markPaymentAuthorizedPendingCapture({
          razorpayOrderId: paymentEntity.order_id,
          razorpayPaymentId: paymentEntity.id,
          amountPaise: paymentEntity.amount,
          method: paymentEntity.method,
        });
      }
    } else if (eventType === "payment.failed" && paymentEntity) {
      if (paymentEntity.order_id) {
        await markPaymentFailedOrCancelled({
          razorpayOrderId: paymentEntity.order_id,
          razorpayPaymentId: paymentEntity.id,
          outcome: "FAILED",
          reason:
            paymentEntity.error_description ||
            paymentEntity.error_reason ||
            "Payment failed at bank/UPI",
          releaseStock: false,
        });
      }
    } else if (
      (eventType === "refund.processed" ||
        eventType === "refund.failed" ||
        eventType === "refund.created") &&
      refundEntity
    ) {
      await applyRefundStatusUpdate({
        providerRefundId: refundEntity.id,
        providerPaymentId: refundEntity.payment_id,
        status: refundEntity.status,
        speedProcessed: refundEntity.speed_processed,
      });
    }

    await prisma.webhookEvent.update({
      where: { eventId },
      data: { status: "PROCESSED" },
    });

    return NextResponse.json({ success: true, eventId, eventType });
  } catch (err: any) {
    await prisma.webhookEvent.update({
      where: { eventId },
      data: {
        status: "FAILED",
        error: err?.message || "Webhook processing failed",
      },
    });
    console.error("Razorpay webhook handler error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Webhook error" },
      { status: 500 }
    );
  }
}
