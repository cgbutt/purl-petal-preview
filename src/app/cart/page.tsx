"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Plus, Minus, Trash2, ArrowRight, Sparkles, Check, ShoppingBag } from "lucide-react";
import {
  useCartStore,
  FREE_SHIPPING_THRESHOLD_PAISE,
  STANDARD_SHIPPING_FEE_PAISE,
} from "@/lib/cart-store";
import { formatINR } from "@/lib/utils";

export default function CartPage() {
  const {
    items,
    updateQuantity,
    removeItem,
    coupon,
    applyCoupon,
    removeCoupon,
    getSubtotal,
    getDiscount,
    getShippingFee,
    getTotal,
    getItemCount,
  } = useCartStore();

  const [mounted, setMounted] = useState(false);
  const [couponCode, setCouponCode] = useState("");
  const [couponError, setCouponError] = useState("");
  const [couponSuccess, setCouponSuccess] = useState("");

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div className="min-h-screen bg-cream py-20" />;
  }

  const subtotal = getSubtotal();
  const discount = getDiscount();
  const shippingFee = getShippingFee();
  const total = getTotal();
  const itemCount = getItemCount();

  const freeShippingProgress = Math.min(100, Math.round((subtotal / FREE_SHIPPING_THRESHOLD_PAISE) * 100));
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD_PAISE - subtotal);

  const isPreviewMode =
    typeof window !== "undefined" && Boolean((window as any).__PURL_PREVIEW_MODE__);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError("");
    setCouponSuccess("");
    const clean = couponCode.trim().toUpperCase();
    if (!clean) return;

    if (isPreviewMode) {
      setCouponError("Coupons & checkout are disabled in the public preview.");
      return;
    }

    try {
      const res = await fetch("/api/checkout/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          couponCode: clean,
          items: items.map((i) => ({
            productId: i.productId,
            variantId: i.variantId || null,
            title: i.title,
            quantity: i.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (data.success && data.appliedCoupon) {
        applyCoupon({
          code: data.appliedCoupon.code,
          discountPaise: data.appliedCoupon.discountPaise,
          freeShipping: data.appliedCoupon.freeShipping,
        });
        setCouponSuccess(`Coupon ${data.appliedCoupon.code} applied!`);
        setCouponCode("");
      } else {
        setCouponError(data.couponError || data.error || "Invalid or inapplicable coupon.");
      }
    } catch {
      setCouponError("Could not validate coupon right now.");
    }
  };

  return (
    <div className="min-h-screen bg-cream py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="font-sans font-extrabold tracking-tight text-3xl sm:text-5xl text-charcoal mb-2">Shopping Bag</h1>
        <p className="text-xs text-charcoal-muted font-sans uppercase tracking-wider mb-8">
          {itemCount} {itemCount === 1 ? "Item" : "Items"} in your curation
        </p>

        {items.length === 0 ? (
          <div className="text-center py-24 bg-brand-neutral/30 rounded-none border border-brand-border space-y-4">
            <div className="w-16 h-16 rounded-full bg-brand-neutral flex items-center justify-center mx-auto">
              <ShoppingBag className="w-6 h-6 text-charcoal-light stroke-[1.5]" />
            </div>
            <p className="font-serif text-2xl text-charcoal">Your bag is empty</p>
            <p className="text-xs text-charcoal-muted max-w-sm mx-auto">
              Discover our botanical crochet blooms, companions and bespoke gifts.
            </p>
            <Link
              href="/shop"
              className="inline-block mt-4 px-8 py-3 bg-charcoal text-cream text-xs uppercase tracking-[0.15em] font-sans hover:bg-brand-red transition-colors rounded-sm"
            >
              Explore Creations
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            {/* Items List */}
            <div className="lg:col-span-8 space-y-6">
              {/* Free shipping bar */}
              <div className="p-4 bg-brand-neutral/60 border border-brand-border rounded-none">
                <div className="flex items-center justify-between text-xs text-charcoal mb-2">
                  <span className="flex items-center space-x-1.5 font-medium">
                    <Sparkles className="w-3.5 h-3.5 text-brand-red" />
                    {remainingForFreeShipping === 0 || coupon?.freeShipping ? (
                      <span className="text-brand-red font-semibold">
                        You unlocked complimentary domestic shipping!
                      </span>
                    ) : (
                      <span>Add {formatINR(remainingForFreeShipping)} more for complimentary shipping</span>
                    )}
                  </span>
                  <span className="text-[11px] text-charcoal-muted">{freeShippingProgress}%</span>
                </div>
                <div className="w-full bg-brand-border h-1.5 rounded-full overflow-hidden">
                  <div
                    className="bg-brand-red h-full transition-all duration-500 rounded-full"
                    style={{ width: `${freeShippingProgress}%` }}
                  />
                </div>
              </div>

              {/* Items Table */}
              <div className="border border-brand-border rounded-none overflow-hidden bg-white divide-y divide-brand-border">
                {items.map((item) => (
                  <div key={item.id} className="p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex items-center space-x-4">
                      <div className="relative w-20 h-20 rounded-none overflow-hidden bg-brand-neutral shrink-0 border border-brand-border">
                        <Image src={item.image} alt={item.title} fill sizes="80px" className="object-cover" />
                      </div>
                      <div>
                        <h3 className="font-serif text-lg text-charcoal">{item.title}</h3>
                        {item.variantName && (
                          <p className="text-xs text-charcoal-muted mt-0.5">{item.variantName}</p>
                        )}
                        {item.giftMessage && (
                          <p className="text-xs text-charcoal-light italic mt-1">
                            &ldquo;{item.giftMessage}&rdquo;
                          </p>
                        )}
                        <p className="text-xs font-semibold text-charcoal mt-1">
                          {formatINR(item.price)} each
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between w-full sm:w-auto sm:space-x-8">
                      {/* Quantity */}
                      <div className="flex items-center border border-brand-border rounded-none">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          className="p-2 text-charcoal hover:bg-brand-neutral transition-colors"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-3 text-xs font-sans font-medium">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          disabled={item.quantity >= item.maxStock}
                          className="p-2 text-charcoal hover:bg-brand-neutral transition-colors"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      {/* Total for item */}
                      <span className="font-sans text-base font-semibold text-charcoal">
                        {formatINR(item.price * item.quantity)}
                      </span>

                      {/* Remove */}
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="text-charcoal-light hover:text-brand-red p-2"
                        aria-label="Remove"
                      >
                        <Trash2 className="w-4 h-4 stroke-[1.5]" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-between items-center pt-2">
                <Link
                  href="/shop"
                  className="text-xs uppercase tracking-wider text-charcoal hover:text-brand-red font-sans"
                >
                  &larr; Continue Shopping
                </Link>
              </div>
            </div>

            {/* Sticky Order Summary */}
            <div className="lg:col-span-4">
              <div className="border border-brand-border rounded-none p-6 bg-white space-y-6 sticky top-28">
                <h2 className="font-serif text-xl text-charcoal border-b border-brand-border pb-4">
                  Order Summary
                </h2>

                {/* Coupon Code Input */}
                <form onSubmit={handleApplyCoupon} className="space-y-2">
                  <div className="flex space-x-2">
                    <input
                      type="text"
                      placeholder="Coupon code"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      className="flex-1 text-xs uppercase px-3 py-2 border border-brand-border rounded-none focus:outline-none focus:border-charcoal"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 bg-charcoal hover:bg-brand-red text-cream text-xs uppercase tracking-wider font-sans rounded-none transition-colors"
                    >
                      Apply
                    </button>
                  </div>
                  {couponError && <p className="text-[11px] text-brand-red">{couponError}</p>}
                  {couponSuccess && <p className="text-[11px] text-green-700">{couponSuccess}</p>}
                  {coupon && (
                    <div className="flex items-center justify-between text-xs bg-brand-neutral/80 px-2.5 py-1.5 rounded-none">
                      <span className="flex items-center space-x-1.5 text-brand-red font-medium">
                        <Check className="w-3 h-3" />
                        <span>Code: {coupon.code}</span>
                      </span>
                      <button
                        type="button"
                        onClick={removeCoupon}
                        className="text-[11px] text-charcoal-muted hover:text-brand-red underline"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </form>

                {/* Calculations */}
                <div className="space-y-2.5 text-xs text-charcoal-muted border-t border-brand-border pt-4">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="text-charcoal font-medium">{formatINR(subtotal)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-brand-red">
                      <span>Boutique Savings</span>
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
                    <span>Estimated Total</span>
                    <span className="text-lg text-brand-red">{formatINR(total)}</span>
                  </div>
                  <p className="text-[10px] text-charcoal-light pt-1">
                    Taxes calculated and confirmed during checkout.
                  </p>
                </div>

                {isPreviewMode ? (
                  <div className="w-full py-3.5 px-4 bg-brand-neutral border border-brand-border text-charcoal-muted text-xs text-center rounded-none">
                    Public Preview Mode — Checkout &amp; payments are disabled
                  </div>
                ) : (
                  <Link
                    href="/checkout"
                    className="w-full py-3.5 bg-brand-red hover:bg-brand-red-hover text-cream text-xs uppercase tracking-[0.15em] font-sans font-medium flex items-center justify-center space-x-2 rounded-none transition-colors"
                  >
                    <span>Proceed to Guest Checkout</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

