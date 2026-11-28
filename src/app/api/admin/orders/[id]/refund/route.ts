import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getPaymentProvider } from "@/lib/providers/payment";
import { sendLocalEmail } from "@/lib/providers/email/email-service";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json().catch(() => ({}));
    const reason = body.reason || "Admin simulated refund";

    const order = await prisma.order.findUnique({
      where: { id },
      include: { payments: true },
    });

    if (!order) {
      return NextResponse.json({ success: false, error: "Order not found." }, { status: 404 });
    }

    const successfulPayment = order.payments.find(
      (p) => p.status === "SUCCESS" || order.paymentStatus === "PAID"
    );

    const paymentProvider = getPaymentProvider();

    if (successfulPayment) {
      await paymentProvider.refund({
        paymentId: successfulPayment.id,
        orderId: order.id,
        amountPaise: order.totalPaise,
        reason,
      });
    } else {
      // Direct refund simulation
      await prisma.order.update({
        where: { id },
        data: { status: "REFUNDED", paymentStatus: "REFUNDED" },
      });
    }

    // Send local confirmation email for refund
    await sendLocalEmail("REFUND_CONFIRMATION", {
      recipient: order.customerEmail,
      recipientName: order.customerName,
      orderNumber: order.orderNumber,
      totalPaise: order.totalPaise,
      refundAmountPaise: order.totalPaise,
      refundReason: reason,
    });

    await prisma.auditLog.create({
      data: {
        action: "REFUND_SIMULATED",
        entityType: "ORDER",
        entityId: order.id,
        details: `Simulated refund of ${order.totalPaise} paise for #${order.orderNumber}. Reason: ${reason}`,
        performedBy: "admin",
      },
    });

    return NextResponse.json({ success: true, message: "Refund simulated successfully." });
  } catch (err: any) {
    console.error("Refund error:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

