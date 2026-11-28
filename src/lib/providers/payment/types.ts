export type PaymentMethod = "UPI" | "CREDIT_CARD" | "DEBIT_CARD" | "COD";

export type PaymentStatus = "PENDING" | "SUCCESS" | "FAILED" | "CANCELLED" | "REFUNDED";

export interface CreatePaymentInput {
  orderId: string;
  orderNumber: string;
  amountPaise: number;
  method: PaymentMethod;
  customer: {
    fullName: string;
    email: string;
    phone: string;
  };
  metadata?: Record<string, any>;
  testOutcome?: "SUCCESS" | "FAILED" | "CANCELLED" | "PENDING";
}

export interface PaymentResult {
  paymentId: string;
  transactionRef: string;
  status: PaymentStatus;
  provider: string;
  method: PaymentMethod;
  amountPaise: number;
  gatewayResponse?: any;
  errorMessage?: string;
}

export interface VerifyPaymentInput {
  paymentId: string;
  orderId: string;
  status: "SUCCESS" | "FAILED" | "CANCELLED" | "PENDING";
  transactionRef?: string;
}

export interface RefundInput {
  paymentId: string;
  orderId: string;
  amountPaise: number;
  reason: string;
}

export interface RefundResult {
  refundId: string;
  paymentId: string;
  amountPaise: number;
  status: "COMPLETED" | "PENDING" | "FAILED";
  reason: string;
}

export interface PaymentProvider {
  name: string;
  createPayment(input: CreatePaymentInput): Promise<PaymentResult>;
  verifyPayment(input: VerifyPaymentInput): Promise<PaymentResult>;
  refund(input: RefundInput): Promise<RefundResult>;
}

