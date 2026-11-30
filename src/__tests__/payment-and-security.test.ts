import crypto from "crypto";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  verifyRazorpayCheckoutSignature,
  verifyRazorpayWebhookSignature,
  getRazorpayPublicConfig,
} from "../lib/providers/payment/razorpay-provider";
import {
  signAdminSessionToken,
  verifyAdminSessionToken,
} from "../lib/session-token";
import { verifySameOriginMutation } from "../lib/admin-auth";
import { NextRequest } from "next/server";

describe("Razorpay Cryptographic Verification & Auth Tokens", () => {
  const prevEnv = { ...process.env };

  beforeEach(() => {
    process.env.RAZORPAY_KEY_ID = "rzp_test_ephemeral123";
    process.env.RAZORPAY_KEY_SECRET = "ephemeral_test_key_secret_abc123";
    process.env.RAZORPAY_WEBHOOK_SECRET = "ephemeral_webhook_secret_xyz789";
    process.env.ADMIN_SESSION_SECRET = "ephemeral_admin_session_secret_value_32chars";
  });

  afterEach(() => {
    process.env = { ...prevEnv };
  });

  it("disables payments cleanly when Razorpay credentials are missing", () => {
    delete process.env.RAZORPAY_KEY_ID;
    delete process.env.RAZORPAY_KEY_SECRET;
    const cfg = getRazorpayPublicConfig();
    expect(cfg.enabled).toBe(false);
    expect(cfg.mode).toBe("DISABLED");
    expect(cfg.keyId).toBeNull();
  });

  it("verifies valid Razorpay Checkout HMAC-SHA256 signatures and rejects tampering", () => {
    const orderId = "order_Test123456";
    const paymentId = "pay_Test987654";
    const validSig = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    expect(
      verifyRazorpayCheckoutSignature({
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId,
        razorpaySignature: validSig,
      })
    ).toBe(true);

    expect(
      verifyRazorpayCheckoutSignature({
        razorpayOrderId: orderId,
        razorpayPaymentId: "pay_Tampered",
        razorpaySignature: validSig,
      })
    ).toBe(false);
  });

  it("verifies Razorpay Webhook HMAC against exact raw body", () => {
    const rawBody = JSON.stringify({ event: "payment.captured", payload: { payment: { entity: { id: "pay_1", amount: 99900 } } } });
    const sig = crypto
      .createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET!)
      .update(rawBody, "utf8")
      .digest("hex");

    expect(verifyRazorpayWebhookSignature(rawBody, sig)).toBe(true);
    expect(verifyRazorpayWebhookSignature(rawBody + " ", sig)).toBe(false);
    expect(verifyRazorpayWebhookSignature(rawBody, "deadbeef")).toBe(false);
  });

  it("signs and verifies HMAC admin session tokens and rejects expired/forged tokens", async () => {
    const token = await signAdminSessionToken(3600);
    const verified = await verifyAdminSessionToken(token);
    expect(verified?.role).toBe("ADMIN");

    const expired = await signAdminSessionToken(-10);
    expect(await verifyAdminSessionToken(expired)).toBeNull();
    expect(await verifyAdminSessionToken(`${token}tamper`)).toBeNull();
  });

  it("blocks cross-site state-changing requests via CSRF Origin verification", () => {
    const sameOriginReq = new NextRequest("http://localhost:3000/api/admin/products", {
      method: "POST",
      headers: { host: "localhost:3000", origin: "http://localhost:3000" },
    });
    expect(verifySameOriginMutation(sameOriginReq)).toBe(true);

    const crossSiteReq = new NextRequest("http://localhost:3000/api/admin/products", {
      method: "POST",
      headers: { host: "localhost:3000", origin: "https://attacker.example" },
    });
    expect(verifySameOriginMutation(crossSiteReq)).toBe(false);
  });
});
