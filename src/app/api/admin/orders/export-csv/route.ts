import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/admin-auth";

function safeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? "");
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export async function GET(req: NextRequest) {
  const unauth = await requireAdminApi(req);
  if (unauth) return unauth;

  try {
    const orders = await prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        shippingAddress: true,
        items: true,
        shipments: true,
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
      "Courier",
      "Tracking Number",
      "Destination City",
      "Destination State",
      "PIN Code",
      "Date Created",
    ];

    const rows = orders.map((o) => {
      const shipment = o.shipments[0];
      return [
        safeCsvCell(o.orderNumber),
        safeCsvCell(o.customerName),
        safeCsvCell(o.customerEmail),
        safeCsvCell(o.customerPhone),
        (o.totalPaise / 100).toFixed(2),
        (o.subtotalPaise / 100).toFixed(2),
        (o.discountPaise / 100).toFixed(2),
        (o.shippingFeePaise / 100).toFixed(2),
        safeCsvCell(o.status),
        safeCsvCell(o.paymentStatus),
        safeCsvCell(o.shippingStatus),
        safeCsvCell(shipment?.carrier || ""),
        safeCsvCell(shipment?.trackingNumber || ""),
        safeCsvCell(o.shippingAddress?.city || ""),
        safeCsvCell(o.shippingAddress?.state || ""),
        safeCsvCell(o.shippingAddress?.postalCode || ""),
        safeCsvCell(new Date(o.createdAt).toISOString()),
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
