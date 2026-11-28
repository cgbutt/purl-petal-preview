export type PaymentMethod = "UPI" | "CARD" | "NETBANKING" | "WALLET" | "RAZORPAY_CHECKOUT";

export type PaymentStatus =
  | "PENDING"
  | "AUTHORIZED"
  | "CAPTURED"
  | "SUCCESS"
  | "FAILED"
  | "CANCELLED"
  | "REFUND_PENDING"
  | "REFUNDED";

export interface RazorpayPublicConfig {
  enabled: boolean;
  keyId: string | null;
  mode: "TEST" | "LIVE" | "DISABLED";
  reason?: string;
}

export interface CreateGatewayOrderInput {
  orderId: string;
  orderNumber: string;
  amountPaise: number;
  currency?: "INR";
  notes?: Record<string, string>;
}

export interface GatewayOrderResult {
  providerOrderId: string;
  amountPaise: number;
  currency: string;
  status: string;
  mode: "TEST" | "LIVE";
}

export interface RazorpayPaymentEntity {
  id: string;
  entity: "payment";
  amount: number;
  currency: string;
  status: "created" | "authorized" | "captured" | "refunded" | "failed";
  order_id: string | null;
  method: string;
  captured: boolean;
  email?: string;
  contact?: string;
  error_code?: string | null;
  error_description?: string | null;
  error_reason?: string | null;
}

export interface RazorpayRefundEntity {
  id: string;
  entity: "refund";
  amount: number;
  currency: string;
  payment_id: string;
  status: "pending" | "processed" | "failed";
  speed_requested?: string;
  speed_processed?: string;
  notes?: Record<string, string>;
}
