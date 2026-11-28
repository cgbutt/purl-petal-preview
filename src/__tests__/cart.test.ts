import { describe, it, expect, beforeEach } from "vitest";
import { useCartStore, FREE_SHIPPING_THRESHOLD_PAISE, STANDARD_SHIPPING_FEE_PAISE } from "../lib/cart-store";

describe("Cart & Pricing Calculations", () => {
  beforeEach(() => {
    useCartStore.getState().clearCart();
  });

  it("should add items and calculate subtotal in paise", () => {
    const store = useCartStore.getState();
    store.addItem({
      productId: "prod-1",
      variantId: "var-red",
      title: "Forever Rose Bouquet",
      price: 99900, // ₹999
      image: "/products/forever-rose-bouquet.svg",
      quantity: 1,
      maxStock: 10,
    });

    const updated = useCartStore.getState();
    expect(updated.getItemCount()).toBe(1);
    expect(updated.getSubtotal()).toBe(99900);
  });

  it("should unlock complimentary shipping when subtotal reaches ₹999", () => {
    const store = useCartStore.getState();
    store.addItem({
      productId: "prod-1",
      title: "Forever Rose Bouquet",
      price: 99900,
      image: "/products/forever-rose-bouquet.svg",
      quantity: 1,
      maxStock: 10,
    });

    const state = useCartStore.getState();
    expect(state.getSubtotal()).toBe(99900);
    expect(state.getShippingFee()).toBe(0);
    expect(state.getTotal()).toBe(99900);
  });

  it("should charge ₹79 shipping when subtotal is below ₹999", () => {
    const store = useCartStore.getState();
    store.addItem({
      productId: "prod-2",
      title: "Crochet Bag Charm",
      price: 19900, // ₹199
      image: "/products/crochet-bag-charm.svg",
      quantity: 1,
      maxStock: 10,
    });

    const state = useCartStore.getState();
    expect(state.getSubtotal()).toBe(19900);
    expect(state.getShippingFee()).toBe(7900); // ₹79
    expect(state.getTotal()).toBe(19900 + 7900);
  });

  it("should apply percentage coupon correctly (WELCOME10)", () => {
    const store = useCartStore.getState();
    store.addItem({
      productId: "prod-1",
      title: "Forever Rose Bouquet",
      price: 100000, // ₹1,000 for clean percentage test
      image: "/products/forever-rose-bouquet.svg",
      quantity: 1,
      maxStock: 10,
    });

    store.applyCoupon({
      code: "WELCOME10",
      discountPaise: 0,
      discountPercentage: 10,
    });

    const state = useCartStore.getState();
    expect(state.getDiscount()).toBe(10000); // 10% of 100000 = 10000 (₹100)
    expect(state.getTotal()).toBe(90000); // 100000 - 10000 + 0 shipping
  });

  it("should apply free shipping coupon (FREESHIP) on small orders", () => {
    const store = useCartStore.getState();
    store.addItem({
      productId: "prod-2",
      title: "Crochet Bag Charm",
      price: 19900,
      image: "/products/crochet-bag-charm.svg",
      quantity: 1,
      maxStock: 10,
    });

    store.applyCoupon({
      code: "FREESHIP",
      discountPaise: 0,
      freeShipping: true,
    });

    const state = useCartStore.getState();
    expect(state.getShippingFee()).toBe(0);
    expect(state.getTotal()).toBe(19900);
  });
});

