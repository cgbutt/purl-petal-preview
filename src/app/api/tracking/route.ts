import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const query = searchParams.get("q") || searchParams.get("token") || "";

    if (!query.trim()) {
      return NextResponse.json({ success: false, error: "Tracking query or token required." }, { status: 400 });
    }

    const clean = query.trim();

    // Query by trackingToken, orderNumber, or shipment trackingNumber
    const order = await prisma.order.findFirst({
      where: {
        OR: [
          { trackingToken: clean },
          { orderNumber: clean },
          { shipments: { some: { trackingNumber: clean } } },
        ],
      },
      include: {
        items: true,
        shippingAddress: true,
        shipments: {
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!order) {
      return NextResponse.json({
        success: false,
        error: "No dispatch found matching this tracking reference or order number.",
      }, { status: 404 });
    }

    const shipment = order.shipments[0];

    const timelineSteps = [
      { key: "ORDER_RECEIVED", label: "Order Received", desc: "Order registered and queued at studio" },
      { key: "PROCESSING", label: "Artisan Assembling", desc: "Petals and stitches being carefully prepared" },
      { key: "PACKED", label: "Packed with Care", desc: "Enclosed in archival kraft tissue and secured" },
      { key: "SHIPPED", label: "In Transit", desc: `Dispatched with ${shipment?.carrier || "Express Courier"}` },
      { key: "OUT_FOR_DELIVERY", label: "Out for Delivery", desc: "Arriving at your doorstep today" },
      { key: "DELIVERED", label: "Delivered", desc: "Safely received and ready to bloom forever" },
    ];

    const currentStatusIndex = timelineSteps.findIndex((s) => s.key === order.shippingStatus);
    const activeIndex = currentStatusIndex !== -1 ? currentStatusIndex : 1;

    return NextResponse.json({
      success: true,
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      status: order.status,
      shippingStatus: order.shippingStatus,
      trackingNumber: shipment?.trackingNumber || "Pending Courier Allotment",
      carrier: shipment?.carrier || "Purl Express Logistics",
      estimatedDeliveryDays: shipment?.estimatedDeliveryDays || 3,
      createdAt: order.createdAt,
      destination: order.shippingAddress
        ? `${order.shippingAddress.city}, ${order.shippingAddress.state} (${order.shippingAddress.postalCode})`
        : "Domestic",
      timeline: timelineSteps.map((step, idx) => ({
        ...step,
        completed: idx <= activeIndex,
        current: idx === activeIndex,
      })),
      items: order.items.map((i) => ({
        title: i.title,
        variantName: i.variantName,
        quantity: i.quantity,
        image: i.image,
      })),
    });
  } catch (err: any) {
    console.error("Tracking error:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

