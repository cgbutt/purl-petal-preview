import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/admin-auth";

export async function GET(req: NextRequest) {
  const unauth = await requireAdminApi(req);
  if (unauth) return unauth;

  try {
    const coupons = await prisma.coupon.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ success: true, coupons });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

const createCouponSchema = z.object({
  code: z.string().trim().min(2).max(40),
  discountPercentage: z.number().int().min(1).max(90).optional(),
  discountPaise: z.number().int().min(0).max(1000000).default(0),
  minSpendPaise: z.number().int().min(0).default(0),
  freeShipping: z.boolean().default(false),
  description: z.string().trim().max(200).optional(),
});

export async function POST(req: NextRequest) {
  const unauth = await requireAdminApi(req);
  if (unauth) return unauth;

  try {
    const raw = await req.json();
    const parsed = createCouponSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: "Invalid coupon details." }, { status: 400 });
    }

    const { code, discountPercentage, discountPaise, minSpendPaise, freeShipping, description } =
      parsed.data;

    const created = await prisma.coupon.create({
      data: {
        code: code.toUpperCase(),
        discountPercentage: discountPercentage ?? null,
        discountPaise,
        minSpendPaise,
        freeShipping,
        description: description || null,
        maxUses: 500,
        isActive: true,
      },
    });

    return NextResponse.json({ success: true, coupon: created });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const unauth = await requireAdminApi(req);
  if (unauth) return unauth;

  try {
    const { id, isActive } = await req.json();
    if (!id || typeof isActive !== "boolean") {
      return NextResponse.json({ success: false, error: "id and isActive required." }, { status: 400 });
    }
    const updated = await prisma.coupon.update({
      where: { id },
      data: { isActive },
    });
    return NextResponse.json({ success: true, coupon: updated });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
