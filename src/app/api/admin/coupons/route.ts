import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const coupons = await prisma.coupon.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ success: true, coupons });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { code, discountPercentage, discountPaise = 0, minSpendPaise = 0, freeShipping = false, description } = body;

    if (!code) {
      return NextResponse.json({ success: false, error: "Code is required" }, { status: 400 });
    }

    const created = await prisma.coupon.create({
      data: {
        code: code.trim().toUpperCase(),
        discountPercentage: discountPercentage ? Number(discountPercentage) : null,
        discountPaise: Number(discountPaise) || 0,
        minSpendPaise: Number(minSpendPaise) || 0,
        freeShipping: Boolean(freeShipping),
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

