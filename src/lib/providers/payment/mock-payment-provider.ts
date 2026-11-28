import {
  PaymentProvider,
  CreatePaymentInput,
  PaymentResult,
  VerifyPaymentInput,
  RefundInput,
  RefundResult,
} from "./types";
import { prisma } from "@/lib/prisma";

export class MockPaymentProvider implements PaymentProvider {
  name = "MOCK_PAYMENT_GATEWAY";

  async createPayment(input: CreatePaymentInput): Promise<PaymentResult> {
    const transactionRef = `MOCK_TXN_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    const outcome = input.testOutcome || "SUCCESS";

    const payment = await prisma.payment.create({
      data: {
        orderId: input.orderId,
        amountPaise: input.amountPaise,
        provider: "MOCK",
        method: input.method,
        status: outcome,
        transactionRef,
        metadataJson: JSON.stringify({
          gateway: "Mock Indian Gateway Simulation",
          customerName: input.customer.fullName,
          testMode: true,
          requestedOutcome: outcome,
        }),
      },
    });

    return {
      paymentId: payment.id,
      transactionRef,
      status: outcome,
      provider: "MOCK",
      method: input.method,
      amountPaise: input.amountPaise,
      gatewayResponse: {
        simulated: true,
        message:
          outcome === "SUCCESS"
            ? "Payment simulated successfully in TEST MODE."
            : `Simulated ${outcome.toLowerCase()} payment.`,
      },
    };
  }

  async verifyPayment(input: VerifyPaymentInput): Promise<PaymentResult> {
    const payment = await prisma.payment.findUnique({
      where: { id: input.paymentId },
    });

    if (!payment) {
      throw new Error(`Payment record ${input.paymentId} not found.`);
    }

    const updated = await prisma.payment.update({
      where: { id: input.paymentId },
      data: {
        status: input.status,
      },
    });

    return {
      paymentId: updated.id,
      transactionRef: updated.transactionRef || "",
      status: updated.status as any,
      provider: "MOCK",
      method: updated.method as any,
      amountPaise: updated.amountPaise,
    };
  }

  async refund(input: RefundInput): Promise<RefundResult> {
    const payment = await prisma.payment.findUnique({
      where: { id: input.paymentId },
    });

    if (!payment) throw new Error("Payment record not found.");

    const refund = await prisma.refund.create({
      data: {
        paymentId: payment.id,
        orderId: input.orderId,
        amountPaise: input.amountPaise,
        reason: input.reason,
        status: "COMPLETED",
      },
    });

    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: "REFUNDED" },
    });

    await prisma.order.update({
      where: { id: input.orderId },
      data: {
        status: "REFUNDED",
        paymentStatus: "REFUNDED",
      },
    });

    return {
      refundId: refund.id,
      paymentId: payment.id,
      amountPaise: refund.amountPaise,
      status: "COMPLETED",
      reason: input.reason,
    };
  }
}

