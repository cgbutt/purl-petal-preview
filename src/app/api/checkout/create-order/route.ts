import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getShippingProvider } from "@/lib/providers/shipping";
import { sendLocalEmail } from "@/lib/providers/email/email-service";

const checkoutSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters"),
  email: z.string().email("Valid email required for order confirmation"),
  phone: z.string().regex(/^[6-9]\d{9}$/, "Please enter a valid 10-digit Indian phone number"),
  streetAddress: z.string().min(5, "Street address must be at least 5 characters"),
  landmark: z.string().optional(),
  city: z.string().min(2, "City name is required"),
  state: z.string().min(2, "State name is required"),
  postalCode: z.string().regex(/^\d{6}$/, "PIN code must be exactly 6 digits"),
  giftMessage: z.string().max(200).optional(),
  couponCode: z.string().optional(),
  items: z.array(
    z.object({
      productId: z.string(),
      variantId: z.string().nullable().optional(),
      title: z.string(),
      variantName: z.string().nullable().optional(),
      price: z.number().positive(),
      image: z.string(),
      quantity: z.number().int().positive(),
      giftMessage: z.string().nullable().optional(),
    })
  ).min(1, "At least one item required"),
});

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.json();
    const parsed = checkoutSchema.safeParse(rawBody);

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, errors: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // Verify PIN code using shipping provider
    const shippingProvider = getShippingProvider();
    const pinCheck = await shippingProvider.validatePincode(data.postalCode);
    if (!pinCheck.valid) {
      return NextResponse.json(
        { success: false, errors: { postalCode: [pinCheck.message || "Invalid PIN code"] } },
        { status: 400 }
      );
    }

    // Server-side database verification of items & prices
    let subtotalPaise = 0;
    const orderItemsData = [];

    for (const item of data.items) {
      const dbProduct = await prisma.product.findUnique({
        where: { id: item.productId },
        include: { variants: true },
      });

      if (!dbProduct || dbProduct.isArchived) {
        return NextResponse.json(
          { success: false, error: `Product "${item.title}" is no longer available.` },
          { status: 400 }
        );
      }

      let availableStock = 20;
      if (item.variantId) {
        const variant = dbProduct.variants.find((v) => v.id === item.variantId);
        if (!variant || !variant.isAvailable) {
          return NextResponse.json(
            { success: false, error: `Variant for "${dbProduct.title}" is unavailable.` },
            { status: 400 }
          );
        }
        availableStock = variant.stock;
      }

      if (item.quantity > availableStock) {
        return NextResponse.json(
          {
            success: false,
            error: `Only ${availableStock} units of "${dbProduct.title}" are available in stock.`,
          },
          { status: 400 }
        );
      }

      const itemPrice = dbProduct.pricePaise;
      const totalItemPaise = itemPrice * item.quantity;
      subtotalPaise += totalItemPaise;

      orderItemsData.push({
        productId: dbProduct.id,
        variantId: item.variantId || null,
        title: dbProduct.title,
        variantName: item.variantName || null,
        pricePaise: itemPrice,
        quantity: item.quantity,
        totalPaise: totalItemPaise,
        image: item.image,
      });
    }

    // Coupon calculation
    let discountPaise = 0;
    let freeShipping = false;

    if (data.couponCode) {
      const coupon = await prisma.coupon.findUnique({
        where: { code: data.couponCode.trim().toUpperCase() },
      });

      if (coupon && coupon.isActive && coupon.usedCount < coupon.maxUses) {
        if (subtotalPaise >= coupon.minSpendPaise) {
          if (coupon.discountPercentage) {
            discountPaise = Math.round((subtotalPaise * coupon.discountPercentage) / 100);
          } else if (coupon.discountPaise) {
            discountPaise = Math.min(coupon.discountPaise, subtotalPaise);
          }
          if (coupon.freeShipping) freeShipping = true;

          // Increment coupon used count
          await prisma.coupon.update({
            where: { id: coupon.id },
            data: { usedCount: { increment: 1 } },
          });
        }
      }
    }

    const shippingFeePaise = subtotalPaise >= 99900 || freeShipping ? 0 : 7900;
    const finalTotalPaise = Math.max(0, subtotalPaise - discountPaise + shippingFeePaise);

    // Customer upsert
    let customer = await prisma.customer.findUnique({
      where: { email: data.email.toLowerCase().trim() },
    });

    if (!customer) {
      customer = await prisma.customer.create({
        data: {
          email: data.email.toLowerCase().trim(),
          fullName: data.fullName.trim(),
          phone: data.phone.trim(),
          totalOrders: 1,
          totalSpendPaise: finalTotalPaise,
        },
      });
    } else {
      customer = await prisma.customer.update({
        where: { id: customer.id },
        data: {
          fullName: data.fullName.trim(),
          phone: data.phone.trim(),
          totalOrders: { increment: 1 },
          totalSpendPaise: { increment: finalTotalPaise },
        },
      });
    }

    // Address creation
    const address = await prisma.address.create({
      data: {
        customerId: customer.id,
        fullName: data.fullName.trim(),
        phone: data.phone.trim(),
        streetAddress: data.streetAddress.trim(),
        landmark: data.landmark?.trim() || null,
        city: data.city.trim(),
        state: data.state.trim(),
        postalCode: data.postalCode.trim(),
        country: "India",
      },
    });

    // Generate unique order number (e.g. PNP-2026-1042)
    const count = await prisma.order.count();
    const orderNumber = `PNP-2026-${1000 + count + 1}`;

    // Create Order with OrderItems in transaction
    const order = await prisma.order.create({
      data: {
        orderNumber,
        customerId: customer.id,
        customerEmail: customer.email,
        customerName: customer.fullName,
        customerPhone: data.phone.trim(),
        addressId: address.id,
        subtotalPaise,
        discountPaise,
        shippingFeePaise,
        totalPaise: finalTotalPaise,
        couponCode: data.couponCode?.trim().toUpperCase() || null,
        giftMessage: data.giftMessage?.trim() || null,
        status: "PENDING",
        paymentStatus: "UNPAID",
        shippingStatus: "ORDER_RECEIVED",
        items: {
          create: orderItemsData,
        },
      },
      include: {
        items: true,
        shippingAddress: true,
      },
    });

    // Create initial shipment record with tracking
    await shippingProvider.createShipment({
      orderId: order.id,
      orderNumber: order.orderNumber,
      customerName: customer.fullName,
      phone: customer.phone || data.phone,
      address: {
        street: address.streetAddress,
        city: address.city,
        state: address.state,
        postalCode: address.postalCode,
      },
    });

    // Send local order confirmation email
    await sendLocalEmail("ORDER_CONFIRMATION", {
      recipient: customer.email,
      recipientName: customer.fullName,
      orderNumber: order.orderNumber,
      orderId: order.id,
      subtotalPaise: order.subtotalPaise,
      discountPaise: order.discountPaise,
      shippingFeePaise: order.shippingFeePaise,
      totalPaise: order.totalPaise,
      items: orderItemsData,
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        action: "ORDER_CREATED",
        entityType: "ORDER",
        entityId: order.id,
        details: `Order #${order.orderNumber} created for ${customer.fullName} with total ${finalTotalPaise} paise.`,
      },
    });

    return NextResponse.json({
      success: true,
      orderId: order.id,
      orderNumber: order.orderNumber,
      totalPaise: order.totalPaise,
      trackingToken: order.trackingToken,
    });
  } catch (err: any) {
    console.error("Order creation error:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

