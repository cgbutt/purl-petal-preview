import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * Protected guest order tracking endpoint.
 * Requires EITHER an unguessable trackingToken OR orderNumber + matching email/phone.
 * Exposes only non-sensitive customer tracking details and never invents fake AWB numbers.
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const token = searchParams.get("token")?.trim() || "";
    const orderNumber = searchParams.get("order")?.trim() || "";
    const verify = searchParams.get("verify")?.trim() || "";

    let order = null;

    if (token && token.length >= 16) {
      order = await prisma.order.findUnique({
        where: { trackingToken: token },
        include: {
          items: true,
          shippingAddress: true,
          shipments: { orderBy: { createdAt: "desc" } },
        },
      });
    } else if (orderNumber && verify) {
      const candidate = await prisma.order.findUnique({
        where: { orderNumber: orderNumber.toUpperCase() },
        include: {
          items: true,
          shippingAddress: true,
          shipments: { orderBy: { createdAt: "desc" } },
        },
      });

      if (candidate) {
        const cleanVerify = verify.toLowerCase();
        const emailMatch = candidate.customerEmail.toLowerCase() === cleanVerify;
        const phoneDigits = candidate.customerPhone.replace(/\D/g, "");
        const verifyDigits = verify.replace(/\D/g, "");
        const phoneMatch = verifyDigits.length === 10 && phoneDigits.endsWith(verifyDigits);

        if (emailMatch || phoneMatch) {
          order = candidate;
        }
      }
    } else if (orderNumber && !verify) {
      return NextResponse.json(
        {
          success: false,
          requiresVerification: true,
          error:
            "Please also enter the email address or 10-digit mobile number used at checkout, or open your private tracking link.",
        },
        { status: 400 }
      );
    } else {
      return NextResponse.json(
        { success: false, error: "A valid tracking link or order number + email/phone is required." },
        { status: 400 }
      );
    }

    if (!order) {
      return NextResponse.json(
        {
          success: false,
          error: "No matching order found. Please check your tracking link or verification details.",
        },
        { status: 404 }
      );
    }

    const shipment = order.shipments[0] || null;
    const hasShipment = Boolean(shipment && shipment.trackingNumber);

    const timelineSteps = [
      {
        key: "PREPARING",
        label: order.estimatedProductionDays > 0 ? "Handcrafting & Preparing" : "Preparing your order",
        desc:
          order.estimatedProductionDays > 0
            ? `In studio crafting (~${order.estimatedProductionDays} business days)`
            : "Payment confirmed; preparing at our studio",
      },
      {
        key: "PACKED",
        label: "Packed with Care",
        desc: "Enclosed in archival kraft tissue and secured",
      },
      {
        key: "SHIPPED",
        label: "Dispatched",
        desc: hasShipment
          ? `Handed to ${shipment!.carrier}`
          : "Awaiting courier handover",
      },
      {
        key: "OUT_FOR_DELIVERY",
        label: "Out for Delivery",
        desc: "With local delivery partner",
      },
      {
        key: "DELIVERED",
        label: "Delivered",
        desc: "Safely received",
      },
    ];

    const statusKey =
      order.shippingStatus === "ORDER_RECEIVED" ? "PREPARING" : order.shippingStatus;
    const foundIdx = timelineSteps.findIndex((s) => s.key === statusKey);
    const activeIndex = order.paymentStatus === "PAID" ? Math.max(0, foundIdx) : -1;

    return NextResponse.json({
      success: true,
      orderNumber: order.orderNumber,
      status: order.status,
      paymentStatus: order.paymentStatus,
      shippingStatus: order.shippingStatus,
      statusHeadline:
        order.status === "CANCELLED"
          ? "Order Cancelled"
          : order.status === "REFUNDED"
          ? "Order Refunded"
          : order.paymentStatus !== "PAID"
          ? "Awaiting Payment Confirmation"
          : hasShipment
          ? order.shippingStatus.replace(/_/g, " ")
          : "Preparing your order",
      hasShipment,
      courierName: hasShipment ? shipment!.carrier : null,
      trackingNumber: hasShipment ? shipment!.trackingNumber : null,
      trackingUrl: hasShipment ? shipment!.trackingUrl : null,
      estimatedProductionDays: order.estimatedProductionDays,
      estimatedTransitDays: shipment?.estimatedDeliveryDays || order.estimatedTransitDays || 4,
      createdAt: order.createdAt,
      destination: order.shippingAddress
        ? `${order.shippingAddress.city}, ${order.shippingAddress.state}`
        : "India",
      timeline: timelineSteps.map((step, idx) => ({
        ...step,
        completed: activeIndex >= 0 && idx < activeIndex || (statusKey === "DELIVERED" && idx === activeIndex),
        current: activeIndex >= 0 && idx === activeIndex && statusKey !== "DELIVERED",
      })),
      items: order.items.map((i) => ({
        title: i.title,
        variantName: i.variantName,
        quantity: i.quantity,
        isMadeToOrder: i.isMadeToOrder,
        productionDays: i.productionDays,
        image: i.image,
      })),
    });
  } catch (err: any) {
    console.error("Tracking error:", err);
    return NextResponse.json(
      { success: false, error: "Unable to load tracking details right now." },
      { status: 500 }
    );
  }
}
