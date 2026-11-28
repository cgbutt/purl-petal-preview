import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { isRazorpayConfigured } from "@/lib/providers/payment";
import { reconcileOrderWithRazorpay } from "@/lib/order-fulfillment";

const reconcileSchema = z.object({
  orderId: z.string().min(1),
  trackingToken: z.string().min(8),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = reconcileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: "Invalid request." }, { status: 400 });
    }

    const order = await prisma.order.findUnique({
      where: { id: parsed.data.orderId },
    });
    if (!order || order.trackingToken !== parsed.data.trackingToken) {
      return NextResponse.json({ success: false, error: "Order not found." }, { status: 404 });
    }

    if (order.paymentStatus === "PAID") {
      return NextResponse.json({
        success: true,
        paymentStatus: "PAID",
        status: order.status,
        orderNumber: order.orderNumber,
      });
    }

    if (isRazorpayConfigured() && order.razorpayOrderId) {
      const res = await reconcileOrderWithRazorpay(order.id);
      return NextResponse.json({
        success: true,
        paymentStatus: res.status,
        reconciled: res.reconciled,
        status: res.order?.status || order.status,
        orderNumber: order.orderNumber,
      });
    }

    return NextResponse.json({
      success: true,
      paymentStatus: order.paymentStatus,
      reconciled: false,
      status: order.status,
      orderNumber: order.orderNumber,
    });
  } catch (err: any) {
    console.error("Order reconcile error:", err);
    return NextResponse.json({ success: false, error: err?.message || "Reconcile error" }, { status: 500 });
  }
}
