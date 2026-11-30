"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Heart, Plus, Check } from "lucide-react";
import { formatINR } from "@/lib/utils";
import { useCartStore } from "@/lib/cart-store";
import { useWishlistStore } from "@/lib/wishlist-store";

export interface ProductVariantData {
  id: string;
  name: string;
  type: string;
  value: string;
  priceAdjustmentPaise?: number;
  stock: number;
  reservedStock?: number;
  isAvailable?: boolean;
}

export interface ProductData {
  id: string;
  title: string;
  slug: string;
  pricePaise: number;
  compareAtPricePaise?: number | null;
  shortDescription?: string | null;
  isBestseller: boolean;
  isNew: boolean;
  isMadeToOrder: boolean;
  productionDays?: number;
  images: { id: string; url: string; altText: string }[];
  category: { id: string; name: string; slug: string };
  variants: ProductVariantData[];
}

interface ProductCardProps {
  product: ProductData;
  index?: number;
}

export function ProductCard({ product, index = 0 }: ProductCardProps) {
  const [selectedVariant, setSelectedVariant] = useState<ProductVariantData | null>(
    product.variants?.[0] || null
  );
  const [addedRecently, setAddedRecently] = useState(false);

  const addItem = useCartStore((s) => s.addItem);
  const toggleWishlist = useWishlistStore((s) => s.toggleItem);
  const isWishlisted = useWishlistStore((s) => s.hasItem(product.id));

  const primaryImage = product.images?.[0]?.url || "/products/forever-rose-bouquet.svg";

  const availableStock = selectedVariant
    ? Math.max(0, selectedVariant.stock - (selectedVariant.reservedStock || 0))
    : 0;
  const isSoldOut = !product.isMadeToOrder && availableStock <= 0;
  const unitPrice = product.pricePaise + (selectedVariant?.priceAdjustmentPaise || 0);

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isSoldOut) return;

    addItem({
      productId: product.id,
      variantId: selectedVariant?.id || null,
      title: product.title,
      variantName: selectedVariant?.name || null,
      price: unitPrice,
      image: primaryImage,
      quantity: 1,
      maxStock: product.isMadeToOrder ? 10 : availableStock,
      isMadeToOrder: product.isMadeToOrder,
      productionDays: product.isMadeToOrder ? product.productionDays || 3 : 0,
    });

    setAddedRecently(true);
    setTimeout(() => setAddedRecently(false), 1600);
  };

  const handleWishlistToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product.id);
  };

  return (
    <div className="group flex flex-col justify-between transition-all duration-300">
      {/* Top Image Area */}
      <div className="relative aspect-square w-full bg-brand-neutral rounded-[16px] overflow-hidden border border-brand-border/60 transition-shadow duration-300 group-hover:shadow-card">
        <Link href={`/product/${product.slug}`} className="block w-full h-full">
          <Image
            src={primaryImage}
            alt={product.title}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            priority={index < 4}
          />
        </Link>

        {/* Status Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 pointer-events-none z-10">
          {product.isBestseller && (
            <span className="px-2.5 py-0.5 text-[10px] uppercase tracking-wider font-sans font-medium bg-brand-red text-cream rounded-full shadow-xs">
              Bestseller
            </span>
          )}
          {product.isNew && !product.isBestseller && (
            <span className="px-2.5 py-0.5 text-[10px] uppercase tracking-wider font-sans font-medium bg-charcoal text-cream rounded-full shadow-xs">
              New
            </span>
          )}
          {product.isMadeToOrder && (
            <span className="px-2.5 py-0.5 text-[10px] uppercase tracking-wider font-sans font-normal bg-cream/90 backdrop-blur-xs text-charcoal border border-brand-border rounded-full shadow-xs">
              Made to Order
            </span>
          )}
        </div>

        {/* Wishlist Button */}
        <button
          type="button"
          onClick={handleWishlistToggle}
          className={`absolute top-3 right-3 p-2 rounded-full transition-all duration-200 z-10 ${
            isWishlisted
              ? "bg-cream text-brand-red shadow-sm scale-110"
              : "bg-cream/80 backdrop-blur-xs text-charcoal hover:text-brand-red opacity-80 group-hover:opacity-100"
          }`}
          aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
        >
          <Heart
            className={`w-4 h-4 transition-transform duration-200 ${
              isWishlisted ? "fill-brand-red text-brand-red" : ""
            }`}
          />
        </button>

        {/* Quick Add Overlay: hover on fine pointer (mouse) + focus-within on Quick Add itself (keyboard Tab), so image taps never retarget */}
        <div className="absolute inset-x-3 bottom-3 z-10 opacity-0 pointer-events-none [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-hover:pointer-events-auto focus-within:opacity-100 focus-within:pointer-events-auto transition-all duration-300 transform translate-y-2 [@media(hover:hover)]:group-hover:translate-y-0 focus-within:translate-y-0">
          <button
            type="button"
            onClick={handleQuickAdd}
            disabled={addedRecently || isSoldOut}
            className={`w-full py-2.5 px-4 rounded-md text-xs uppercase tracking-wider font-sans font-medium flex items-center justify-center space-x-1.5 shadow-md transition-all ${
              isSoldOut
                ? "bg-charcoal/70 text-cream/80 cursor-not-allowed"
                : addedRecently
                ? "bg-green-800 text-cream"
                : "bg-charcoal/90 hover:bg-brand-red text-cream backdrop-blur-xs"
            }`}
          >
            {isSoldOut ? (
              <span>Sold Out</span>
            ) : addedRecently ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Added to Bag</span>
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5" />
                <span>Quick Add</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Product Information */}
      <div className="pt-3.5 pb-2 flex flex-col justify-between flex-1">
        <div>
          {/* Category Pill */}
          <span className="text-[10px] font-sans tracking-[0.15em] uppercase text-charcoal-muted">
            {product.category?.name}
          </span>

          {/* Title */}
          <h3 className="font-serif text-base sm:text-lg text-charcoal hover:text-brand-red transition-colors leading-snug mt-0.5">
            <Link
              href={`/product/${product.slug}`}
              scroll={true}
              className="block line-clamp-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red rounded-xs"
            >
              {product.title}
            </Link>
          </h3>
        </div>

        {/* Price & Swatches Row */}
        <div className="mt-2 flex items-center justify-between">
          <div className="flex items-baseline space-x-2">
            <span className="font-sans text-sm sm:text-base font-semibold text-charcoal">
              {formatINR(product.pricePaise)}
            </span>
            {product.compareAtPricePaise && product.compareAtPricePaise > product.pricePaise && (
              <span className="font-sans text-xs text-charcoal-light line-through">
                {formatINR(product.compareAtPricePaise)}
              </span>
            )}
          </div>

          {/* Colour Swatches (if available) */}
          {product.variants && product.variants.length > 1 && (
            <div className="flex items-center space-x-1">
              {product.variants.slice(0, 4).map((variant) => (
                <button
                  key={variant.id}
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    setSelectedVariant(variant);
                  }}
                  title={variant.name}
                  className={`w-3.5 h-3.5 rounded-full border transition-all ${
                    selectedVariant?.id === variant.id
                      ? "ring-1 ring-charcoal ring-offset-1 scale-110"
                      : "border-brand-border hover:scale-105"
                  }`}
                  style={{
                    backgroundColor: variant.value?.startsWith("#") ? variant.value : "#B51F2A",
                  }}
                  aria-label={`Select ${variant.name}`}
                />
              ))}
              {product.variants.length > 4 && (
                <span className="text-[9px] text-charcoal-light">+{product.variants.length - 4}</span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

