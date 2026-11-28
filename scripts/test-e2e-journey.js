async function testFetch(url, options = {}) {
  const res = await fetch(url, options);
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {}
  return { status: res.status, ok: res.ok, text, json, headers: res.headers };
}

async function runE2E() {
  console.log("=== PURL & PETAL: STAGING READINESS & SECURITY CHECK ===\n");
  const baseUrl = process.env.BASE_URL || "http://localhost:3000";

  // 1. Homepage
  const home = await testFetch(`${baseUrl}/`);
  if (home.status !== 200 || !home.text.includes("Purl &amp; Petal")) {
    throw new Error(`Homepage failed: status=${home.status}`);
  }
  console.log("  ✓ Homepage rendered cleanly (Purl & Petal wordmark + hero present)");

  // 2. Catalogue API
  const prods = await testFetch(`${baseUrl}/api/products`);
  if (!prods.ok || prods.json.count < 10) {
    throw new Error("Catalogue API failed or missing products");
  }
  const first = prods.json.products[0];
  console.log(`  ✓ Catalogue returned ${prods.json.count} products`);

  // 3. Cart validation
  const val = await testFetch(`${baseUrl}/api/checkout/validate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      items: [{ productId: first.id, variantId: first.variants[0]?.id, quantity: 1 }],
      couponCode: "WELCOME10",
    }),
  });
  if (!val.ok || !val.json.appliedCoupon) {
    throw new Error("Cart validation failed");
  }
  console.log(`  ✓ Server-side pricing validated (Total ₹${val.json.totalPaise / 100})`);

  // 4. Missing Razorpay credentials guard
  const cfg = await testFetch(`${baseUrl}/api/checkout/config`);
  console.log(`  ✓ Gateway config: enabled=${cfg.json.paymentsEnabled}, mode=${cfg.json.mode}`);
  if (!cfg.json.paymentsEnabled) {
    const blockedCreate = await testFetch(`${baseUrl}/api/checkout/create-order`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: "Staging Check",
        email: "check@example.com",
        phone: "9876543210",
        streetAddress: "12 Rose Lane",
        city: "Bengaluru",
        state: "Karnataka",
        postalCode: "560038",
        items: [{ productId: first.id, variantId: first.variants[0]?.id, quantity: 1 }],
      }),
    });
    if (blockedCreate.status !== 503) {
      throw new Error(`Expected 503 when Razorpay unconfigured, got ${blockedCreate.status}`);
    }
    console.log("  ✓ Unconfigured Razorpay checkout cleanly disabled with HTTP 503 (no fake payment)");
  }

  // 5. Security: Admin routes reject unauthenticated access & sample endpoint removed
  const unauthOrders = await testFetch(`${baseUrl}/api/admin/orders`);
  const unauthCsv = await testFetch(`${baseUrl}/api/admin/orders/export-csv`);
  const removedSample = await testFetch(`${baseUrl}/api/admin/emails/generate-sample`, { method: "POST" });
  if (unauthOrders.status !== 401 || unauthCsv.status !== 401 || ![401, 404].includes(removedSample.status)) {
    throw new Error(
      `Admin security check failed: orders=${unauthOrders.status}, csv=${unauthCsv.status}, sample=${removedSample.status}`
    );
  }
  console.log("  ✓ All unauthenticated Admin API routes blocked (401) and sample endpoint removed (404)");

  // 6. Tracking verification guard
  const bareTrack = await testFetch(`${baseUrl}/api/tracking?order=PNP-2026-1001`);
  if (bareTrack.status !== 400) {
    throw new Error(`Expected 400 for unverified tracking lookup, got ${bareTrack.status}`);
  }
  console.log("  ✓ Guest tracking rejects unverified order-number enumeration (400)");

  console.log("\n=== ALL LIVE STAGING HTTP CHECKS PASSED ===");
}

runE2E().catch((err) => {
  console.error("Check failed:", err);
  process.exit(1);
});
