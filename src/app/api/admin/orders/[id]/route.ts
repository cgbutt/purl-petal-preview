import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/admin-auth";
import { cancelOrderAndRestoreStock } from "@/lib/order-fulfillment";
import { sendTransactionalEmail } from "@/lib/providers/email/email-service";

const updateSchema = z.object({
  status: z
    .enum([
      "PENDING_PAYMENT",
      "CONFIRMED",
      "PROCESSING",
      "SHIPPED",
      "DELIVERED",
      "CANCELLED",
      "REFUNDED",
      "NEEDS_ATTENTION",
    ])
    .optional(),
  shippingStatus: z
    .enum([
      "AWAITING_PAYMENT",
      "PREPARING",
      "PACKED",
      "SHIPPED",
      "OUT_FOR_DELIVERY",
      "DELIVERED",
      "CANCELLED",
    ])
    .optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const unauth = await requireAdminApi(req);
  if (unauth) return unauth;

  try {
    const { id } = await params;
    const raw = await req.json();
    const parsed = updateSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: "Invalid status payload." }, { status: 400 });
    }

    const existing = await prisma.order.findUnique({
      where: { id },
      include: { shipments: true },
    });
    if (!existing) {
      return NextResponse.json({ success: false, error: "Order not found." }, { status: 404 });
    }

    const { status, shippingStatus } = parsed.data;

    if (status === "CANCELLED" || shippingStatus === "CANCELLED") {
      const cancelResult = await cancelOrderAndRestoreStock({
        orderId: id,
        reason: "Cancelled by admin",
        performedBy: "admin",
      });
      const updated = await prisma.order.findUnique({
        where: { id },
        include: { shipments: true, payments: { include: { refunds: true } } },
      });
      return NextResponse.json({ success: true, order: updated, ...cancelResult });
    }

    if (
      (shippingStatus === "SHIPPED" || shippingStatus === "OUT_FOR_DELIVERY") &&
      existing.shipments.length === 0
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Enter a courier name and AWB tracking number (or book Shiprocket) before marking an order Shipped.",
        },
        { status: 400 }
      );
    }

    const data: Record<string, any> = {};
    if (status) data.status = status;
    if (shippingStatus) {
      data.shippingStatus = shippingStatus;
      if (shippingStatus === "DELIVERED") data.status = "DELIVERED";
      if (shippingStatus === "PACKED" && existing.status === "CONFIRMED") {
        data.status = "PROCESSING";
      }
    }

    const updated = await prisma.order.update({
      where: { id },
      data,
      include: { shipments: true },
    });

    if (shippingStatus && updated.shipments[0]) {
      await prisma.shipment.update({
        where: { id: updated.shipments[0].id },
        data: {
          status: shippingStatus,
          dispatchedAt: shippingStatus === "SHIPPED" ? new Date() : updated.shipments[0].dispatchedAt,
          deliveredAt: shippingStatus === "DELIVERED" ? new Date() : updated.shipments[0].deliveredAt,
        },
      });
    }

    await prisma.auditLog.create({
      data: {
        action: "ORDER_UPDATED",
        entityType: "ORDER",
        entityId: id,
        details: `Order #${updated.orderNumber} updated: ${JSON.stringify(data)}`,
        performedBy: "admin",
      },
    });

    if (shippingStatus === "DELIVERED" && existing.shippingStatus !== "DELIVERED") {
      await sendTransactionalEmail("DELIVERY_CONFIRMATION", {
        recipient: updated.customerEmail,
        recipientRole: "CUSTOMER",
        recipientName: updated.customerName,
        orderNumber: updated.orderNumber,
        orderId: updated.id,
        trackingToken: updated.trackingToken,
        totalPaise: updated.totalPaise,
      });
    }

    return NextResponse.json({ success: true, order: updated });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
