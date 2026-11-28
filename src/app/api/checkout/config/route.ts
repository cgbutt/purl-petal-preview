import { NextResponse } from "next/server";
import { getRazorpayPublicConfig } from "@/lib/providers/payment";
import { getShippingMode } from "@/lib/providers/shipping";

export async function GET() {
  const rzp = getRazorpayPublicConfig();
  return NextResponse.json({
    success: true,
    paymentsEnabled: rzp.enabled,
    mode: rzp.mode,
    razorpayKeyId: rzp.enabled ? rzp.keyId : null,
    reason: rzp.reason || null,
    shippingMode: getShippingMode(),
  });
}
