import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { status, shippingStatus } = await req.json();

    const data: any = {};
    if (status) data.status = status;
    if (shippingStatus) data.shippingStatus = shippingStatus;

    const updated = await prisma.order.update({
      where: { id },
      data,
      include: { shipments: true },
    });

    // Sync shipment if shipping status changed
    if (shippingStatus && updated.shipments[0]) {
      await prisma.shipment.update({
        where: { id: updated.shipments[0].id },
        data: {
          status: shippingStatus,
          dispatchedAt: shippingStatus === "SHIPPED" ? new Date() : undefined,
          deliveredAt: shippingStatus === "DELIVERED" ? new Date() : undefined,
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

    return NextResponse.json({ success: true, order: updated });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

