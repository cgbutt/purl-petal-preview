import { PaymentProvider } from "./types";
import { MockPaymentProvider } from "./mock-payment-provider";
import { RazorpayPaymentProvider } from "./razorpay-provider";

export function getPaymentProvider(): PaymentProvider {
  const providerType = process.env.PAYMENT_PROVIDER || "mock";

  if (providerType.toLowerCase() === "razorpay" && process.env.RAZORPAY_KEY_ID) {
    return new RazorpayPaymentProvider();
  }

  return new MockPaymentProvider();
}

export * from "./types";

