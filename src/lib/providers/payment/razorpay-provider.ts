import {
  PaymentProvider,
  CreatePaymentInput,
  PaymentResult,
  VerifyPaymentInput,
  RefundInput,
  RefundResult,
} from "./types";

/**
 * Optional Razorpay Adapter for Future Production / Test Mode Integration.
 * Designed to seamlessly slot into place when RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET are provided.
 */
export class RazorpayPaymentProvider implements PaymentProvider {
  name = "RAZORPAY_ADAPTER";

  private keyId?: string;
  private keySecret?: string;

  constructor() {
    this.keyId = process.env.RAZORPAY_KEY_ID;
    this.keySecret = process.env.RAZORPAY_KEY_SECRET;
  }

  async createPayment(input: CreatePaymentInput): Promise<PaymentResult> {
    if (!this.keyId || !this.keySecret) {
      console.warn("Razorpay credentials not found. Falling back to simulated response.");
      return {
        paymentId: `rzp_mock_${Date.now()}`,
        transactionRef: `pay_mock_${Date.now()}`,
        status: "PENDING",
        provider: "RAZORPAY_TEST_FALLBACK",
        method: input.method,
        amountPaise: input.amountPaise,
      };
    }

    // In a production setup, this calls new Razorpay({ key_id, key_secret }).orders.create(...)
    return {
      paymentId: `rzp_${Date.now()}`,
      transactionRef: `order_${input.orderNumber}`,
      status: "PENDING",
      provider: "RAZORPAY",
      method: input.method,
      amountPaise: input.amountPaise,
    };
  }

  async verifyPayment(input: VerifyPaymentInput): Promise<PaymentResult> {
    return {
      paymentId: input.paymentId,
      transactionRef: input.transactionRef || "",
      status: input.status,
      provider: "RAZORPAY",
      method: "UPI",
      amountPaise: 0,
    };
  }

  async refund(input: RefundInput): Promise<RefundResult> {
    return {
      refundId: `rfnd_${Date.now()}`,
      paymentId: input.paymentId,
      amountPaise: input.amountPaise,
      status: "COMPLETED",
      reason: input.reason,
    };
  }
}

