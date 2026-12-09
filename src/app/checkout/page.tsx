"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  CreditCard,
  Smartphone,
  Sparkles,
  AlertCircle,
  Lock,
  Clock,
  RefreshCw,
} from "lucide-react";
import { useCartStore } from "@/lib/cart-store";
import { formatINR } from "@/lib/utils";

declare global {
  interface Window {
    Razorpay?: any;
    __PURL_PREVIEW_MODE__?: boolean;
  }
}

const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa",
  "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala",
  "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland",
  "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
  "Uttar Pradesh", "Uttarakhand", "West Bengal", "Delhi (NCR)", "Chandigarh",
];

function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener("load", () => resolve(Boolean(window.Razorpay)));
      existing.addEventListener("error", () => resolve(false));
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CheckoutPage() {
  const router = useRouter();
  const { items, coupon, getSubtotal, getDiscount, getShippingFee, getTotal, clearCart } = useCartStore();
  const submitLockRef = useRef(false);

  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState("");
  const [infoBanner, setInfoBanner] = useState("");

  // Gateway & Quote State
  const [paymentsEnabled, setPaymentsEnabled] = useState<boolean>(false);
  const [gatewayMode, setGatewayMode] = useState<"TEST" | "LIVE" | "DISABLED">("DISABLED");
  const [gatewayReason, setGatewayReason] = useState<string>("");
  const [configLoaded, setConfigLoaded] = useState(false);

  const [quote, setQuote] = useState<{
    subtotalPaise: number;
    discountPaise: number;
    shippingFeePaise: number;
    totalPaise: number;
    estimatedProductionDays: number;
    hasMadeToOrder: boolean;
    hasReadyToShip: boolean;
  } | null>(null);

  const [pendingRecovery, setPendingRecovery] = useState<{
    orderId: string;
    orderNumber: string;
    trackingToken: string;
  } | null>(null);

  // Customer form inputs (clean empty state — no hardcoded PII)
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    streetAddress: "",
    landmark: "",
    city: "",
    state: "Karnataka",
    postalCode: "",
    giftMessage: "",
  });

  const [pincodeStatus, setPincodeStatus] = useState<string>("");
  const [transitDays, setTransitDays] = useState<number>(4);

  useEffect(() => {
    setMounted(true);

    if (typeof window !== "undefined" && window.__PURL_PREVIEW_MODE__) {
      setPaymentsEnabled(false);
      setGatewayMode("DISABLED");
      setGatewayReason("Checkout & payments are disabled on the public storefront preview.");
      setConfigLoaded(true);
      return;
    }

    // Check gateway configuration
    fetch("/api/checkout/config")
      .then((r) => r.json())
      .then((cfg) => {
        setPaymentsEnabled(Boolean(cfg.paymentsEnabled));
        setGatewayMode(cfg.mode || "DISABLED");
        setGatewayReason(cfg.reason || "");
      })
      .catch(() => {
        setPaymentsEnabled(false);
        setGatewayMode("DISABLED");
      })
      .finally(() => setConfigLoaded(true));

    // Recover any interrupted checkout session from sessionStorage
    try {
      const saved = sessionStorage.getItem("purl_pending_order");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.orderId && parsed?.trackingToken) {
          setPendingRecovery(parsed);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Re-validate authoritative prices & stock whenever items or coupon change
  useEffect(() => {
    if (!mounted || items.length === 0) return;
    if (typeof window !== "undefined" && window.__PURL_PREVIEW_MODE__) return;

    fetch("/api/checkout/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        couponCode: coupon?.code,
        items: items.map((i) => ({
          productId: i.productId,
          variantId: i.variantId || null,
          title: i.title,
          quantity: i.quantity,
        })),
      }),
    })
      .then((r) => r.json())
      .then((res) => {
        if (res.success) {
          setQuote({
            subtotalPaise: res.subtotalPaise,
            discountPaise: res.discountPaise,
            shippingFeePaise: res.shippingFeePaise,
            totalPaise: res.totalPaise,
            estimatedProductionDays: res.estimatedProductionDays || 0,
            hasMadeToOrder: Boolean(res.hasMadeToOrder),
            hasReadyToShip: Boolean(res.hasReadyToShip),
          });
          if (res.couponError) setErrorBanner(res.couponError);
        } else if (res.error) {
          setErrorBanner(res.error);
        }
      })
      .catch(() => {});
  }, [mounted, items, coupon]);

  const subtotal = quote?.subtotalPaise ?? getSubtotal();
  const discount = quote?.discountPaise ?? getDiscount();
  const shippingFee = quote?.shippingFeePaise ?? getShippingFee();
  const total = quote?.totalPaise ?? getTotal();

  const handlePincodeChange = async (val: string) => {
    setFormData((prev) => ({ ...prev, postalCode: val }));
    if (val.length === 6 && /^[1-9]\d{5}$/.test(val)) {
      try {
        const res = await fetch(`/api/shipping/validate-pin?pin=${val}`);
        const data = await res.json();
        if (data.valid) {
          setTransitDays(data.estimatedTransitDays || 4);
          setPincodeStatus(data.message || `Estimated courier transit: ~${data.estimatedTransitDays} business days`);
          if (data.state && INDIAN_STATES.includes(data.state)) {
            setFormData((prev) => ({ ...prev, state: data.state, city: data.city || prev.city }));
          }
        } else {
          setPincodeStatus(data.message || "Invalid or unserviceable PIN code");
        }
      } catch {
        setPincodeStatus("");
      }
    } else {
      setPincodeStatus("");
    }
  };

  const handleInputChange = (field: string, val: string) => {
    setFormData((prev) => ({ ...prev, [field]: val }));
  };

  const handleCheckRecovery = async () => {
    if (!pendingRecovery) return;
    setLoading(true);
    setErrorBanner("");
    try {
      const res = await fetch("/api/orders/reconcile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: pendingRecovery.orderId,
          trackingToken: pendingRecovery.trackingToken,
        }),
      });
      const data = await res.json();
      if (data.paymentStatus === "PAID") {
        sessionStorage.removeItem("purl_pending_order");
        clearCart();
        router.push(
          `/order-confirmation/${pendingRecovery.orderId}?token=${encodeURIComponent(
            pendingRecovery.trackingToken
          )}`
        );
        return;
      }
      setInfoBanner(
        `Order #${pendingRecovery.orderNumber} current payment status: ${data.paymentStatus || "PENDING"}.`
      );
    } catch {
      setErrorBanner("Could not check previous payment status.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLockRef.current || loading) return;

    setErrorBanner("");
    setInfoBanner("");

    if (!paymentsEnabled) {
      setErrorBanner("Online payment is currently unavailable because Razorpay is not configured.");
      return;
    }

    if (items.length === 0) {
      setErrorBanner("Your bag is empty. Please add items before proceeding.");
      return;
    }

    submitLockRef.current = true;
    setLoading(true);

    try {
      const scriptReady = await loadRazorpayScript();
      if (!scriptReady || !window.Razorpay) {
        setErrorBanner("Failed to load Razorpay Checkout script. Please check your connection.");
        setLoading(false);
        submitLockRef.current = false;
        return;
      }

      // 1. Reserve stock & create Razorpay order on server
      const createRes = await fetch("/api/checkout/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          couponCode: coupon?.code,
          items: items.map((i) => ({
            productId: i.productId,
            variantId: i.variantId || null,
            title: i.title,
            quantity: i.quantity,
            giftMessage: i.giftMessage || null,
          })),
        }),
      });

      const orderData = await createRes.json();

      if (!createRes.ok || !orderData.success) {
        if (orderData.errors) {
          const firstErr = Object.values(orderData.errors)[0] as string[];
          setErrorBanner(firstErr?.[0] || "Please check your delivery details.");
        } else {
          setErrorBanner(orderData.error || "Unable to reserve stock and initiate payment.");
        }
        setLoading(false);
        submitLockRef.current = false;
        return;
      }

      const pendingMeta = {
        orderId: orderData.orderId,
        orderNumber: orderData.orderNumber,
        trackingToken: orderData.trackingToken,
      };
      setPendingRecovery(pendingMeta);
      try {
        sessionStorage.setItem("purl_pending_order", JSON.stringify(pendingMeta));
      } catch {}

      // 2. Open Razorpay Standard Checkout modal (UPI, Cards, Netbanking)
      const options = {
        key: orderData.razorpayKeyId,
        amount: orderData.amountPaise,
        currency: orderData.currency || "INR",
        name: "Nani Ki Dukaan",
        description: `Order #${orderData.orderNumber}`,
        order_id: orderData.razorpayOrderId,
        prefill: {
          name: formData.fullName,
          email: formData.email,
          contact: `+91${formData.phone}`,
        },
        notes: {
          orderNumber: orderData.orderNumber,
        },
        theme: {
          color: "#8B1E36",
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verifyRes = await fetch("/api/payment/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                orderId: orderData.orderId,
                trackingToken: orderData.trackingToken,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });

            const verifyData = await verifyRes.json();
            if (verifyRes.ok && verifyData.success) {
              try {
                sessionStorage.removeItem("purl_pending_order");
              } catch {}
              clearCart();
              router.push(
                `/order-confirmation/${orderData.orderId}?token=${encodeURIComponent(
                  orderData.trackingToken
                )}`
              );
            } else if (verifyData.status === "PENDING_CAPTURE") {
              setInfoBanner(verifyData.error);
              router.push(
                `/order-confirmation/${orderData.orderId}?token=${encodeURIComponent(
                  orderData.trackingToken
                )}`
              );
            } else {
              setErrorBanner(
                verifyData.error || "Payment verification failed. Please retry or check order status."
              );
            }
          } catch {
            setErrorBanner("Network error verifying payment. Use 'Check Payment Status' to recover.");
          } finally {
            setLoading(false);
            submitLockRef.current = false;
          }
        },
        modal: {
          ondismiss: async () => {
            try {
              const exitRes = await fetch("/api/payment/abandon", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  orderId: orderData.orderId,
                  trackingToken: orderData.trackingToken,
                  outcome: "CANCELLED",
                  reason: "Customer closed Razorpay checkout window",
                }),
              });
              const exitData = await exitRes.json();
              if (exitData.recovered) {
                clearCart();
                router.push(
                  `/order-confirmation/${orderData.orderId}?token=${encodeURIComponent(
                    orderData.trackingToken
                  )}`
                );
                return;
              }
              setInfoBanner(
                "Payment window closed before completion. Your item reservation has been released."
              );
            } catch {
              setInfoBanner("Checkout closed. Any unpaid stock reservation expires automatically.");
            } finally {
              setLoading(false);
              submitLockRef.current = false;
            }
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", async (resp: any) => {
        const desc = resp?.error?.description || "Payment declined by bank/UPI.";
        setErrorBanner(`Payment failed: ${desc}`);
        setLoading(false);
        submitLockRef.current = false;
      });
      rzp.open();
    } catch (err: any) {
      console.error("Checkout error:", err);
      setErrorBanner(err?.message || "An unexpected error occurred.");
      setLoading(false);
      submitLockRef.current = false;
    }
  };

  if (!mounted) return <div className="min-h-screen bg-cream py-20" />;

  return (
    <div className="min-h-screen bg-cream py-10 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <Link href="/cart" className="text-xs uppercase tracking-wider text-charcoal-muted hover:text-brand-red font-sans">
            &larr; Return to Shopping Bag
          </Link>
          <h1 className="font-serif text-3xl sm:text-4xl text-charcoal mt-2">
            Guest Checkout
          </h1>
          <p className="text-xs text-charcoal-muted font-sans font-light mt-1">
            No account needed. Your private tracking link is sent immediately after payment verification.
          </p>
        </div>

        {configLoaded && !paymentsEnabled && (
          <div className="mb-8 p-4 bg-amber-50 border border-amber-300 rounded-lg flex items-start space-x-3 text-amber-950 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
            <div>
              <strong className="block font-semibold">Online Checkout Temporarily Disabled</strong>
              <span>{gatewayReason || "Razorpay credentials are not configured yet."}</span>
            </div>
          </div>
        )}

        {pendingRecovery && paymentsEnabled && (
          <div className="mb-6 p-4 bg-white border border-brand-border rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div>
              <strong className="text-charcoal block">
                Recent Checkout Attempt (#{pendingRecovery.orderNumber})
              </strong>
              <span className="text-charcoal-muted">
                Already approved UPI/Card before closing the window? Verify &amp; recover your order.
              </span>
            </div>
            <button
              type="button"
              onClick={handleCheckRecovery}
              className="px-4 py-2 bg-charcoal hover:bg-brand-red text-cream rounded flex items-center space-x-1.5 shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Check Payment Status</span>
            </button>
          </div>
        )}

        {errorBanner && (
          <div className="mb-8 p-4 bg-red-50 border border-brand-red/30 rounded-lg flex items-center space-x-3 text-brand-red text-xs">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorBanner}</span>
          </div>
        )}

        {infoBanner && (
          <div className="mb-8 p-4 bg-brand-neutral border border-brand-border rounded-lg flex items-center space-x-3 text-charcoal text-xs">
            <Clock className="w-4 h-4 shrink-0 text-brand-red" />
            <span>{infoBanner}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-7 space-y-10">
              {/* Section 1: Contact & Address */}
              <div className="bg-white p-6 sm:p-8 rounded-xl border border-brand-border space-y-6">
                <div className="flex items-center justify-between border-b border-brand-border pb-4">
                  <h2 className="font-serif text-xl text-charcoal">1. Contact &amp; Delivery Address</h2>
                  <span className="text-[11px] text-charcoal-muted uppercase tracking-wider font-sans">
                    India Dispatch
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-sans">
                  <div className="sm:col-span-2">
                    <label className="block text-charcoal font-medium mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.fullName}
                      onChange={(e) => handleInputChange("fullName", e.target.value)}
                      placeholder="Recipient full name"
                      className="w-full px-3.5 py-2.5 border border-brand-border rounded-md bg-white focus:outline-none focus:border-charcoal"
                    />
                  </div>

                  <div>
                    <label className="block text-charcoal font-medium mb-1">Email Address *</label>
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => handleInputChange("email", e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 border border-brand-border rounded-md bg-white focus:outline-none focus:border-charcoal"
                    />
                  </div>

                  <div>
                    <label className="block text-charcoal font-medium mb-1">Mobile Number *</label>
                    <div className="flex">
                      <span className="inline-flex items-center px-3 border border-r-0 border-brand-border bg-brand-neutral text-charcoal rounded-l-md text-xs">
                        +91
                      </span>
                      <input
                        type="tel"
                        required
                        maxLength={10}
                        value={formData.phone}
                        onChange={(e) => handleInputChange("phone", e.target.value)}
                        placeholder="10-digit mobile number"
                        className="w-full px-3.5 py-2.5 border border-brand-border rounded-r-md bg-white focus:outline-none focus:border-charcoal"
                      />
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-charcoal font-medium mb-1">Street Address *</label>
                    <input
                      type="text"
                      required
                      value={formData.streetAddress}
                      onChange={(e) => handleInputChange("streetAddress", e.target.value)}
                      placeholder="Flat / House No., Building Name, Street"
                      className="w-full px-3.5 py-2.5 border border-brand-border rounded-md bg-white focus:outline-none focus:border-charcoal"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-charcoal font-medium mb-1">Landmark (Optional)</label>
                    <input
                      type="text"
                      value={formData.landmark}
                      onChange={(e) => handleInputChange("landmark", e.target.value)}
                      placeholder="Nearby landmark or floor"
                      className="w-full px-3.5 py-2.5 border border-brand-border rounded-md bg-white focus:outline-none focus:border-charcoal"
                    />
                  </div>

                  <div>
                    <label className="block text-charcoal font-medium mb-1">Indian PIN Code *</label>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      value={formData.postalCode}
                      onChange={(e) => handlePincodeChange(e.target.value)}
                      placeholder="6-digit PIN"
                      className="w-full px-3.5 py-2.5 border border-brand-border rounded-md bg-white focus:outline-none focus:border-charcoal"
                    />
                    {pincodeStatus && (
                      <p className="text-[11px] text-green-800 mt-1 font-medium">{pincodeStatus}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-charcoal font-medium mb-1">City *</label>
                    <input
                      type="text"
                      required
                      value={formData.city}
                      onChange={(e) => handleInputChange("city", e.target.value)}
                      placeholder="City"
                      className="w-full px-3.5 py-2.5 border border-brand-border rounded-md bg-white focus:outline-none focus:border-charcoal"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-charcoal font-medium mb-1">State *</label>
                    <select
                      value={formData.state}
                      onChange={(e) => handleInputChange("state", e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-brand-border rounded-md bg-white focus:outline-none focus:border-charcoal"
                    >
                      {INDIAN_STATES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="pt-4 border-t border-brand-border">
                  <label className="block text-charcoal font-medium text-xs mb-1 flex items-center space-x-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-brand-red" />
                    <span>Complimentary Handwritten Gift Card Note (Optional)</span>
                  </label>
                  <textarea
                    rows={2}
                    maxLength={200}
                    value={formData.giftMessage}
                    onChange={(e) => handleInputChange("giftMessage", e.target.value)}
                    placeholder="Add a personal note for our kraft botanical card..."
                    className="w-full text-xs font-serif p-3 border border-brand-border rounded-md focus:outline-none focus:border-charcoal resize-none bg-white"
                  />
                </div>
              </div>

              {/* Section 2: Razorpay Payment */}
              <div className="bg-white p-6 sm:p-8 rounded-xl border border-brand-border space-y-4">
                <div className="flex items-center justify-between border-b border-brand-border pb-4">
                  <h2 className="font-serif text-xl text-charcoal">2. Payment via Razorpay</h2>
                  <span
                    className={`px-2.5 py-0.5 text-[10px] uppercase tracking-wider font-sans font-bold rounded border ${
                      gatewayMode === "TEST"
                        ? "bg-amber-100 text-amber-900 border-amber-300"
                        : gatewayMode === "LIVE"
                        ? "bg-emerald-100 text-emerald-900 border-emerald-300"
                        : "bg-rose-100 text-rose-900 border-rose-300"
                    }`}
                  >
                    {gatewayMode === "TEST"
                      ? "Razorpay Test Mode"
                      : gatewayMode === "LIVE"
                      ? "Razorpay Live"
                      : "Payment Disabled"}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-sans">
                  <div className="p-4 rounded-lg border border-brand-border bg-brand-neutral/25 flex items-start space-x-3">
                    <Smartphone className="w-5 h-5 text-[#8B1E36] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-charcoal block">UPI &amp; QR</span>
                      <span className="text-[11px] text-charcoal-muted">
                        Google Pay, PhonePe, Paytm, BHIM, or any UPI ID
                      </span>
                    </div>
                  </div>
                  <div className="p-4 rounded-lg border border-brand-border bg-brand-neutral/25 flex items-start space-x-3">
                    <CreditCard className="w-5 h-5 text-[#8B1E36] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-charcoal block">Cards &amp; Netbanking</span>
                      <span className="text-[11px] text-charcoal-muted">
                        Visa, Mastercard, RuPay Debit &amp; Credit Cards
                      </span>
                    </div>
                  </div>
                </div>

                <p className="text-[11px] text-charcoal-muted font-sans">
                  Clicking &ldquo;Proceed to Payment&rdquo; reserves your ready-to-ship pieces for 30 minutes and opens Razorpay&apos;s encrypted checkout window. Orders confirm only after verified capture.
                </p>
              </div>
            </div>

            {/* Right 5 Columns: Summary & Production vs Transit Lead Times */}
            <div className="lg:col-span-5">
              <div className="bg-white p-6 sm:p-8 rounded-xl border border-brand-border space-y-6 sticky top-28">
                <h3 className="font-serif text-xl text-charcoal border-b border-brand-border pb-4">
                  Order Summary
                </h3>

                <div className="max-h-80 overflow-y-auto divide-y divide-brand-border-subtle pr-1">
                  {items.map((item) => (
                    <div key={item.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                      <div className="flex items-center space-x-3">
                        <div className="relative w-12 h-12 rounded bg-brand-neutral overflow-hidden shrink-0 border border-brand-border">
                          <Image src={item.image} alt={item.title} fill sizes="48px" className="object-cover" />
                        </div>
                        <div>
                          <h4 className="font-serif text-charcoal leading-snug">{item.title}</h4>
                          <span className="text-[11px] text-charcoal-muted block">
                            Qty: {item.quantity} {item.variantName ? `• ${item.variantName}` : ""}
                          </span>
                          <span className="text-[10px] text-[#8B1E36]">
                            {item.isMadeToOrder
                              ? `Made to Order (${item.productionDays || 3}d craft)`
                              : "Ready to Ship"}
                          </span>
                        </div>
                      </div>
                      <span className="font-sans font-semibold text-charcoal shrink-0">
                        {formatINR(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Production Lead Time vs Courier Transit Breakdown */}
                <div className="p-3.5 bg-brand-neutral/40 border border-brand-border rounded-lg text-[11px] font-sans space-y-1.5">
                  <p className="font-semibold text-charcoal uppercase tracking-wider text-[10px]">
                    Estimated Crafting &amp; Delivery Timeline
                  </p>
                  {quote?.hasMadeToOrder ? (
                    <p className="text-charcoal-muted">
                      <strong className="text-charcoal">Studio Crafting:</strong> ~{quote.estimatedProductionDays} business days before dispatch
                    </p>
                  ) : (
                    <p className="text-charcoal-muted">
                      <strong className="text-charcoal">Studio Dispatch:</strong> 1–2 business days (Ready to Ship)
                    </p>
                  )}
                  <p className="text-charcoal-muted">
                    <strong className="text-charcoal">Courier Transit:</strong> ~{transitDays}–{transitDays + 1} business days after dispatch
                  </p>
                </div>

                <div className="space-y-2 pt-4 border-t border-brand-border text-xs text-charcoal-muted font-sans">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="text-charcoal font-medium">{formatINR(subtotal)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-brand-red font-medium">
                      <span>Boutique Savings {coupon ? `(${coupon.code})` : ""}</span>
                      <span>-{formatINR(discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Domestic Shipping</span>
                    <span className="text-charcoal font-medium">
                      {shippingFee === 0 ? "Complimentary" : formatINR(shippingFee)}
                    </span>
                  </div>
                  <div className="flex justify-between text-base font-semibold text-charcoal pt-3 border-t border-brand-border">
                    <span>Final Payable (INR)</span>
                    <span className="text-lg text-brand-red">{formatINR(total)}</span>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={loading || items.length === 0 || !paymentsEnabled}
                    className="w-full py-4 bg-brand-red hover:bg-brand-red-hover text-cream text-xs uppercase tracking-[0.15em] font-sans font-medium rounded-md transition-colors shadow-sm flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>
                      {!paymentsEnabled
                        ? "Payments Currently Disabled"
                        : loading
                        ? "Opening Secure Checkout..."
                        : `Proceed to Payment • ${formatINR(total)}`}
                    </span>
                  </button>
                </div>

                <div className="flex items-center justify-center space-x-2 text-[11px] text-charcoal-muted font-sans pt-2">
                  <ShieldCheck className="w-4 h-4 text-green-700" />
                  <span>256-bit HTTPS &bull; Verified by Razorpay</span>
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
