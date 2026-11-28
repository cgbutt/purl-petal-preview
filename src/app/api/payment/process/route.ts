import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getPaymentProvider } from "@/lib/providers/payment";
import { sendLocalEmail } from "@/lib/providers/email/email-service";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { orderId, method, testOutcome = "SUCCESS" } = body;

    if (!orderId || !method) {
      return NextResponse.json(
        { success: false, error: "orderId and payment method are required." },
        { status: 400 }
      );
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: true,
        payments: true,
      },
    });

    if (!order) {
      return NextResponse.json({ success: false, error: "Order not found." }, { status: 404 });
    }

    // Prevent duplicate payment processing & repeated deductions
    if (order.paymentStatus === "PAID") {
      return NextResponse.json({
        success: false,
        error: "This order has already been paid and processed.",
      }, { status: 400 });
    }

    const paymentProvider = getPaymentProvider();

    // Create payment through provider
    const paymentResult = await paymentProvider.createPayment({
      orderId: order.id,
      orderNumber: order.orderNumber,
      amountPaise: order.totalPaise,
      method,
      customer: {
        fullName: order.customerName,
        email: order.customerEmail,
        phone: order.customerPhone,
      },
      testOutcome,
    });

    if (testOutcome === "SUCCESS" || method === "COD") {
      // Safe transactional inventory deduction
      await prisma.$transaction(async (tx) => {
        for (const item of order.items) {
          if (item.variantId) {
            // Deduct variant stock
            const variant = await tx.productVariant.findUnique({
              where: { id: item.variantId },
            });
            if (variant) {
              const newStock = Math.max(0, variant.stock - item.quantity);
              await tx.productVariant.update({
                where: { id: item.variantId },
                data: { stock: newStock },
              });
            }
          }

          // Deduct product overall inventory
          const inv = await tx.inventory.findUnique({
            where: { productId: item.productId },
          });
          if (inv) {
            await tx.inventory.update({
              where: { productId: item.productId },
              data: {
                stockQuantity: Math.max(0, inv.stockQuantity - item.quantity),
              },
            });
          }

          // Record inventory movement
          await tx.inventoryMovement.create({
            data: {
              productId: item.productId,
              variantId: item.variantId,
              changeQuantity: -item.quantity,
              reason: "ORDER_PLACED",
              referenceId: order.id,
            },
          });
        }

        // Update Order status
        await tx.order.update({
          where: { id: order.id },
          data: {
            paymentStatus: method === "COD" ? "PENDING" : "PAID",
            status: "CONFIRMED",
            shippingStatus: "PROCESSING",
          },
        });

        // Audit log
        await tx.auditLog.create({
          data: {
            action: "PAYMENT_CONFIRMED",
            entityType: "ORDER",
            entityId: order.id,
            details: `Payment of ${order.totalPaise} paise confirmed via ${method} (${testOutcome})`,
          },
        });
      });

      // Send local payment confirmation email
      await sendLocalEmail("PAYMENT_CONFIRMATION", {
        recipient: order.customerEmail,
        recipientName: order.customerName,
        orderNumber: order.orderNumber,
        orderId: order.id,
        totalPaise: order.totalPaise,
      });

      return NextResponse.json({
        success: true,
        status: "SUCCESS",
        paymentId: paymentResult.paymentId,
        orderNumber: order.orderNumber,
        orderId: order.id,
      });
    } else {
      // Payment failed or cancelled
      await prisma.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: testOutcome === "CANCELLED" ? "CANCELLED" : "FAILED",
        },
      });

      await prisma.auditLog.create({
        data: {
          action: `PAYMENT_${testOutcome}`,
          entityType: "ORDER",
          entityId: order.id,
          details: `Simulated payment result: ${testOutcome} for order #${order.orderNumber}`,
        },
      });

      return NextResponse.json({
        success: false,
        status: testOutcome,
        paymentId: paymentResult.paymentId,
        error: `Simulated payment was marked as ${testOutcome}. No funds were deducted.`,
      });
    }
  } catch (err: any) {
    console.error("Payment processing error:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

