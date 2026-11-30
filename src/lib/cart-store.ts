import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  FREE_SHIPPING_THRESHOLD_PAISE,
  STANDARD_SHIPPING_FEE_PAISE,
  calculateShippingFeePaise,
} from "./shipping-rules";

export { FREE_SHIPPING_THRESHOLD_PAISE, STANDARD_SHIPPING_FEE_PAISE };

export interface CartItem {
  id: string; // productId + (variantId || 'default')
  productId: string;
  variantId?: string | null;
  title: string;
  variantName?: string | null;
  price: number; // in paise
  image: string;
  quantity: number;
  maxStock: number;
  isMadeToOrder?: boolean;
  productionDays?: number;
  giftMessage?: string | null;
}

export interface AppliedCoupon {
  code: string;
  discountPaise: number;
  discountPercentage?: number;
  freeShipping?: boolean;
}

interface CartStore {
  items: CartItem[];
  isOpen: boolean;
  coupon: AppliedCoupon | null;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  addItem: (item: Omit<CartItem, "id">) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  setGiftMessage: (id: string, message: string) => void;
  applyCoupon: (coupon: AppliedCoupon) => void;
  removeCoupon: () => void;
  clearCart: () => void;

  // Computed helpers
  getSubtotal: () => number;
  getDiscount: () => number;
  getShippingFee: () => number;
  getTotal: () => number;
  getItemCount: () => number;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,
      coupon: null,

      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),
      toggleCart: () => set((state) => ({ isOpen: !state.isOpen })),

      addItem: (item) => {
        const id = `${item.productId}-${item.variantId || "default"}`;
        set((state) => {
          const existing = state.items.find((i) => i.id === id);
          if (existing) {
            const newQty = Math.min(existing.quantity + item.quantity, item.maxStock);
            return {
              items: state.items.map((i) => (i.id === id ? { ...i, quantity: newQty } : i)),
              isOpen: true,
            };
          }
          return {
            items: [...state.items, { ...item, id }],
            isOpen: true,
          };
        });
      },

      removeItem: (id) => {
        set((state) => ({
          items: state.items.filter((i) => i.id !== id),
        }));
      },

      updateQuantity: (id, quantity) => {
        if (quantity <= 0) {
          get().removeItem(id);
          return;
        }
        set((state) => ({
          items: state.items.map((i) => {
            if (i.id === id) {
              return { ...i, quantity: Math.min(quantity, i.maxStock) };
            }
            return i;
          }),
        }));
      },

      setGiftMessage: (id, message) => {
        set((state) => ({
          items: state.items.map((i) => (i.id === id ? { ...i, giftMessage: message } : i)),
        }));
      },

      applyCoupon: (coupon) => set({ coupon }),
      removeCoupon: () => set({ coupon: null }),
      clearCart: () => set({ items: [], coupon: null }),

      getSubtotal: () => {
        return get().items.reduce((sum, item) => sum + item.price * item.quantity, 0);
      },

      getDiscount: () => {
        const subtotal = get().getSubtotal();
        const coupon = get().coupon;
        if (!coupon) return 0;
        if (coupon.discountPercentage) {
          return Math.round((subtotal * coupon.discountPercentage) / 100);
        }
        return Math.min(coupon.discountPaise, subtotal);
      },

      getShippingFee: () => {
        const subtotal = get().getSubtotal();
        const coupon = get().coupon;
        return calculateShippingFeePaise({
          subtotalPaise: subtotal,
          hasFreeShippingCoupon: Boolean(coupon?.freeShipping),
        });
      },

      getTotal: () => {
        const subtotal = get().getSubtotal();
        if (subtotal === 0) return 0;
        const discount = get().getDiscount();
        const shipping = get().getShippingFee();
        return Math.max(0, subtotal - discount + shipping);
      },

      getItemCount: () => {
        return get().items.reduce((count, item) => count + item.quantity, 0);
      },
    }),
    {
      name: "purl-and-petal-cart",
      partialize: (state) => ({ items: state.items, coupon: state.coupon }),
    }
  )
);

