import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const orders = await prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        shippingAddress: true,
        items: true,
      },
    });

    const headers = [
      "Order Number",
      "Customer Name",
      "Customer Email",
      "Customer Phone",
      "Total INR",
      "Subtotal INR",
      "Discount INR",
      "Shipping Fee INR",
      "Order Status",
      "Payment Status",
      "Shipping Status",
      "Tracking Token",
      "Destination City",
      "Destination State",
      "PIN Code",
      "Date Created",
    ];

    const rows = orders.map((o) => {
      return [
        `"${o.orderNumber}"`,
        `"${o.customerName.replace(/"/g, '""')}"`,
        `"${o.customerEmail}"`,
        `"${o.customerPhone}"`,
        (o.totalPaise / 100).toFixed(2),
        (o.subtotalPaise / 100).toFixed(2),
        (o.discountPaise / 100).toFixed(2),
        (o.shippingFeePaise / 100).toFixed(2),
        `"${o.status}"`,
        `"${o.paymentStatus}"`,
        `"${o.shippingStatus}"`,
        `"${o.trackingToken}"`,
        `"${(o.shippingAddress?.city || "").replace(/"/g, '""')}"`,
        `"${(o.shippingAddress?.state || "").replace(/"/g, '""')}"`,
        `"${o.shippingAddress?.postalCode || ""}"`,
        `"${new Date(o.createdAt).toISOString()}"`,
      ].join(",");
    });

    const csvContent = [headers.join(","), ...rows].join("\n");

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="purl-and-petal-orders-${new Date()
          .toISOString()
          .slice(0, 10)}.csv"`,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

