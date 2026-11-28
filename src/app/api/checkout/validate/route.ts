import { NextRequest, NextResponse } from "next/server";
import { NEON_TX_OPTIONS, prisma } from "@/lib/prisma";
import { releaseExpiredReservations } from "@/lib/inventory";
import { calculateCheckoutQuote, QuoteValidationError } from "@/lib/checkout-pricing";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { items, couponCode } = body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ success: false, error: "Bag is empty." }, { status: 400 });
    }

    // Release expired holds first so accurate live availability is returned
    await prisma.$transaction(async (tx) => {
      await releaseExpiredReservations(tx);
    }, NEON_TX_OPTIONS);

    const quote = await calculateCheckoutQuote({ items, couponCode });

    return NextResponse.json({
      success: true,
      subtotalPaise: quote.subtotalPaise,
      discountPaise: quote.discountPaise,
      shippingFeePaise: quote.shippingFeePaise,
      totalPaise: quote.totalPaise,
      estimatedProductionDays: quote.estimatedProductionDays,
      hasMadeToOrder: quote.hasMadeToOrder,
      hasReadyToShip: quote.hasReadyToShip,
      appliedCoupon: quote.appliedCoupon,
      couponError: quote.couponError || null,
      validatedItems: quote.items,
    });
  } catch (err: any) {
    if (err instanceof QuoteValidationError) {
      return NextResponse.json({ success: false, error: err.message }, { status: err.statusCode });
    }
    console.error("Cart validation error:", err);
    return NextResponse.json(
      { success: false, error: "Unable to validate cart right now." },
      { status: 500 }
    );
  }
}
