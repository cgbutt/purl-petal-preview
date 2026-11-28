"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  CreditCard,
  Smartphone,
  Banknote,
  Sparkles,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Lock,
} from "lucide-react";
import { useCartStore } from "@/lib/cart-store";
import { formatINR } from "@/lib/utils";

const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa",
  "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala",
  "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland",
  "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
  "Uttar Pradesh", "Uttarakhand", "West Bengal", "Delhi (NCR)", "Chandigarh"
];

export default function CheckoutPage() {
  const router = useRouter();
  const { items, coupon, getSubtotal, getDiscount, getShippingFee, getTotal, clearCart } = useCartStore();

  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState("");

  // Customer form inputs
  const [formData, setFormData] = useState({
    fullName: "Aarav Sharma",
    email: "aarav.sharma@example.com",
    phone: "9876543210",
    streetAddress: "402, Lotus Bloom Apartments, 12th Cross",
    landmark: "Near Gulmohar Park",
    city: "Bengaluru",
    state: "Karnataka",
    postalCode: "560038",
    giftMessage: "With love and warmth for your new beginning.",
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [pincodeStatus, setPincodeStatus] = useState<string>("");

  // Payment method selection
  const [paymentMethod, setPaymentMethod] = useState<"UPI" | "CREDIT_CARD" | "DEBIT_CARD" | "COD">("UPI");
  const [selectedUpiApp, setSelectedUpiApp] = useState("gpay");
  const [dummyVpa, setDummyVpa] = useState("aarav@okhdfcbank");

  // Simulated Test Mode Controls
  const [simulatedOutcome, setSimulatedOutcome] = useState<"SUCCESS" | "FAILED" | "CANCELLED" | "PENDING">("SUCCESS");

  useEffect(() => {
    setMounted(true);
  }, []);

  const subtotal = getSubtotal();
  const discount = getDiscount();
  const shippingFee = getShippingFee();
  const total = getTotal();

  // Validate PIN code on change
  const handlePincodeChange = async (val: string) => {
    setFormData((prev) => ({ ...prev, postalCode: val }));
    if (val.length === 6 && /^\d{6}$/.test(val)) {
      try {
        const res = await fetch(`/api/shipping/validate-pin?pin=${val}`);
        const data = await res.json();
        if (data.valid) {
          setPincodeStatus(`Verified: ${data.city}, ${data.state} (~${data.estimatedDays} days)`);
          if (data.state && INDIAN_STATES.includes(data.state)) {
            setFormData((prev) => ({ ...prev, state: data.state, city: data.city || prev.city }));
          }
        } else {
          setPincodeStatus("Unrecognized PIN code");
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
    if (formErrors[field]) {
      setFormErrors((prev) => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorBanner("");

    if (items.length === 0) {
      setErrorBanner("Your bag is empty. Please add items before proceeding.");
      return;
    }

    setLoading(true);

    try {
      // Step 1: Create Order in database with server-side validation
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
            variantName: i.variantName || null,
            price: i.price,
            image: i.image,
            quantity: i.quantity,
            giftMessage: i.giftMessage || null,
          })),
        }),
      });

      const orderData = await createRes.json();

      if (!createRes.ok || !orderData.success) {
        if (orderData.errors) {
          const firstErr = Object.values(orderData.errors)[0] as string[];
          setErrorBanner(firstErr?.[0] || "Please check your inputs.");
        } else {
          setErrorBanner(orderData.error || "Failed to create order.");
        }
        setLoading(false);
        return;
      }

      // Step 2: Process Simulated Payment
      const paymentRes = await fetch("/api/payment/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: orderData.orderId,
          method: paymentMethod,
          testOutcome: simulatedOutcome,
        }),
      });

      const paymentData = await paymentRes.json();

      if (paymentData.success && simulatedOutcome === "SUCCESS") {
        clearCart();
        router.push(`/order-confirmation/${orderData.orderId}`);
      } else {
        setErrorBanner(
          paymentData.error || `Payment simulation ended with status: ${simulatedOutcome}`
        );
      }
    } catch (err: any) {
      console.error("Checkout execution error:", err);
      setErrorBanner(err.message || "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  if (!mounted) return <div className="min-h-screen bg-cream py-20" />;

  return (
    <div className="min-h-screen bg-cream py-10 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header Breadcrumb */}
        <div className="mb-8">
          <Link href="/cart" className="text-xs uppercase tracking-wider text-charcoal-muted hover:text-brand-red font-sans">
            &larr; Return to Shopping Bag
          </Link>
          <h1 className="font-serif text-3xl sm:text-4xl text-charcoal mt-2">
            Guest Checkout
          </h1>
          <p className="text-xs text-charcoal-muted font-sans font-light mt-1">
            No password or registration required. Your order receipt is delivered directly to your email.
          </p>
        </div>

        {errorBanner && (
          <div className="mb-8 p-4 bg-red-50 border border-brand-red/30 rounded-lg flex items-center space-x-3 text-brand-red text-xs">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorBanner}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            {/* Left 7 Columns: Delivery & Payment Details */}
            <div className="lg:col-span-7 space-y-10">
              {/* Section 1: Contact Information */}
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
                      placeholder="e.g. Aarav Sharma"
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
                      placeholder="name@example.com"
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
                        placeholder="9876543210"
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
                    <label className="block text-charcoal font-medium mb-1">Apartment, Suite, Landmark (Optional)</label>
                    <input
                      type="text"
                      value={formData.landmark}
                      onChange={(e) => handleInputChange("landmark", e.target.value)}
                      placeholder="e.g. Near HDFC Bank, 4th Floor"
                      className="w-full px-3.5 py-2.5 border border-brand-border rounded-md bg-white focus:outline-none focus:border-charcoal"
                    />
                  </div>

                  <div>
                    <label className="block text-charcoal font-medium mb-1">Indian PIN Code (6 digits) *</label>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      value={formData.postalCode}
                      onChange={(e) => handlePincodeChange(e.target.value)}
                      placeholder="560038"
                      className="w-full px-3.5 py-2.5 border border-brand-border rounded-md bg-white focus:outline-none focus:border-charcoal"
                    />
                    {pincodeStatus && (
                      <p className="text-[11px] text-green-700 mt-1 font-medium">{pincodeStatus}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-charcoal font-medium mb-1">City *</label>
                    <input
                      type="text"
                      required
                      value={formData.city}
                      onChange={(e) => handleInputChange("city", e.target.value)}
                      placeholder="e.g. Bengaluru"
                      className="w-full px-3.5 py-2.5 border border-brand-border rounded-md bg-white focus:outline-none focus:border-charcoal"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-charcoal font-medium mb-1">State / Territory *</label>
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

                {/* Optional gift message */}
                <div className="pt-4 border-t border-brand-border">
                  <label className="block text-charcoal font-medium text-xs mb-1 flex items-center space-x-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-brand-red" />
                    <span>Complimentary Handwritten Gift Card Note</span>
                  </label>
                  <textarea
                    rows={2}
                    maxLength={150}
                    value={formData.giftMessage}
                    onChange={(e) => handleInputChange("giftMessage", e.target.value)}
                    placeholder="Add a sweet note to be penned on our bespoke kraft card..."
                    className="w-full text-xs font-serif p-3 border border-brand-border rounded-md focus:outline-none focus:border-charcoal resize-none bg-white"
                  />
                </div>
              </div>

              {/* Section 2: Simulated Payment Gateway */}
              <div className="bg-white p-6 sm:p-8 rounded-xl border border-brand-border space-y-6">
                <div className="flex items-center justify-between border-b border-brand-border pb-4">
                  <h2 className="font-serif text-xl text-charcoal">2. Payment Method</h2>
                  <span className="px-2.5 py-0.5 text-[10px] uppercase tracking-wider font-sans font-bold bg-amber-100 text-amber-900 border border-amber-300 rounded">
                    TEST MODE &bull; ₹0 Real Charge
                  </span>
                </div>

                {/* Payment Options Radio Group */}
                <div className="space-y-3 font-sans text-xs">
                  {/* UPI */}
                  <label
                    className={`flex items-start justify-between p-4 rounded-lg border cursor-pointer transition-all ${
                      paymentMethod === "UPI"
                        ? "border-charcoal bg-brand-neutral/40 ring-1 ring-charcoal"
                        : "border-brand-border hover:border-charcoal/50"
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === "UPI"}
                        onChange={() => setPaymentMethod("UPI")}
                        className="text-brand-red focus:ring-brand-red"
                      />
                      <div>
                        <span className="font-semibold text-charcoal block">Instant UPI</span>
                        <span className="text-charcoal-muted text-[11px]">
                          Google Pay, PhonePe, Paytm, or any UPI ID
                        </span>
                      </div>
                    </div>
                    <Smartphone className="w-5 h-5 text-charcoal-light" />
                  </label>

                  {/* UPI Sub-options when selected */}
                  {paymentMethod === "UPI" && (
                    <div className="p-4 bg-brand-neutral/30 rounded-lg border border-brand-border space-y-3 ml-6 animate-in fade-in">
                      <div className="flex space-x-2">
                        {["gpay", "phonepe", "paytm", "bhim"].map((app) => (
                          <button
                            key={app}
                            type="button"
                            onClick={() => setSelectedUpiApp(app)}
                            className={`px-3 py-1.5 rounded border text-[11px] uppercase tracking-wider font-medium ${
                              selectedUpiApp === app
                                ? "bg-charcoal text-cream border-charcoal"
                                : "bg-white border-brand-border text-charcoal hover:border-charcoal"
                            }`}
                          >
                            {app}
                          </button>
                        ))}
                      </div>
                      <div>
                        <label className="text-[11px] text-charcoal-muted block mb-1">
                          Simulated Virtual Payment Address (VPA)
                        </label>
                        <input
                          type="text"
                          value={dummyVpa}
                          onChange={(e) => setDummyVpa(e.target.value)}
                          className="w-full px-3 py-2 border border-brand-border rounded bg-white text-xs font-mono"
                        />
                      </div>
                    </div>
                  )}

                  {/* Credit Card */}
                  <label
                    className={`flex items-start justify-between p-4 rounded-lg border cursor-pointer transition-all ${
                      paymentMethod === "CREDIT_CARD"
                        ? "border-charcoal bg-brand-neutral/40 ring-1 ring-charcoal"
                        : "border-brand-border hover:border-charcoal/50"
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === "CREDIT_CARD"}
                        onChange={() => setPaymentMethod("CREDIT_CARD")}
                        className="text-brand-red focus:ring-brand-red"
                      />
                      <div>
                        <span className="font-semibold text-charcoal block">Credit Card</span>
                        <span className="text-charcoal-muted text-[11px]">
                          Visa, Mastercard, RuPay, Diners Club
                        </span>
                      </div>
                    </div>
                    <CreditCard className="w-5 h-5 text-charcoal-light" />
                  </label>

                  {paymentMethod === "CREDIT_CARD" && (
                    <div className="p-4 bg-brand-neutral/30 rounded-lg border border-brand-border space-y-3 ml-6 animate-in fade-in">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="col-span-2">
                          <label className="text-[11px] text-charcoal-muted block mb-1">Dummy Card Number</label>
                          <input
                            type="text"
                            readOnly
                            value="4111 &bull;&bull;&bull;&bull; &bull;&bull;&bull;&bull; 1111"
                            className="w-full px-3 py-2 border border-brand-border rounded bg-brand-neutral/50 text-xs font-mono"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-charcoal-muted block mb-1">Expiry</label>
                          <input
                            type="text"
                            readOnly
                            value="12/28"
                            className="w-full px-3 py-2 border border-brand-border rounded bg-brand-neutral/50 text-xs font-mono"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-charcoal-muted block mb-1">CVV</label>
                          <input
                            type="text"
                            readOnly
                            value="123"
                            className="w-full px-3 py-2 border border-brand-border rounded bg-brand-neutral/50 text-xs font-mono"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Cash on Delivery (COD) */}
                  <label
                    className={`flex items-start justify-between p-4 rounded-lg border cursor-pointer transition-all ${
                      paymentMethod === "COD"
                        ? "border-charcoal bg-brand-neutral/40 ring-1 ring-charcoal"
                        : "border-brand-border hover:border-charcoal/50"
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === "COD"}
                        onChange={() => setPaymentMethod("COD")}
                        className="text-brand-red focus:ring-brand-red"
                      />
                      <div>
                        <span className="font-semibold text-charcoal block">Cash on Delivery</span>
                        <span className="text-charcoal-muted text-[11px]">
                          Pay upon delivery at your doorstep
                        </span>
                      </div>
                    </div>
                    <Banknote className="w-5 h-5 text-charcoal-light" />
                  </label>
                </div>

                {/* Developer Simulation Controls */}
                <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-lg space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-amber-900 font-semibold font-sans">
                    <span>Developer Test Controls: Simulated Gateway Outcome</span>
                    <span className="text-[10px] font-mono uppercase bg-amber-200 px-1.5 py-0.5 rounded">Mock Gateway</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-sans">
                    {[
                      { label: "Successful", val: "SUCCESS", color: "hover:bg-green-100" },
                      { label: "Failed", val: "FAILED", color: "hover:bg-red-100" },
                      { label: "Cancelled", val: "CANCELLED", color: "hover:bg-gray-100" },
                      { label: "Pending", val: "PENDING", color: "hover:bg-yellow-100" },
                    ].map((opt) => (
                      <button
                        key={opt.val}
                        type="button"
                        onClick={() => setSimulatedOutcome(opt.val as any)}
                        className={`py-1.5 px-2 rounded border text-center transition-all ${
                          simulatedOutcome === opt.val
                            ? "border-charcoal bg-charcoal text-cream font-medium"
                            : `bg-white border-brand-border text-charcoal ${opt.color}`
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-charcoal-muted font-sans">
                    Selecting &ldquo;Successful&rdquo; will deduct database inventory, create a local confirmation email, and advance the order.
                  </p>
                </div>
              </div>
            </div>

            {/* Right 5 Columns: Sticky Order Summary */}
            <div className="lg:col-span-5">
              <div className="bg-white p-6 sm:p-8 rounded-xl border border-brand-border space-y-6 sticky top-28">
                <h3 className="font-serif text-xl text-charcoal border-b border-brand-border pb-4">
                  Order Summary
                </h3>

                {/* Items preview list */}
                <div className="max-h-80 overflow-y-auto divide-y divide-brand-border-subtle pr-1">
                  {items.map((item) => (
                    <div key={item.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                      <div className="flex items-center space-x-3">
                        <div className="relative w-12 h-12 rounded bg-brand-neutral overflow-hidden shrink-0 border border-brand-border">
                          <Image src={item.image} alt={item.title} fill sizes="48px" className="object-cover" />
                        </div>
                        <div>
                          <h4 className="font-serif text-charcoal leading-snug">{item.title}</h4>
                          <span className="text-[11px] text-charcoal-muted">
                            Qty: {item.quantity} {item.variantName ? `&bull; ${item.variantName}` : ""}
                          </span>
                        </div>
                      </div>
                      <span className="font-sans font-semibold text-charcoal shrink-0">
                        {formatINR(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Price Calculations */}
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
                    <span>Final Payable</span>
                    <span className="text-lg text-brand-red">{formatINR(total)}</span>
                  </div>
                </div>

                {/* Place Order CTA Button */}
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={loading || items.length === 0}
                    className="w-full py-4 bg-brand-red hover:bg-brand-red-hover text-cream text-xs uppercase tracking-[0.15em] font-sans font-medium rounded-md transition-colors shadow-sm flex items-center justify-center space-x-2 disabled:opacity-50"
                  >
                    {loading ? (
                      <span>Processing Order...</span>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        <span>Place Test Order &bull; {formatINR(total)}</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center justify-center space-x-2 text-[11px] text-charcoal-muted font-sans pt-2">
                  <ShieldCheck className="w-4 h-4 text-green-700" />
                  <span>256-bit SSL encrypted local testing environment</span>
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

