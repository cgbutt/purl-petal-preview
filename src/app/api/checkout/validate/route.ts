import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { items, couponCode } = body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ success: false, error: "Cart is empty" }, { status: 400 });
    }

    let subtotalPaise = 0;
    const validatedItems = [];

    for (const item of items) {
      const product = await prisma.product.findUnique({
        where: { id: item.productId },
        include: { variants: true },
      });

      if (!product || product.isArchived) {
        return NextResponse.json(
          { success: false, error: `Product '${item.title}' is no longer available.` },
          { status: 400 }
        );
      }

      let pricePaise = product.pricePaise;
      let availableStock = 20;

      if (item.variantId) {
        const variant = product.variants.find((v) => v.id === item.variantId);
        if (!variant || !variant.isAvailable) {
          return NextResponse.json(
            { success: false, error: `Variant for '${product.title}' is unavailable.` },
            { status: 400 }
          );
        }
        availableStock = variant.stock;
      }

      if (item.quantity > availableStock) {
        return NextResponse.json(
          {
            success: false,
            error: `Only ${availableStock} units of '${product.title}' are currently in stock.`,
          },
          { status: 400 }
        );
      }

      const itemTotal = pricePaise * item.quantity;
      subtotalPaise += itemTotal;

      validatedItems.push({
        productId: product.id,
        variantId: item.variantId || null,
        title: product.title,
        pricePaise,
        quantity: item.quantity,
        totalPaise: itemTotal,
      });
    }

    // Coupon validation
    let discountPaise = 0;
    let freeShipping = false;
    let appliedCoupon = null;

    if (couponCode) {
      const coupon = await prisma.coupon.findUnique({
        where: { code: couponCode.trim().toUpperCase() },
      });

      if (coupon && coupon.isActive && coupon.usedCount < coupon.maxUses) {
        if (subtotalPaise >= coupon.minSpendPaise) {
          if (coupon.discountPercentage) {
            discountPaise = Math.round((subtotalPaise * coupon.discountPercentage) / 100);
          } else if (coupon.discountPaise) {
            discountPaise = Math.min(coupon.discountPaise, subtotalPaise);
          }
          if (coupon.freeShipping) {
            freeShipping = true;
          }
          appliedCoupon = {
            code: coupon.code,
            discountPaise,
            freeShipping,
          };
        }
      }
    }

    // Shipping calculation: Free > ₹999 or coupon free shipping, else ₹79
    const shippingFeePaise =
      subtotalPaise >= 99900 || freeShipping ? 0 : 7900;

    const totalPaise = Math.max(0, subtotalPaise - discountPaise + shippingFeePaise);

    return NextResponse.json({
      success: true,
      subtotalPaise,
      discountPaise,
      shippingFeePaise,
      totalPaise,
      appliedCoupon,
      validatedItems,
    });
  } catch (err: any) {
    console.error("Cart validation error:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

