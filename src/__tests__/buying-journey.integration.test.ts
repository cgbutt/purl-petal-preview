import crypto from "crypto";
import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "../lib/prisma";
import { signAdminSessionToken, ADMIN_COOKIE_NAME } from "../lib/session-token";
import { POST as createOrderPost } from "../app/api/checkout/create-order/route";
import { POST as validateCartPost } from "../app/api/checkout/validate/route";
import { POST as verifyPaymentPost } from "../app/api/payment/verify/route";
import { POST as webhookPost } from "../app/api/payment/webhook/route";
import { POST as abandonPaymentPost } from "../app/api/payment/abandon/route";
import { GET as trackingGet } from "../app/api/tracking/route";
import { POST as adminLoginPost } from "../app/api/admin/auth/login/route";
import { GET as adminOrdersGet } from "../app/api/admin/orders/route";
import { POST as adminShipPost } from "../app/api/admin/orders/[id]/ship/route";
import { POST as adminRefundPost } from "../app/api/admin/orders/[id]/refund/route";
import { GET as adminCsvGet } from "../app/api/admin/orders/export-csv/route";
import { POST as adminResendEmailPost } from "../app/api/admin/emails/resend/route";

const TEST_KEY_ID = "rzp_test_unit_mock_key";
const TEST_KEY_SECRET = "unit_test_secret_9876543210";
const TEST_WEBHOOK_SECRET = "unit_webhook_secret_abcdef";
const TEST_ADMIN_PASS = "unit_admin_strong_pass_99";
const TEST_SESSION_SECRET = "unit_admin_session_secret_0123456789abcdef";

function makeReq(url: string, options: { method?: string; body?: any; headers?: Record<string, string>; cookie?: string } = {}) {
  const headers = new Headers(options.headers || {});
  if (options.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (options.cookie) {
    headers.set("Cookie", options.cookie);
  }
  return new NextRequest(new URL(url, "http://localhost:3000"), {
    method: options.method || "GET",
    headers,
    body: typeof options.body === "string" ? options.body : options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
}

describe("End-to-End Buying Journey, Razorpay & Security Integration", () => {
  const createdOrderIds: string[] = [];
  let testProduct: any;
  let readyVariant: any;
  let mtoProduct: any;
  let mtoVariant: any;
  let adminCookie = "";
  let rzpOrderSeq = 1;
  const rzpOrderAmounts = new Map<string, number>();
  const rzpPaymentsByOrder = new Map<string, any[]>();
  let emailShouldFail = false;

  const originalFetch = globalThis.fetch;

  beforeAll(async () => {
    process.env.RAZORPAY_KEY_ID = TEST_KEY_ID;
    process.env.RAZORPAY_KEY_SECRET = TEST_KEY_SECRET;
    process.env.RAZORPAY_WEBHOOK_SECRET = TEST_WEBHOOK_SECRET;
    process.env.ADMIN_PASSWORD = TEST_ADMIN_PASS;
    process.env.ADMIN_SESSION_SECRET = TEST_SESSION_SECRET;
    process.env.RESEND_API_KEY = "re_test_ephemeral_mock";
    process.env.SELLER_NOTIFICATION_EMAIL = "seller-test@example.com";
    process.env.NEXT_PUBLIC_APP_URL = "https://staging.purlandpetal.test";

    const adminToken = await signAdminSessionToken(3600);
    adminCookie = `${ADMIN_COOKIE_NAME}=${adminToken}`;

    const cat = await prisma.category.findFirstOrThrow();
    testProduct = await prisma.product.create({
      data: {
        title: "Test Ready Daisy Bouquet",
        slug: `test-ready-daisy-${Date.now()}`,
        description: "Test ready item",
        pricePaise: 50000, // ₹500
        categoryId: cat.id,
        isMadeToOrder: false,
        productionDays: 1,
        images: { create: [{ url: "/products/forever-rose-bouquet.svg", altText: "Test", isPrimary: true }] },
        variants: {
          create: [
            {
              name: "Test Ivory",
              type: "Colour",
              value: "#F5EFE6",
              sku: `TST-RDY-${Date.now()}`,
              stock: 3,
              reservedStock: 0,
              isAvailable: true,
            },
          ],
        },
        inventory: { create: { stockQuantity: 3, reservedQuantity: 0 } },
      },
      include: { variants: true },
    });
    readyVariant = testProduct.variants[0];

    mtoProduct = await prisma.product.create({
      data: {
        title: "Test Custom Heirloom Bunny",
        slug: `test-mto-bunny-${Date.now()}`,
        description: "Test made-to-order item",
        pricePaise: 100000, // ₹1000 (triggers free shipping)
        categoryId: cat.id,
        isMadeToOrder: true,
        productionDays: 4,
        images: { create: [{ url: "/products/matching-couple-plushies.svg", altText: "MTO", isPrimary: true }] },
        variants: {
          create: [
            {
              name: "Cream Duo",
              type: "Bundle",
              value: "#C4A893",
              sku: `TST-MTO-${Date.now()}`,
              stock: 0,
              reservedStock: 0,
              isAvailable: true,
            },
          ],
        },
        inventory: { create: { stockQuantity: 0, reservedQuantity: 0 } },
      },
      include: { variants: true },
    });
    mtoVariant = mtoProduct.variants[0];

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input: any, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input.url;
      if (url.startsWith("https://api.razorpay.com/v1/orders/") && url.endsWith("/payments")) {
        const orderId = url.split("/orders/")[1].split("/payments")[0];
        return new Response(JSON.stringify({ items: rzpPaymentsByOrder.get(orderId) || [] }), { status: 200 });
      }
      if (url === "https://api.razorpay.com/v1/orders") {
        const body = JSON.parse(String(init?.body || "{}"));
        const id = `order_Mock_${Date.now()}_${rzpOrderSeq++}`;
        rzpOrderAmounts.set(id, body.amount);
        return new Response(
          JSON.stringify({ id, amount: body.amount, currency: body.currency || "INR", status: "created" }),
          { status: 200 }
        );
      }
      if (url.startsWith("https://api.razorpay.com/v1/payments/") && url.endsWith("/refund")) {
        const paymentId = url.split("/payments/")[1].split("/refund")[0];
        const body = JSON.parse(String(init?.body || "{}"));
        return new Response(
          JSON.stringify({
            id: `rfnd_Mock_${Date.now()}`,
            entity: "refund",
            amount: body.amount,
            currency: "INR",
            payment_id: paymentId,
            status: "pending",
            speed_processed: "normal",
          }),
          { status: 200 }
        );
      }
      if (url.startsWith("https://api.razorpay.com/v1/payments/")) {
        const paymentId = url.split("/payments/")[1];
        for (const items of rzpPaymentsByOrder.values()) {
          const found = items.find((p) => p.id === paymentId);
          if (found) return new Response(JSON.stringify(found), { status: 200 });
        }
        return new Response(JSON.stringify({ error: { description: "Payment not found" } }), { status: 404 });
      }
      if (url === "https://api.resend.com/emails") {
        if (emailShouldFail) {
          return new Response(JSON.stringify({ message: "Simulated Resend 503 outage" }), { status: 503 });
        }
        return new Response(JSON.stringify({ id: `re_msg_${Date.now()}` }), { status: 200 });
      }
      return originalFetch(input, init);
    });
  });

  afterAll(async () => {
    vi.restoreAllMocks();
    if (createdOrderIds.length > 0) {
      await prisma.localEmail.deleteMany({ where: { orderId: { in: createdOrderIds } } });
      await prisma.auditLog.deleteMany({ where: { entityId: { in: createdOrderIds } } });
      await prisma.refund.deleteMany({ where: { orderId: { in: createdOrderIds } } });
      await prisma.inventoryMovement.deleteMany({ where: { referenceId: { in: createdOrderIds } } });
      await prisma.order.deleteMany({ where: { id: { in: createdOrderIds } } });
    }
    const testProdIds = [testProduct?.id, mtoProduct?.id].filter(Boolean);
    if (testProdIds.length > 0) {
      await prisma.inventoryMovement.deleteMany({ where: { productId: { in: testProdIds } } });
      await prisma.orderItem.deleteMany({ where: { productId: { in: testProdIds } } });
      await prisma.product.deleteMany({ where: { id: { in: testProdIds } } });
    }
    await prisma.webhookEvent.deleteMany({ where: { eventId: { startsWith: "evt_" } } });
    await prisma.loginRateLimit.deleteMany({ where: { key: { contains: "198.51.100" } } });
    await prisma.$disconnect();
  });

  beforeEach(() => {
    emailShouldFail = false;
  });

  it("1. Disables checkout cleanly with 503 when Razorpay credentials are missing", async () => {
    const saved = process.env.RAZORPAY_KEY_SECRET;
    process.env.RAZORPAY_KEY_SECRET = "";
    const res = await createOrderPost(
      makeReq("http://localhost:3000/api/checkout/create-order", {
        method: "POST",
        body: {
          fullName: "Test Buyer",
          email: "buyer@example.com",
          phone: "9876543210",
          streetAddress: "12 Rose Lane",
          city: "Bengaluru",
          state: "Karnataka",
          postalCode: "560038",
          items: [{ productId: testProduct.id, variantId: readyVariant.id, quantity: 1 }],
        },
      })
    );
    process.env.RAZORPAY_KEY_SECRET = saved;
    expect(res.status).toBe(503);
  });

  it("2. Rejects unauthenticated Admin API access & enforces login rate limits", async () => {
    const unauthOrders = await adminOrdersGet(makeReq("http://localhost:3000/api/admin/orders"));
    expect(unauthOrders.status).toBe(401);

    const unauthCsv = await adminCsvGet(makeReq("http://localhost:3000/api/admin/orders/export-csv"));
    expect(unauthCsv.status).toBe(401);

    // Trigger 5 failed attempts from test IP -> 6th returns 429
    const ip = "198.51.100.77";
    await prisma.loginRateLimit.deleteMany({ where: { key: `admin_login:${ip}` } });
    for (let i = 0; i < 5; i++) {
      const bad = await adminLoginPost(
        makeReq("http://localhost:3000/api/admin/auth/login", {
          method: "POST",
          headers: { "x-forwarded-for": ip },
          body: { password: "wrong_password" },
        })
      );
      expect(bad.status).toBe(401);
    }
    const locked = await adminLoginPost(
      makeReq("http://localhost:3000/api/admin/auth/login", {
        method: "POST",
        headers: { "x-forwarded-for": ip },
        body: { password: TEST_ADMIN_PASS },
      })
    );
    expect(locked.status).toBe(429);
  });

  it("3. Separates made-to-order lead time cleanly from ready-to-ship stock", async () => {
    const valRes = await validateCartPost(
      makeReq("http://localhost:3000/api/checkout/validate", {
        method: "POST",
        body: {
          items: [{ productId: mtoProduct.id, variantId: mtoVariant.id, quantity: 1 }],
        },
      })
    );
    const valJson = await valRes.json();
    expect(valRes.status).toBe(200);
    expect(valJson.hasMadeToOrder).toBe(true);
    expect(valJson.estimatedProductionDays).toBe(4);
    expect(valJson.shippingFeePaise).toBe(0); // ₹1000 >= ₹999
    expect(valJson.totalPaise).toBe(100000);
  });

  it("4. Handles complete payment capture, duplicate webhook idempotency, tracking & email retry under outage", async () => {
    emailShouldFail = true; // Simulate email provider down during capture

    const createRes = await createOrderPost(
      makeReq("http://localhost:3000/api/checkout/create-order", {
        method: "POST",
        body: {
          fullName: "=CMD|malicious", // Also test CSV formula injection defense later
          email: "buyer-journey@example.com",
          phone: "9876543210",
          streetAddress: "402 Botanical Road",
          city: "Bengaluru",
          state: "Karnataka",
          postalCode: "560038",
          giftMessage: "Happy Anniversary!",
          items: [{ productId: testProduct.id, variantId: readyVariant.id, quantity: 1 }],
        },
      })
    );
    const created = await createRes.json();
    expect(createRes.status).toBe(200);
    expect(created.amountPaise).toBe(57900); // ₹500 + ₹79 shipping
    createdOrderIds.push(created.orderId);

    // Tracking before dispatch shows "Preparing your order" & no fake AWB, and rejects unverified order#
    const unverifiedTrack = await trackingGet(
      makeReq(`http://localhost:3000/api/tracking?order=${created.orderNumber}`)
    );
    expect(unverifiedTrack.status).toBe(400);

    // Register captured payment on mocked Razorpay
    const payId = `pay_Captured_${Date.now()}`;
    rzpPaymentsByOrder.set(created.razorpayOrderId, [
      {
        id: payId,
        entity: "payment",
        amount: 57900,
        currency: "INR",
        status: "captured",
        order_id: created.razorpayOrderId,
        method: "upi",
        captured: true,
      },
    ]);

    const sig = crypto
      .createHmac("sha256", TEST_KEY_SECRET)
      .update(`${created.razorpayOrderId}|${payId}`)
      .digest("hex");

    const verifyRes = await verifyPaymentPost(
      makeReq("http://localhost:3000/api/payment/verify", {
        method: "POST",
        body: {
          orderId: created.orderId,
          trackingToken: created.trackingToken,
          razorpay_order_id: created.razorpayOrderId,
          razorpay_payment_id: payId,
          razorpay_signature: sig,
        },
      })
    );
    const verifyJson = await verifyRes.json();
    expect(verifyRes.status).toBe(200);
    expect(verifyJson.success).toBe(true);

    // Paid order survived email outage! Check stock deducted cleanly (3 -> 2)
    const vAfterPay = await prisma.productVariant.findUniqueOrThrow({ where: { id: readyVariant.id } });
    expect(vAfterPay.stock).toBe(2);
    expect(vAfterPay.reservedStock).toBe(0);

    // Check failed buyer + seller emails were logged cleanly and retry works once transport recovers
    const failedEmails = await prisma.localEmail.findMany({ where: { orderId: created.orderId } });
    expect(failedEmails.length).toBe(2); // Buyer confirmation + Seller alert
    expect(failedEmails.every((e) => e.status === "FAILED")).toBe(true);

    emailShouldFail = false;
    const retryRes = await adminResendEmailPost(
      makeReq("http://localhost:3000/api/admin/emails/resend", {
        method: "POST",
        cookie: adminCookie,
        body: { emailId: failedEmails[0].id },
      })
    );
    const retryJson = await retryRes.json();
    expect(retryJson.success).toBe(true);
    expect(retryJson.result.status).toBe("SENT");

    // Duplicate webhook & invalid webhook signature check
    const whBody = JSON.stringify({
      event: "payment.captured",
      payload: {
        payment: {
          entity: {
            id: payId,
            order_id: created.razorpayOrderId,
            amount: 57900,
            currency: "INR",
            status: "captured",
            method: "upi",
          },
        },
      },
    });
    const whSig = crypto.createHmac("sha256", TEST_WEBHOOK_SECRET).update(whBody).digest("hex");

    const badWh = await webhookPost(
      makeReq("http://localhost:3000/api/payment/webhook", {
        method: "POST",
        headers: { "x-razorpay-signature": "bad_sig", "x-razorpay-event-id": "evt_1" },
        body: whBody,
      })
    );
    expect(badWh.status).toBe(401);

    const dupEventId = `evt_dup_${Date.now()}`;
    const dupWh1 = await webhookPost(
      makeReq("http://localhost:3000/api/payment/webhook", {
        method: "POST",
        headers: { "x-razorpay-signature": whSig, "x-razorpay-event-id": dupEventId },
        body: whBody,
      })
    );
    const dupWh2 = await webhookPost(
      makeReq("http://localhost:3000/api/payment/webhook", {
        method: "POST",
        headers: { "x-razorpay-signature": whSig, "x-razorpay-event-id": dupEventId },
        body: whBody,
      })
    );
    expect(dupWh1.status).toBe(200);
    expect((await dupWh2.json()).duplicate).toBe(true);

    // Stock remains 2 (no double deduction)
    const vAfterDup = await prisma.productVariant.findUniqueOrThrow({ where: { id: readyVariant.id } });
    expect(vAfterDup.stock).toBe(2);

    // Tracking before shipment: "Preparing your order", null AWB
    const preShipTrack = await (
      await trackingGet(makeReq(`http://localhost:3000/api/tracking?token=${created.trackingToken}`))
    ).json();
    expect(preShipTrack.statusHeadline).toBe("Preparing your order");
    expect(preShipTrack.hasShipment).toBe(false);
    expect(preShipTrack.trackingNumber).toBeNull();

    // CSV formula neutralization check
    const csvText = await (await adminCsvGet(makeReq("http://localhost:3000/api/admin/orders/export-csv", { cookie: adminCookie }))).text();
    expect(csvText).toContain(`"'=CMD|malicious"`);

    // Manual dispatch in Admin + tracking verification
    const shipRes = await adminShipPost(
      makeReq(`http://localhost:3000/api/admin/orders/${created.orderId}/ship`, {
        method: "POST",
        cookie: adminCookie,
        body: {
          mode: "manual",
          courierName: "Delhivery Surface",
          trackingNumber: "DLV123456789",
          trackingUrl: "https://www.delhivery.com/track/DLV123456789",
        },
      }),
      { params: Promise.resolve({ id: created.orderId }) }
    );
    expect(shipRes.status).toBe(200);

    const postShipTrack = await (
      await trackingGet(
        makeReq(
          `http://localhost:3000/api/tracking?order=${created.orderNumber}&verify=buyer-journey@example.com`
        )
      )
    ).json();
    expect(postShipTrack.hasShipment).toBe(true);
    expect(postShipTrack.courierName).toBe("Delhivery Surface");
    expect(postShipTrack.trackingNumber).toBe("DLV123456789");

    // Refund flow reflecting PENDING -> refund.processed webhook -> REFUNDED
    const refRes = await adminRefundPost(
      makeReq(`http://localhost:3000/api/admin/orders/${created.orderId}/refund`, {
        method: "POST",
        cookie: adminCookie,
        body: { reason: "Customer requested return" },
      }),
      { params: Promise.resolve({ id: created.orderId }) }
    );
    const refJson = await refRes.json();
    expect(refRes.status).toBe(200);
    expect(refJson.refund.status).toBe("PENDING");

    // Webhook updates refund to PROCESSED
    const refWhBody = JSON.stringify({
      event: "refund.processed",
      payload: {
        refund: {
          entity: {
            id: refJson.refund.providerRefundId,
            payment_id: payId,
            status: "processed",
            speed_processed: "normal",
          },
        },
      },
    });
    const refWhSig = crypto.createHmac("sha256", TEST_WEBHOOK_SECRET).update(refWhBody).digest("hex");
    await webhookPost(
      makeReq("http://localhost:3000/api/payment/webhook", {
        method: "POST",
        headers: { "x-razorpay-signature": refWhSig, "x-razorpay-event-id": `evt_ref_${Date.now()}` },
        body: refWhBody,
      })
    );
    const finalOrder = await prisma.order.findUniqueOrThrow({ where: { id: created.orderId } });
    expect(finalOrder.paymentStatus).toBe("REFUNDED");
  });

  it("5. Prevents overselling when two customers compete for last piece & releases/recovers on checkout close", async () => {
    // Remaining stock on readyVariant is 2 — set to 1
    await prisma.productVariant.update({ where: { id: readyVariant.id }, data: { stock: 1, reservedStock: 0 } });
    await prisma.inventory.update({ where: { productId: testProduct.id }, data: { stockQuantity: 1, reservedQuantity: 0 } });

    const payload = (email: string) => ({
      fullName: "Concurrent Buyer",
      email,
      phone: "9876543211",
      streetAddress: "14 Blossom Street",
      city: "Bengaluru",
      state: "Karnataka",
      postalCode: "560038",
      items: [{ productId: testProduct.id, variantId: readyVariant.id, quantity: 1 }],
    });

    const [r1, r2] = await Promise.all([
      createOrderPost(makeReq("http://localhost:3000/api/checkout/create-order", { method: "POST", body: payload("c1@example.com") })),
      createOrderPost(makeReq("http://localhost:3000/api/checkout/create-order", { method: "POST", body: payload("c2@example.com") })),
    ]);

    const j1 = await r1.json();
    const j2 = await r2.json();
    const winner = r1.status === 200 ? j1 : j2;
    const loser = r1.status === 200 ? { status: r2.status, body: j2 } : { status: r1.status, body: j1 };

    expect([r1.status, r2.status].sort()).toEqual([200, 409]);
    createdOrderIds.push(winner.orderId);
    expect(loser.status).toBe(409);

    // Winner closes browser without paying -> abandon releases stock back to available = 1
    const abandonRes = await abandonPaymentPost(
      makeReq("http://localhost:3000/api/payment/abandon", {
        method: "POST",
        body: { orderId: winner.orderId, trackingToken: winner.trackingToken, outcome: "CANCELLED" },
      })
    );
    const abandonJson = await abandonRes.json();
    expect(abandonJson.releasedReservation).toBe(true);

    // Now Buyer C buys that last piece, closes browser right as UPI succeeds -> order recovered!
    const retryBuy = await createOrderPost(
      makeReq("http://localhost:3000/api/checkout/create-order", { method: "POST", body: payload("c3@example.com") })
    );
    const c3 = await retryBuy.json();
    expect(retryBuy.status).toBe(200);
    createdOrderIds.push(c3.orderId);

    rzpPaymentsByOrder.set(c3.razorpayOrderId, [
      {
        id: `pay_Recovered_${Date.now()}`,
        entity: "payment",
        amount: c3.amountPaise,
        currency: "INR",
        status: "captured",
        order_id: c3.razorpayOrderId,
        method: "upi",
        captured: true,
      },
    ]);

    const recoverExit = await abandonPaymentPost(
      makeReq("http://localhost:3000/api/payment/abandon", {
        method: "POST",
        body: { orderId: c3.orderId, trackingToken: c3.trackingToken, outcome: "CANCELLED" },
      })
    );
    const recJson = await recoverExit.json();
    expect(recJson.recovered).toBe(true);
    expect(recJson.paymentStatus).toBe("PAID");
  });
});
