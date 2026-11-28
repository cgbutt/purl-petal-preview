import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { NEON_TX_OPTIONS, prisma } from "@/lib/prisma";
import { constantTimeCompare } from "@/lib/admin-auth";
import { sendTransactionalEmail } from "@/lib/providers/email/email-service";

function mapShiprocketStatus(raw: string): string | null {
  const s = (raw || "").toUpperCase();
  if (s.includes("DELIVERED")) return "DELIVERED";
  if (s.includes("OUT FOR DELIVERY")) return "OUT_FOR_DELIVERY";
  if (s.includes("PICKED UP") || s.includes("IN TRANSIT") || s.includes("SHIPPED")) return "SHIPPED";
  if (s.includes("CANCEL")) return "CANCELLED";
  return null;
}

export async function POST(req: NextRequest) {
  const configuredToken = process.env.SHIPROCKET_WEBHOOK_TOKEN?.trim();
  if (!configuredToken) {
    return NextResponse.json(
      { success: false, error: "Shiprocket webhook token not configured." },
      { status: 503 }
    );
  }

  const headerToken = req.headers.get("x-api-key")?.trim() || "";
  if (!headerToken || !constantTimeCompare(headerToken, configuredToken)) {
    return NextResponse.json({ success: false, error: "Unauthorized webhook." }, { status: 401 });
  }

  const rawBody = await req.text();
  let payload: any;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ success: false, error: "Invalid JSON." }, { status: 400 });
  }

  const awb = String(payload?.awb || "").trim();
  const currentStatus = String(payload?.current_status || "").trim();
  if (!awb || !currentStatus) {
    return NextResponse.json({ success: false, error: "Missing awb or status." }, { status: 400 });
  }

  const payloadHash = crypto.createHash("sha256").update(rawBody).digest("hex");
  const eventId = `sr:${awb}:${currentStatus}:${payloadHash.slice(0, 16)}`;

  try {
    await prisma.webhookEvent.create({
      data: {
        provider: "SHIPROCKET",
        eventId,
        eventType: currentStatus,
        payloadHash,
        status: "PROCESSING",
      },
    });
  } catch (err: any) {
    if (err?.code === "P2002") {
      return NextResponse.json({ success: true, duplicate: true });
    }
    throw err;
  }

  const mapped = mapShiprocketStatus(currentStatus);
  const shipment = await prisma.shipment.findFirst({
    where: {
      OR: [{ trackingNumber: awb }, { awbCode: awb }],
    },
    include: { order: true },
  });

  if (!shipment || !mapped) {
    await prisma.webhookEvent.update({
      where: { eventId },
      data: { status: "IGNORED" },
    });
    return NextResponse.json({ success: true, ignored: true });
  }

  await prisma.$transaction(async (tx) => {
    await tx.shipment.update({
      where: { id: shipment.id },
      data: {
        status: mapped,
        deliveredAt: mapped === "DELIVERED" ? new Date() : shipment.deliveredAt,
      },
    });

    await tx.order.update({
      where: { id: shipment.orderId },
      data: {
        shippingStatus: mapped,
        status: mapped === "DELIVERED" ? "DELIVERED" : shipment.order.status,
      },
    });

    await tx.auditLog.create({
      data: {
        action: "SHIPROCKET_STATUS_WEBHOOK",
        entityType: "ORDER",
        entityId: shipment.orderId,
        details: `AWB ${awb} updated to ${mapped} (${currentStatus})`,
      },
    });
  }, NEON_TX_OPTIONS);

  if (mapped === "DELIVERED") {
    await sendTransactionalEmail("DELIVERY_CONFIRMATION", {
      recipient: shipment.order.customerEmail,
      recipientRole: "CUSTOMER",
      recipientName: shipment.order.customerName,
      orderNumber: shipment.order.orderNumber,
      orderId: shipment.orderId,
      trackingToken: shipment.order.trackingToken,
      totalPaise: shipment.order.totalPaise,
    });
  }

  await prisma.webhookEvent.update({
    where: { eventId },
    data: { status: "PROCESSED" },
  });

  return NextResponse.json({ success: true, status: mapped });
}
