import crypto from "crypto";
import type {
  CreateGatewayOrderInput,
  GatewayOrderResult,
  RazorpayPaymentEntity,
  RazorpayPublicConfig,
  RazorpayRefundEntity,
} from "./types";

export class PaymentNotConfiguredError extends Error {
  constructor(message = "Razorpay payment credentials are not configured.") {
    super(message);
    this.name = "PaymentNotConfiguredError";
  }
}

export class PaymentProviderError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 502) {
    super(message);
    this.name = "PaymentProviderError";
    this.statusCode = statusCode;
  }
}

const RAZORPAY_API_BASE = "https://api.razorpay.com/v1";

function getCredentials() {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim() || "";
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || "";
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim() || "";
  return { keyId, keySecret, webhookSecret };
}

export function getRazorpayPublicConfig(): RazorpayPublicConfig {
  const { keyId, keySecret } = getCredentials();
  if (!keyId || !keySecret) {
    return {
      enabled: false,
      keyId: null,
      mode: "DISABLED",
      reason: "Razorpay API credentials (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET) are not configured.",
    };
  }
  const mode = keyId.startsWith("rzp_live_") ? "LIVE" : "TEST";
  return {
    enabled: true,
    keyId,
    mode,
  };
}

export function isRazorpayConfigured(): boolean {
  const { keyId, keySecret } = getCredentials();
  return Boolean(keyId && keySecret);
}

function getBasicAuthHeader(keyId: string, keySecret: string): string {
  return `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`;
}

async function razorpayRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const { keyId, keySecret } = getCredentials();
  if (!keyId || !keySecret) {
    throw new PaymentNotConfiguredError();
  }

  const res = await fetch(`${RAZORPAY_API_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: getBasicAuthHeader(keyId, keySecret),
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
    cache: "no-store",
  });

  const text = await res.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }

  if (!res.ok) {
    const desc =
      json?.error?.description ||
      json?.error?.reason ||
      `Razorpay API error (${res.status})`;
    throw new PaymentProviderError(desc, res.status);
  }

  return json as T;
}

export async function createRazorpayOrder(
  input: CreateGatewayOrderInput
): Promise<GatewayOrderResult> {
  const config = getRazorpayPublicConfig();
  if (!config.enabled || config.mode === "DISABLED") {
    throw new PaymentNotConfiguredError(config.reason);
  }

  if (!Number.isInteger(input.amountPaise) || input.amountPaise < 100) {
    throw new PaymentProviderError("Order amount must be at least 100 paise (₹1).", 400);
  }

  const payload = {
    amount: input.amountPaise,
    currency: input.currency || "INR",
    receipt: input.orderNumber.slice(0, 40),
    payment_capture: 1,
    notes: {
      orderId: input.orderId,
      orderNumber: input.orderNumber,
      ...(input.notes || {}),
    },
  };

  const data = await razorpayRequest<{
    id: string;
    amount: number;
    currency: string;
    status: string;
  }>("/orders", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  return {
    providerOrderId: data.id,
    amountPaise: data.amount,
    currency: data.currency,
    status: data.status,
    mode: config.mode,
  };
}

export function verifyRazorpayCheckoutSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): boolean {
  const { keySecret } = getCredentials();
  if (!keySecret) return false;
  if (!params.razorpayOrderId || !params.razorpayPaymentId || !params.razorpaySignature) {
    return false;
  }

  const expected = crypto
    .createHmac("sha256", keySecret)
    .update(`${params.razorpayOrderId}|${params.razorpayPaymentId}`)
    .digest("hex");

  const expectedBuf = Buffer.from(expected, "hex");
  const actualHex = params.razorpaySignature.trim().toLowerCase();
  if (!/^[0-9a-f]+$/.test(actualHex) || actualHex.length !== expected.length) {
    return false;
  }
  const actualBuf = Buffer.from(actualHex, "hex");
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signatureHeader: string | null | undefined
): boolean {
  const { webhookSecret } = getCredentials();
  if (!webhookSecret || !rawBody || !signatureHeader) {
    return false;
  }

  const expected = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody, "utf8")
    .digest("hex");

  const expectedBuf = Buffer.from(expected, "hex");
  const actualHex = signatureHeader.trim().toLowerCase();
  if (!/^[0-9a-f]+$/.test(actualHex) || actualHex.length !== expected.length) {
    return false;
  }
  const actualBuf = Buffer.from(actualHex, "hex");
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export async function fetchRazorpayPayment(
  paymentId: string
): Promise<RazorpayPaymentEntity> {
  return razorpayRequest<RazorpayPaymentEntity>(`/payments/${encodeURIComponent(paymentId)}`);
}

export async function fetchRazorpayOrderPayments(
  razorpayOrderId: string
): Promise<{ items: RazorpayPaymentEntity[] }> {
  return razorpayRequest<{ items: RazorpayPaymentEntity[] }>(
    `/orders/${encodeURIComponent(razorpayOrderId)}/payments`
  );
}

export async function createRazorpayRefund(params: {
  providerPaymentId: string;
  amountPaise: number;
  reason: string;
  orderNumber: string;
}): Promise<RazorpayRefundEntity> {
  return razorpayRequest<RazorpayRefundEntity>(
    `/payments/${encodeURIComponent(params.providerPaymentId)}/refund`,
    {
      method: "POST",
      body: JSON.stringify({
        amount: params.amountPaise,
        speed: "normal",
        notes: {
          orderNumber: params.orderNumber,
          reason: params.reason.slice(0, 200),
        },
      }),
    }
  );
}

export async function fetchRazorpayRefund(
  refundId: string
): Promise<RazorpayRefundEntity> {
  return razorpayRequest<RazorpayRefundEntity>(`/refunds/${encodeURIComponent(refundId)}`);
}
