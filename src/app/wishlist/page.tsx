"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Heart, ShoppingBag } from "lucide-react";
import { useWishlistStore } from "@/lib/wishlist-store";
import { ProductCard, ProductData } from "@/components/catalogue/ProductCard";

export default function WishlistPage() {
  const { items, clearWishlist } = useWishlistStore();
  const [mounted, setMounted] = useState(false);
  const [products, setProducts] = useState<ProductData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setMounted(true);
    async function loadWishlistedProducts() {
      try {
        const res = await fetch("/api/products");
        if (res.ok) {
          const data = await res.json();
          const all: ProductData[] = data.products || [];
          setProducts(all);
        }
      } catch (err) {
        console.error("Failed to load products for wishlist", err);
      } finally {
        setLoading(false);
      }
    }
    loadWishlistedProducts();
  }, []);

  if (!mounted) return <div className="min-h-screen bg-cream py-20" />;

  const wishlistedProducts = products.filter((p) => items.includes(p.id));

  return (
    <div className="min-h-screen bg-cream pt-[96px] sm:pt-[120px] pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between pb-8 border-b border-brand-border">
          <div>
            <span className="text-[11px] font-sans uppercase tracking-[0.2em] text-brand-red font-medium">
              Saved Pieces
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl text-charcoal mt-1">Your Wishlist</h1>
          </div>
          {wishlistedProducts.length > 0 && (
            <button
              type="button"
              onClick={clearWishlist}
              className="text-xs uppercase tracking-wider text-charcoal-muted hover:text-brand-red font-sans"
            >
              Clear All
            </button>
          )}
        </div>

        {loading ? (
          <p className="text-xs text-charcoal-muted text-center py-20">Loading your saved creations...</p>
        ) : wishlistedProducts.length === 0 ? (
          <div className="text-center py-24 bg-brand-neutral/30 rounded-2xl border border-brand-border space-y-4 my-8">
            <div className="w-16 h-16 rounded-full bg-brand-neutral flex items-center justify-center mx-auto">
              <Heart className="w-6 h-6 text-charcoal-light stroke-[1.5]" />
            </div>
            <p className="font-serif text-2xl text-charcoal">Your wishlist is empty</p>
            <p className="text-xs text-charcoal-muted max-w-sm mx-auto">
              Tap the heart icon on any crochet bouquet or plushie to save it for later.
            </p>
            <Link
              href="/shop"
              className="inline-block mt-4 px-8 py-3 bg-charcoal text-cream text-xs uppercase tracking-[0.15em] font-sans hover:bg-brand-red transition-colors rounded-sm"
            >
              Discover Creations
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 sm:gap-8">
            {wishlistedProducts.map((p, idx) => (
              <ProductCard key={p.id} product={p} index={idx} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

