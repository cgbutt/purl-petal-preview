"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus, Check } from "lucide-react";
import { formatINR } from "@/lib/utils";
import { useCartStore } from "@/lib/cart-store";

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

export function ProductCard({ product }: ProductCardProps) {
  const selectedVariant = product.variants?.[0] || null;
  const [addedRecently, setAddedRecently] = useState(false);

  const addItem = useCartStore((s) => s.addItem);

  const primaryImage = product.images?.[0]?.url || "/products/forever-rose-bouquet.svg";

  const availableStock = selectedVariant
    ? Math.max(0, selectedVariant.stock - (selectedVariant.reservedStock || 0))
    : 0;
  const isSoldOut = !product.isMadeToOrder && availableStock <= 0;
  const unitPrice = product.pricePaise + (selectedVariant?.priceAdjustmentPaise || 0);

  const handleQuickAdd = () => {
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

  return (
    <article className="nani-card group flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5">
      <div>
        {/* Product Image Frame (no text overlays) */}
        <Link
          href={`/product/${product.slug}`}
          className="block relative aspect-[4/3] sm:aspect-square w-full bg-brand-neutral rounded-none overflow-hidden border border-brand-border/70 transition-shadow duration-300 "
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={primaryImage}
            alt={product.title}
            width={800}
            height={800}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        </Link>

        {/* Metadata & Title */}
        <div className="pt-3 space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] font-sans text-charcoal-muted">
            <span>{product.category?.name}</span>
            {product.isBestseller ? (
              <span className="font-medium text-brand-red">Bestseller</span>
            ) : product.isMadeToOrder ? (
              <span>Made to order</span>
            ) : null}
          </div>

          <Link
            href={`/product/${product.slug}`}
            scroll={true}
            className="font-sans font-bold text-[17px] leading-snug text-charcoal hover:text-brand-red transition-colors min-h-[44px] sm:min-h-0 inline-flex items-center w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red rounded"
          >
            <span className="break-words min-w-0">{product.title}</span>
          </Link>
        </div>
      </div>

      {/* Price, Color Indicators & Action */}
      <div className="pt-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="font-sans text-[16px] font-semibold text-charcoal">
              {formatINR(product.pricePaise)}
            </span>
            {product.compareAtPricePaise && product.compareAtPricePaise > product.pricePaise && (
              <span className="font-sans text-[14px] text-charcoal-light line-through">
                {formatINR(product.compareAtPricePaise)}
              </span>
            )}
          </div>

          {product.variants && product.variants.length > 1 && (
            <div className="flex items-center gap-1.5" aria-label={`${product.variants.length} shades available`}>
              {product.variants.slice(0, 4).map((variant) => (
                <span
                  key={variant.id}
                  title={variant.name}
                  className="w-3 h-3 rounded-full border border-brand-border inline-block"
                  style={{
                    backgroundColor: variant.value?.startsWith("#") ? variant.value : "#B51F2A",
                  }}
                />
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleQuickAdd}
          disabled={addedRecently || isSoldOut}
          className={`w-full h-[44px] px-2 rounded-none text-[15px] font-sans font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
            isSoldOut
              ? "bg-brand-neutral text-charcoal-muted border border-brand-border cursor-not-allowed"
              : addedRecently
              ? "bg-green-800 text-cream"
              : "border border-charcoal text-charcoal hover:bg-charcoal hover:text-cream"
          }`}
        >
          {isSoldOut ? (
            <span>Sold out</span>
          ) : addedRecently ? (
            <>
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>Added to bag</span>
            </>
          ) : (
            <>
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Add to bag</span>
            </>
          )}
        </button>
      </div>
    </article>
  );
}
