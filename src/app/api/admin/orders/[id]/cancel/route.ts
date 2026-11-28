import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/admin-auth";
import {
  cancelOrderAndRestoreStock,
  FulfillmentValidationError,
} from "@/lib/order-fulfillment";

const cancelSchema = z.object({
  reason: z.string().trim().min(3).max(200).default("Order cancelled by seller"),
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
    const parsed = cancelSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: "Invalid reason." }, { status: 400 });
    }

    const result = await cancelOrderAndRestoreStock({
      orderId: id,
      reason: parsed.data.reason,
      performedBy: "admin",
    });

    return NextResponse.json({ success: true, ...result });
  } catch (err: any) {
    if (err instanceof FulfillmentValidationError) {
      return NextResponse.json({ success: false, error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
