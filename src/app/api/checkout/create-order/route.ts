import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { validatePincode } from "@/lib/providers/shipping";
import {
  createRazorpayOrder,
  getRazorpayPublicConfig,
  PaymentNotConfiguredError,
} from "@/lib/providers/payment";
import { calculateCheckoutQuote, QuoteValidationError } from "@/lib/checkout-pricing";
import {
  OutOfStockError,
  releaseExpiredReservations,
  releaseReservationsForOrder,
  reserveStockForOrder,
} from "@/lib/inventory";
import { generateOrderNumber, generateTrackingToken } from "@/lib/order-fulfillment";

const checkoutSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(120),
  email: z.string().trim().email("Valid email required for order confirmation").max(160),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, "Please enter a valid 10-digit Indian phone number"),
  streetAddress: z.string().trim().min(5, "Street address must be at least 5 characters").max(250),
  landmark: z.string().trim().max(160).optional(),
  city: z.string().trim().min(2, "City name is required").max(80),
  state: z.string().trim().min(2, "State name is required").max(80),
  postalCode: z.string().trim().regex(/^[1-9]\d{5}$/, "PIN code must be 6 digits"),
  giftMessage: z.string().trim().max(200).optional(),
  couponCode: z.string().trim().max(40).optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        variantId: z.string().nullable().optional(),
        title: z.string().optional(),
        quantity: z.number().int().positive().max(50),
        giftMessage: z.string().max(200).nullable().optional(),
      })
    )
    .min(1, "At least one item required"),
});

export async function POST(req: NextRequest) {
  try {
    const gatewayConfig = getRazorpayPublicConfig();
    if (!gatewayConfig.enabled) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Online payments are disabled because Razorpay credentials are not configured.",
        },
        { status: 503 }
      );
    }

    const rawBody = await req.json();
    const parsed = checkoutSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, errors: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // 1. Validate PIN code / estimate courier transit time
    const pinCheck = await validatePincode(data.postalCode);
    if (!pinCheck.valid) {
      return NextResponse.json(
        { success: false, errors: { postalCode: [pinCheck.message || "Invalid PIN code"] } },
        { status: 400 }
      );
    }

    // 2. Release expired reservations & reserve stock + create pending order atomically
    let createdOrderId = "";
    let createdOrderNumber = "";
    let createdTrackingToken = "";
    let createdTotalPaise = 0;
    let quoteSummary: Awaited<ReturnType<typeof calculateCheckoutQuote>> | null = null;

    await prisma.$transaction(async (tx) => {
      await releaseExpiredReservations(tx);

      // Recompute authoritative totals from DB prices & validated coupon inside tx flow
      const quote = await calculateCheckoutQuote({
        items: data.items,
        couponCode: data.couponCode,
      });
      quoteSummary = quote;

      if (data.couponCode && quote.couponError) {
        throw new QuoteValidationError(quote.couponError, 400);
      }

      if (quote.totalPaise < 100) {
        throw new QuoteValidationError("Minimum payable order amount is ₹1.", 400);
      }

      const emailLower = data.email.toLowerCase();
      const customer = await tx.customer.upsert({
        where: { email: emailLower },
        update: {
          fullName: data.fullName,
          phone: data.phone,
        },
        create: {
          email: emailLower,
          fullName: data.fullName,
          phone: data.phone,
        },
      });

      const address = await tx.address.create({
        data: {
          customerId: customer.id,
          fullName: data.fullName,
          phone: data.phone,
          streetAddress: data.streetAddress,
          landmark: data.landmark || null,
          city: data.city,
          state: data.state,
          postalCode: data.postalCode,
          country: "India",
        },
      });

      const orderNumber = generateOrderNumber();
      const trackingToken = generateTrackingToken();

      const order = await tx.order.create({
        data: {
          orderNumber,
          customerId: customer.id,
          customerEmail: emailLower,
          customerName: data.fullName,
          customerPhone: data.phone,
          addressId: address.id,
          currency: "INR",
          subtotalPaise: quote.subtotalPaise,
          discountPaise: quote.discountPaise,
          shippingFeePaise: quote.shippingFeePaise,
          totalPaise: quote.totalPaise,
          estimatedProductionDays: quote.estimatedProductionDays,
          estimatedTransitDays: pinCheck.estimatedTransitDays,
          couponCode: quote.appliedCoupon?.code || null,
          giftMessage: data.giftMessage || null,
          trackingToken,
          status: "PENDING_PAYMENT",
          paymentStatus: "PENDING",
          shippingStatus: "AWAITING_PAYMENT",
          items: {
            create: quote.items.map((item) => ({
              productId: item.productId,
              variantId: item.variantId,
              title: item.title,
              variantName: item.variantName,
              isMadeToOrder: item.isMadeToOrder,
              productionDays: item.productionDays,
              pricePaise: item.pricePaise,
              quantity: item.quantity,
              totalPaise: item.totalPaise,
              image: item.image,
            })),
          },
        },
      });

      // Atomic stock reservation for ready-to-ship items (30-min hold)
      await reserveStockForOrder(
        tx,
        order.id,
        quote.items.map((item) => ({
          productId: item.productId,
          variantId: item.variantId,
          title: item.title,
          quantity: item.quantity,
          isMadeToOrder: item.isMadeToOrder,
        }))
      );

      await tx.auditLog.create({
        data: {
          action: "CHECKOUT_ORDER_RESERVED",
          entityType: "ORDER",
          entityId: order.id,
          details: `Order #${order.orderNumber} reserved for ${quote.totalPaise} INR paise awaiting Razorpay capture.`,
        },
      });

      createdOrderId = order.id;
      createdOrderNumber = order.orderNumber;
      createdTrackingToken = order.trackingToken;
      createdTotalPaise = order.totalPaise;
    });

    // 3. Create Razorpay Order on the server; if Razorpay fails, immediately release reservation!
    try {
      const rzpOrder = await createRazorpayOrder({
        orderId: createdOrderId,
        orderNumber: createdOrderNumber,
        amountPaise: createdTotalPaise,
        currency: "INR",
      });

      await prisma.$transaction(async (tx) => {
        await tx.order.update({
          where: { id: createdOrderId },
          data: { razorpayOrderId: rzpOrder.providerOrderId },
        });
        await tx.payment.create({
          data: {
            orderId: createdOrderId,
            amountPaise: createdTotalPaise,
            currency: "INR",
            provider: "RAZORPAY",
            method: "RAZORPAY_CHECKOUT",
            status: "PENDING",
            providerOrderId: rzpOrder.providerOrderId,
            transactionRef: rzpOrder.providerOrderId,
          },
        });
      });

      return NextResponse.json({
        success: true,
        orderId: createdOrderId,
        orderNumber: createdOrderNumber,
        trackingToken: createdTrackingToken,
        amountPaise: createdTotalPaise,
        currency: "INR",
        razorpayOrderId: rzpOrder.providerOrderId,
        razorpayKeyId: gatewayConfig.keyId,
        mode: gatewayConfig.mode,
        estimatedProductionDays: quoteSummary!.estimatedProductionDays,
        estimatedTransitDays: pinCheck.estimatedTransitDays,
      });
    } catch (gatewayErr: any) {
      // Gateway failure: immediately release held stock & fail order cleanly
      await prisma.$transaction(async (tx) => {
        await releaseReservationsForOrder(tx, createdOrderId);
        await tx.order.update({
          where: { id: createdOrderId },
          data: {
            status: "CANCELLED",
            paymentStatus: "FAILED",
            shippingStatus: "CANCELLED",
            cancellationReason: gatewayErr?.message || "Razorpay order creation failed",
          },
        });
      });

      return NextResponse.json(
        {
          success: false,
          error:
            gatewayErr instanceof PaymentNotConfiguredError
              ? gatewayErr.message
              : `Payment gateway error: ${gatewayErr?.message || "Unable to initiate payment"}`,
        },
        { status: gatewayErr instanceof PaymentNotConfiguredError ? 503 : 502 }
      );
    }
  } catch (err: any) {
    if (err instanceof OutOfStockError) {
      return NextResponse.json({ success: false, error: err.message }, { status: 409 });
    }
    if (err instanceof QuoteValidationError) {
      return NextResponse.json({ success: false, error: err.message }, { status: err.statusCode });
    }
    console.error("Create checkout order error:", err);
    return NextResponse.json(
      { success: false, error: "Could not create checkout order. Please try again." },
      { status: 500 }
    );
  }
}
