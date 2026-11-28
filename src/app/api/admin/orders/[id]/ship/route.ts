import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/admin-auth";
import {
  bookOrderWithShiprocket,
  createOrUpdateManualShipment,
} from "@/lib/providers/shipping";
import { sendTransactionalEmail } from "@/lib/providers/email/email-service";

const shipSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("manual"),
    courierName: z.string().trim().min(2, "Courier name is required").max(100),
    trackingNumber: z.string().trim().min(3, "AWB / tracking number is required").max(100),
    trackingUrl: z
      .string()
      .trim()
      .url("Tracking URL must start with https:// or http://")
      .optional()
      .or(z.literal("")),
    estimatedDeliveryDays: z.number().int().min(1).max(30).optional(),
    notes: z.string().trim().max(250).optional(),
  }),
  z.object({
    mode: z.literal("shiprocket"),
  }),
]);

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const unauth = await requireAdminApi(req);
  if (unauth) return unauth;

  try {
    const { id } = await params;
    const raw = await req.json();
    const parsed = shipSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, errors: parsed.error.flatten().fieldErrors, error: "Invalid shipment input." },
        { status: 400 }
      );
    }

    const order = await prisma.order.findUnique({ where: { id } });
    if (!order) {
      return NextResponse.json({ success: false, error: "Order not found." }, { status: 404 });
    }

    let result;
    if (parsed.data.mode === "shiprocket") {
      result = await bookOrderWithShiprocket(id);
    } else {
      result = await createOrUpdateManualShipment({
        orderId: id,
        courierName: parsed.data.courierName,
        trackingNumber: parsed.data.trackingNumber,
        trackingUrl: parsed.data.trackingUrl || undefined,
        estimatedDeliveryDays: parsed.data.estimatedDeliveryDays,
        notes: parsed.data.notes,
        markShipped: true,
      });
    }

    await prisma.auditLog.create({
      data: {
        action: result.alreadyExisted ? "SHIPMENT_UPDATED" : "ORDER_DISPATCHED",
        entityType: "ORDER",
        entityId: id,
        details: `${result.provider} shipment ${result.trackingNumber} via ${result.carrier}`,
        performedBy: "admin",
      },
    });

    if (!result.alreadyExisted || parsed.data.mode === "manual") {
      await sendTransactionalEmail("SHIPPING_CONFIRMATION", {
        recipient: order.customerEmail,
        recipientRole: "CUSTOMER",
        recipientName: order.customerName,
        orderNumber: order.orderNumber,
        orderId: order.id,
        trackingToken: order.trackingToken,
        totalPaise: order.totalPaise,
        carrier: result.carrier,
        trackingNumber: result.trackingNumber,
        trackingUrl: result.trackingUrl,
      });
    }

    return NextResponse.json({ success: true, shipment: result });
  } catch (err: any) {
    console.error("Ship order error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to dispatch order." },
      { status: 400 }
    );
  }
}
