import { NextRequest, NextResponse } from "next/server";
import { sendLocalEmail } from "@/lib/providers/email/email-service";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { template = "ORDER_CONFIRMATION", email = "client@example.com" } = body;

    const dummyOrderNumber = `PNP-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    const result = await sendLocalEmail(template as any, {
      recipient: email,
      recipientName: "Meera Kapoor",
      orderNumber: dummyOrderNumber,
      totalPaise: 127800,
      subtotalPaise: 119900,
      shippingFeePaise: 7900,
      carrier: "Purl Express Botanical Delivery",
      trackingNumber: `PNP-TRK-${Date.now().toString().slice(-6)}-99`,
      refundAmountPaise: 119900,
      refundReason: "Requested color variant adjustment",
      items: [
        {
          title: "Forever Rose Bouquet",
          variantName: "Crimson Red",
          quantity: 1,
          pricePaise: 99900,
        },
        {
          title: "Crochet Bag Charm",
          variantName: "Wild Strawberry",
          quantity: 1,
          pricePaise: 19900,
        },
      ],
    });

    return NextResponse.json({ success: true, email: result });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

