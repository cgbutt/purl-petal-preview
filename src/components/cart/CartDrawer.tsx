"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { X, Plus, Minus, Trash2, ArrowRight, Sparkles, Tag, Check } from "lucide-react";
import {
  useCartStore,
  FREE_SHIPPING_THRESHOLD_PAISE,
} from "@/lib/cart-store";
import { formatINR } from "@/lib/utils";

export function CartDrawer() {
  const {
    items,
    isOpen,
    closeCart,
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
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeCart();
    };
    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, closeCart]);

  if (!mounted || !isOpen) return null;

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
        setCouponError(data.couponError || data.error || "Invalid or inapplicable coupon code.");
      }
    } catch {
      setCouponError("Could not validate coupon right now.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-charcoal/40 backdrop-blur-xs transition-opacity duration-300 animate-in fade-in"
        onClick={closeCart}
      />

      {/* Drawer */}
      <div className="nani-bag relative w-full max-w-md bg-cream h-full min-h-0 flex flex-col z-10 animate-in slide-in-from-right duration-300 border-l border-brand-border">
        {/* Header */}
        <div className="nani-bag-header px-5 py-4 border-b border-brand-border flex items-center justify-between">
          <div>
            <h2 className="font-sans font-extrabold text-2xl text-charcoal">Your Bag</h2>
            <p className="text-xs text-charcoal-muted mt-0.5">
              {itemCount} {itemCount === 1 ? "creation" : "creations"}
            </p>
          </div>
          <button
            type="button"
            onClick={closeCart}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-charcoal hover:text-brand-red transition-colors"
            aria-label="Close bag"
          >
            <X className="w-5 h-5 stroke-[1.5]" />
          </button>
        </div>

        {/* Free Shipping Meter */}
        <div className="px-6 py-3.5 bg-brand-neutral/60 border-b border-brand-border">
          <div className="flex items-center justify-between text-xs text-charcoal mb-2">
            <span className="flex items-center space-x-1.5 font-medium">
              <Sparkles className="w-3.5 h-3.5 text-brand-red" />
              {remainingForFreeShipping === 0 || coupon?.freeShipping ? (
                <span className="text-brand-red font-semibold">You unlocked complimentary domestic shipping!</span>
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

        {/* Items List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-brand-neutral flex items-center justify-center">
                <Tag className="w-6 h-6 text-charcoal-light stroke-[1.5]" />
              </div>
              <div>
                <p className="font-serif text-xl text-charcoal">Your bag is empty</p>
                <p className="text-xs text-charcoal-muted mt-1 max-w-xs">
                  Discover our handmade blooms, companions and festive gifts.
                </p>
              </div>
              <button
                type="button"
                onClick={closeCart}
                className="mt-4 px-6 py-2.5 bg-charcoal text-cream text-xs uppercase tracking-[0.1em] font-sans hover:bg-brand-red transition-colors rounded-sm"
              >
                Explore Catalogue
              </button>
            </div>
          ) : (
            items.map((item) => (
              <div key={item.id} className="flex space-x-4 pb-6 border-b border-brand-border-subtle last:border-0">
                {/* Product Image */}
                <div className="relative w-20 h-20 rounded-md overflow-hidden bg-brand-neutral shrink-0 border border-brand-border">
                  <Image
                    src={item.image}
                    alt={item.title}
                    fill
                    sizes="80px"
                    className="object-cover"
                  />
                </div>

                {/* Details */}
                <div className="flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between">
                      <h4 className="font-serif text-base text-charcoal leading-snug">{item.title}</h4>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="text-charcoal-light hover:text-brand-red transition-colors p-1"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-4 h-4 stroke-[1.5]" />
                      </button>
                    </div>
                    {item.variantName && (
                      <p className="text-xs text-charcoal-muted mt-0.5">{item.variantName}</p>
                    )}
                    {item.giftMessage && (
                      <p className="text-[11px] text-charcoal-light italic mt-1 line-clamp-1">
                        &ldquo;{item.giftMessage}&rdquo;
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between mt-3">
                    {/* Quantity controls */}
                    <div className="flex items-center border border-brand-border rounded-sm">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        className="p-1.5 text-charcoal hover:bg-brand-neutral transition-colors"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-3 text-xs font-sans font-medium">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className="p-1.5 text-charcoal hover:bg-brand-neutral transition-colors"
                        disabled={item.quantity >= item.maxStock}
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    {/* Price */}
                    <span className="font-sans text-sm font-semibold text-charcoal">
                      {formatINR(item.price * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer calculation & checkout */}
        {items.length > 0 && (
          <div className="p-6 border-t border-brand-border bg-cream space-y-4">
            {/* Coupon input */}
            <form onSubmit={handleApplyCoupon} className="space-y-1.5">
              <div className="flex space-x-2">
                <input
                  type="text"
                  placeholder="Coupon code (e.g. WELCOME10)"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  className="flex-1 text-xs uppercase px-3 py-2 bg-white border border-brand-border rounded-sm focus:outline-none focus:border-charcoal"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-brand-neutral hover:bg-brand-border text-charcoal text-xs uppercase tracking-wider font-sans rounded-sm transition-colors"
                >
                  Apply
                </button>
              </div>
              {couponError && <p className="text-[11px] text-brand-red">{couponError}</p>}
              {couponSuccess && <p className="text-[11px] text-green-700">{couponSuccess}</p>}
              {coupon && (
                <div className="flex items-center justify-between text-xs bg-brand-neutral/80 px-2.5 py-1.5 rounded-sm">
                  <span className="flex items-center space-x-1.5 text-brand-red font-medium">
                    <Check className="w-3 h-3" />
                    <span>Coupon: {coupon.code}</span>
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
            <div className="space-y-1.5 text-xs text-charcoal-muted pt-2 border-t border-brand-border">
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
                <span>Estimated Shipping</span>
                <span className="text-charcoal font-medium">
                  {shippingFee === 0 ? "Complimentary" : formatINR(shippingFee)}
                </span>
              </div>
              <div className="flex justify-between text-sm font-semibold text-charcoal pt-2 border-t border-brand-border">
                <span>Total</span>
                <span className="text-base text-brand-red">{formatINR(total)}</span>
              </div>
            </div>

            {/* Actions */}
            <div className="space-y-2 pt-2">
              {isPreviewMode ? (
                <div className="w-full py-3 px-4 bg-brand-neutral border border-brand-border text-charcoal-muted text-xs text-center rounded-sm">
                  Public Preview — Checkout &amp; payments disabled
                </div>
              ) : (
                <Link
                  href="/checkout"
                  onClick={closeCart}
                  className="w-full py-3.5 bg-brand-red text-cream text-xs uppercase tracking-[0.15em] font-sans font-medium flex items-center justify-center space-x-2 hover:bg-brand-red-hover transition-colors rounded-sm"
                >
                  <span>Proceed to Guest Checkout</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              )}
              <button
                type="button"
                onClick={closeCart}
                className="w-full py-2.5 text-center text-xs text-charcoal-muted uppercase tracking-[0.1em] font-sans hover:text-charcoal transition-colors"
              >
                Continue Browsing
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

