import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { isRazorpayConfigured } from "@/lib/providers/payment";
import {
  markPaymentFailedOrCancelled,
  reconcileOrderWithRazorpay,
} from "@/lib/order-fulfillment";

const abandonSchema = z.object({
  orderId: z.string().min(1),
  trackingToken: z.string().min(8),
  reason: z.string().max(200).optional(),
  outcome: z.enum(["CANCELLED", "FAILED"]).default("CANCELLED"),
});

/**
 * Called when shopper closes Razorpay Checkout or payment fails.
 * First reconciles against Razorpay in case payment actually succeeded right before exit!
 * If no payment captured/authorized, marks cancelled/failed and releases reserved stock.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = abandonSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: "Invalid request." }, { status: 400 });
    }

    const { orderId, trackingToken, reason, outcome } = parsed.data;
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order || order.trackingToken !== trackingToken) {
      return NextResponse.json({ success: false, error: "Order not found." }, { status: 404 });
    }

    if (order.paymentStatus === "PAID") {
      return NextResponse.json({
        success: true,
        recovered: true,
        paymentStatus: "PAID",
        orderId: order.id,
        orderNumber: order.orderNumber,
        trackingToken: order.trackingToken,
      });
    }

    if (isRazorpayConfigured() && order.razorpayOrderId) {
      try {
        const reconciled = await reconcileOrderWithRazorpay(order.id);
        if (reconciled.status === "PAID" || reconciled.status === "AUTHORIZED") {
          return NextResponse.json({
            success: true,
            recovered: true,
            paymentStatus: reconciled.status,
            orderId: order.id,
            orderNumber: order.orderNumber,
            trackingToken: order.trackingToken,
          });
        }
      } catch (e) {
        console.warn("Reconcile check during checkout exit failed:", e);
      }
    }

    await markPaymentFailedOrCancelled({
      orderId: order.id,
      outcome,
      reason: reason || "Customer exited Razorpay checkout before completing payment",
      releaseStock: true,
    });

    return NextResponse.json({
      success: true,
      recovered: false,
      paymentStatus: outcome,
      releasedReservation: true,
    });
  } catch (err: any) {
    console.error("Abandon payment error:", err);
    return NextResponse.json({ success: false, error: "Failed to release checkout." }, { status: 500 });
  }
}
