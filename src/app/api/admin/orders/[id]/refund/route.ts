import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/admin-auth";
import {
  FulfillmentValidationError,
  initiateOrderRefund,
  refreshRefundStatusFromRazorpay,
} from "@/lib/order-fulfillment";

const refundSchema = z.object({
  reason: z.string().trim().min(3).max(200).default("Admin initiated refund"),
  amountPaise: z.number().int().positive().optional(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const unauth = await requireAdminApi(req);
  if (unauth) return unauth;

  try {
    const { id } = await params;
    const raw = await req.json().catch(() => ({}));
    const parsed = refundSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: "Invalid refund payload." }, { status: 400 });
    }

    const refund = await initiateOrderRefund({
      orderId: id,
      amountPaise: parsed.data.amountPaise,
      reason: parsed.data.reason,
      performedBy: "admin",
    });

    return NextResponse.json({
      success: true,
      refund,
      message:
        refund.status === "PROCESSED"
          ? `Refund ${refund.providerRefundId} processed cleanly.`
          : `Refund ${refund.providerRefundId} initiated with Razorpay (current status: ${refund.status}).`,
    });
  } catch (err: any) {
    if (err instanceof FulfillmentValidationError) {
      return NextResponse.json({ success: false, error: err.message }, { status: err.statusCode });
    }
    console.error("Refund error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to initiate Razorpay refund." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const unauth = await requireAdminApi(req);
  if (unauth) return unauth;

  try {
    const { id } = await params;
    const latestRefund = await prisma.refund.findFirst({
      where: { orderId: id },
      orderBy: { createdAt: "desc" },
    });

    if (!latestRefund) {
      return NextResponse.json({ success: false, error: "No refund found for order." }, { status: 404 });
    }

    const synced = await refreshRefundStatusFromRazorpay(latestRefund.id);
    return NextResponse.json({ success: true, ...synced });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
