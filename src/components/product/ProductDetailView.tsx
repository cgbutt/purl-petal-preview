"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Heart,
  Plus,
  Minus,
  ShoppingBag,
  Sparkles,
  ChevronDown,
  Share2,
  Clock,
  Truck,
} from "lucide-react";
import { formatINR } from "@/lib/utils";
import { useCartStore } from "@/lib/cart-store";
import { useWishlistStore } from "@/lib/wishlist-store";

interface Variant {
  id: string;
  name: string;
  type: string;
  value: string;
  priceAdjustmentPaise?: number;
  stock: number;
  reservedStock?: number;
  isAvailable: boolean;
}

interface ProductDetailProps {
  product: {
    id: string;
    title: string;
    slug: string;
    pricePaise: number;
    compareAtPricePaise?: number | null;
    shortDescription?: string | null;
    description: string;
    materials: string;
    careInstructions: string;
    isBestseller: boolean;
    isNew: boolean;
    isMadeToOrder: boolean;
    productionDays: number;
    category: { id: string; name: string; slug: string };
    images: { id: string; url: string; altText: string }[];
    variants: Variant[];
  };
}

export function ProductDetailView({ product }: ProductDetailProps) {
  const router = useRouter();
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState<Variant>(
    product.variants[0] || null
  );
  const [quantity, setQuantity] = useState(1);
  const [giftMessage, setGiftMessage] = useState("");
  const [showGiftMessageInput, setShowGiftMessageInput] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const [accordionOpen, setAccordionOpen] = useState<{
    materials: boolean;
    care: boolean;
    shipping: boolean;
  }>({
    materials: true,
    care: false,
    shipping: false,
  });

  const addItem = useCartStore((s) => s.addItem);
  const toggleWishlist = useWishlistStore((s) => s.toggleItem);
  const isWishlisted = useWishlistStore((s) => s.hasItem(product.id));

  const allImages = product.images.length > 0
    ? product.images
    : [{ id: "fallback", url: "/products/forever-rose-bouquet.svg", altText: product.title }];

  const currentImage = allImages[selectedImageIndex] || allImages[0];
  const isPreviewMode =
    typeof window !== "undefined" && Boolean((window as any).__PURL_PREVIEW_MODE__);

  const variantAvailableStock = selectedVariant
    ? Math.max(0, selectedVariant.stock - (selectedVariant.reservedStock || 0))
    : 0;

  const isOutOfStock = product.isMadeToOrder
    ? selectedVariant
      ? !selectedVariant.isAvailable
      : false
    : selectedVariant
    ? !selectedVariant.isAvailable || variantAvailableStock <= 0
    : true;

  const maxStock = product.isMadeToOrder ? 10 : Math.max(0, variantAvailableStock);
  const unitPricePaise = Math.max(
    100,
    product.pricePaise + (selectedVariant?.priceAdjustmentPaise || 0)
  );

  const handleAddToBag = () => {
    if (isOutOfStock) return;
    addItem({
      productId: product.id,
      variantId: selectedVariant?.id || null,
      title: product.title,
      variantName: selectedVariant?.name || null,
      price: unitPricePaise,
      image: currentImage.url,
      quantity,
      maxStock: product.isMadeToOrder ? 10 : maxStock,
      isMadeToOrder: product.isMadeToOrder,
      productionDays: product.isMadeToOrder ? product.productionDays || 3 : 0,
      giftMessage: giftMessage.trim() || null,
    });
  };

  const handleBuyNow = () => {
    if (isOutOfStock || isPreviewMode) return;
    handleAddToBag();
    router.push("/checkout");
  };

  const handleShare = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
      <div className="lg:col-span-7 space-y-4">
        <div className="relative aspect-square w-full bg-brand-neutral rounded-[20px] overflow-hidden border border-brand-border/70 shadow-sm group">
          <Image
            src={currentImage.url}
            alt={currentImage.altText || product.title}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 60vw"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />

          <div className="absolute top-4 left-4 flex flex-col gap-2 z-10 pointer-events-none">
            {product.isBestseller && (
              <span className="px-3 py-1 text-[11px] uppercase tracking-wider font-sans font-medium bg-brand-red text-cream rounded-full shadow-sm">
                Bestseller
              </span>
            )}
            {product.isNew && !product.isBestseller && (
              <span className="px-3 py-1 text-[11px] uppercase tracking-wider font-sans font-medium bg-charcoal text-cream rounded-full shadow-sm">
                New Arrival
              </span>
            )}
            {product.isMadeToOrder ? (
              <span className="px-3 py-1 text-[11px] uppercase tracking-wider font-sans font-normal bg-cream/90 backdrop-blur-xs text-charcoal border border-brand-border rounded-full shadow-sm">
                Made to Order ({product.productionDays || 3}d craft)
              </span>
            ) : (
              <span className="px-3 py-1 text-[11px] uppercase tracking-wider font-sans font-normal bg-emerald-50/95 text-emerald-900 border border-emerald-200 rounded-full shadow-sm">
                Ready to Ship
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => toggleWishlist(product.id)}
            className={`absolute top-4 right-4 p-3 rounded-full transition-all duration-200 z-10 ${
              isWishlisted
                ? "bg-cream text-brand-red shadow-md scale-105"
                : "bg-cream/80 backdrop-blur-xs text-charcoal hover:text-brand-red shadow-sm"
            }`}
            aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
          >
            <Heart
              className={`w-5 h-5 transition-transform ${
                isWishlisted ? "fill-brand-red text-brand-red" : ""
              }`}
            />
          </button>
        </div>

        {allImages.length > 1 && (
          <div className="flex items-center space-x-3 overflow-x-auto pb-2">
            {allImages.map((img, idx) => (
              <button
                key={img.id}
                type="button"
                onClick={() => setSelectedImageIndex(idx)}
                className={`relative w-20 h-20 rounded-lg overflow-hidden bg-brand-neutral border-2 transition-all ${
                  selectedImageIndex === idx
                    ? "border-brand-red ring-2 ring-brand-red/20 scale-105"
                    : "border-brand-border hover:border-charcoal/50"
                }`}
              >
                <Image src={img.url} alt={img.altText} fill sizes="80px" className="object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="lg:col-span-5 flex flex-col justify-between space-y-8">
        <div>
          <div className="flex items-center justify-between text-xs font-sans uppercase tracking-[0.15em] text-charcoal-muted">
            <span>{product.category?.name}</span>
            <button
              type="button"
              onClick={handleShare}
              className="flex items-center space-x-1 hover:text-brand-red transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{copiedLink ? "Link Copied!" : "Share"}</span>
            </button>
          </div>

          <h1 className="font-serif text-3xl sm:text-4xl text-charcoal font-normal mt-2 leading-tight">
            {product.title}
          </h1>

          <div className="mt-3 flex items-baseline space-x-3">
            <span className="font-sans text-2xl font-semibold text-charcoal">
              {formatINR(unitPricePaise)}
            </span>
            {product.compareAtPricePaise && product.compareAtPricePaise > unitPricePaise && (
              <span className="font-sans text-sm text-charcoal-light line-through">
                {formatINR(product.compareAtPricePaise)}
              </span>
            )}
            <span className="text-xs text-charcoal-muted font-sans font-light">
              Inclusive of all taxes
            </span>
          </div>

          {product.shortDescription && (
            <p className="mt-4 text-xs sm:text-sm text-charcoal-muted font-sans font-light leading-relaxed">
              {product.shortDescription}
            </p>
          )}

          {/* Clear Separation: Studio Lead Time vs Courier Transit Time */}
          <div className="mt-6 p-3.5 bg-brand-neutral/50 border border-brand-border rounded-lg space-y-2 text-xs text-charcoal">
            <div className="flex items-start space-x-2.5">
              <Clock className="w-4 h-4 text-brand-red shrink-0 mt-0.5" />
              <div>
                {product.isMadeToOrder ? (
                  <p>
                    <strong className="font-medium">Made to Order — Handcrafting Lead Time:</strong>{" "}
                    Crafted in {product.productionDays || 3} business days after confirmed payment.
                  </p>
                ) : (
                  <p>
                    <strong className="font-medium text-green-800">Ready to Ship:</strong> In shelf stock &bull; Studio dispatch within 1–2 business days.
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-start space-x-2.5 text-charcoal-muted">
              <Truck className="w-4 h-4 text-charcoal-light shrink-0 mt-0.5" />
              <p>
                <strong className="text-charcoal font-medium">Courier Transit:</strong> 2–5 business days across India after dispatch.
              </p>
            </div>
          </div>

          {product.variants && product.variants.length > 0 && (
            <div className="mt-8 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="uppercase tracking-wider font-semibold text-charcoal font-sans">
                  Select {product.variants[0]?.type || "Option"}:{" "}
                  <span className="font-normal text-charcoal-muted">{selectedVariant?.name}</span>
                </span>
                <span className="text-[11px] text-charcoal-light">
                  {product.isMadeToOrder
                    ? selectedVariant?.isAvailable
                      ? "Crafted to order"
                      : "Unavailable"
                    : isOutOfStock
                    ? "Sold Out"
                    : `${variantAvailableStock} available`}
                </span>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {product.variants.map((v) => {
                  const isSelected = selectedVariant?.id === v.id;
                  const isColor = v.value?.startsWith("#");
                  const vAvail = Math.max(0, v.stock - (v.reservedStock || 0));
                  const vDisabled = product.isMadeToOrder ? !v.isAvailable : !v.isAvailable || vAvail <= 0;

                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        setSelectedVariant(v);
                        setQuantity(1);
                      }}
                      disabled={vDisabled}
                      className={`flex items-center space-x-2 px-3.5 py-2 rounded-md border text-xs font-sans transition-all ${
                        isSelected
                          ? "border-charcoal bg-white ring-1 ring-charcoal font-medium text-charcoal shadow-xs"
                          : vDisabled
                          ? "opacity-40 cursor-not-allowed border-brand-border line-through"
                          : "border-brand-border hover:border-charcoal text-charcoal bg-transparent"
                      }`}
                    >
                      {isColor && (
                        <span
                          className="w-3 h-3 rounded-full border border-black/15 shrink-0"
                          style={{ backgroundColor: v.value }}
                        />
                      )}
                      <span>{v.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-8 space-y-4">
            <div className="flex items-center space-x-4">
              <div className="flex items-center border border-brand-border rounded-md bg-white">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1 || isOutOfStock}
                  className="p-3 text-charcoal hover:bg-brand-neutral transition-colors disabled:opacity-40"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="px-4 text-xs font-sans font-semibold text-charcoal">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(maxStock, q + 1))}
                  disabled={quantity >= maxStock || isOutOfStock}
                  className="p-3 text-charcoal hover:bg-brand-neutral transition-colors disabled:opacity-40"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAddToBag}
                disabled={isOutOfStock}
                className="flex-1 py-3.5 px-6 bg-charcoal hover:bg-brand-red text-cream text-xs uppercase tracking-[0.15em] font-sans font-medium flex items-center justify-center space-x-2 rounded-md transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{isOutOfStock ? "Sold Out" : "Add to Bag"}</span>
              </button>
            </div>

            {!isPreviewMode ? (
              <button
                type="button"
                onClick={handleBuyNow}
                disabled={isOutOfStock}
                className="w-full py-3.5 px-6 bg-brand-red hover:bg-brand-red-hover text-cream text-xs uppercase tracking-[0.15em] font-sans font-medium rounded-md transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Buy It Now &bull; {formatINR(unitPricePaise * quantity)}
              </button>
            ) : (
              <div className="w-full py-2.5 px-4 bg-brand-neutral border border-brand-border rounded-md text-center text-[11px] text-charcoal-muted">
                Preview Mode — Checkout &amp; payments disabled on GitHub Pages
              </div>
            )}
          </div>

          <div className="mt-6 pt-6 border-t border-brand-border">
            {!showGiftMessageInput ? (
              <button
                type="button"
                onClick={() => setShowGiftMessageInput(true)}
                className="text-xs text-charcoal-muted hover:text-brand-red flex items-center space-x-2 font-sans"
              >
                <Sparkles className="w-3.5 h-3.5 text-brand-red" />
                <span className="underline">Add a complimentary handwritten gift message card</span>
              </button>
            ) : (
              <div className="space-y-2 bg-brand-neutral/30 p-3.5 rounded-lg border border-brand-border">
                <div className="flex items-center justify-between text-xs text-charcoal font-sans">
                  <span className="font-medium flex items-center space-x-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-brand-red" />
                    <span>Personalized Gift Card Message</span>
                  </span>
                  <span className="text-[11px] text-charcoal-light">{giftMessage.length}/150</span>
                </div>
                <textarea
                  rows={3}
                  maxLength={150}
                  value={giftMessage}
                  onChange={(e) => setGiftMessage(e.target.value)}
                  placeholder="Write your personal message to be handwritten on our kraft botanical card..."
                  className="w-full text-xs font-serif p-2.5 bg-white border border-brand-border rounded-md focus:outline-none focus:border-charcoal resize-none"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setShowGiftMessageInput(false)}
                    className="text-[11px] text-charcoal-muted hover:text-brand-red underline"
                  >
                    Hide card message
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="mt-8 border-t border-brand-border divide-y divide-brand-border text-xs font-sans">
            <div className="py-4">
              <p className="text-sm font-medium tracking-wide text-charcoal font-serif mb-2">
                The Artisan Note
              </p>
              <p className="text-xs text-charcoal-muted font-sans font-light leading-relaxed">
                {product.description}
              </p>
            </div>

            <div className="py-3">
              <button
                type="button"
                onClick={() =>
                  setAccordionOpen((prev) => ({ ...prev, materials: !prev.materials }))
                }
                className="w-full flex items-center justify-between text-left font-sans uppercase tracking-wider text-charcoal font-medium"
              >
                <span>Materials &amp; Composition</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-200 ${
                    accordionOpen.materials ? "rotate-180" : ""
                  }`}
                />
              </button>
              {accordionOpen.materials && (
                <div className="mt-2 text-charcoal-muted leading-relaxed font-light">
                  {product.materials}
                </div>
              )}
            </div>

            <div className="py-3">
              <button
                type="button"
                onClick={() => setAccordionOpen((prev) => ({ ...prev, care: !prev.care }))}
                className="w-full flex items-center justify-between text-left font-sans uppercase tracking-wider text-charcoal font-medium"
              >
                <span>Yarn Care &amp; Longevity</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-200 ${
                    accordionOpen.care ? "rotate-180" : ""
                  }`}
                />
              </button>
              {accordionOpen.care && (
                <div className="mt-2 text-charcoal-muted leading-relaxed font-light">
                  {product.careInstructions}
                </div>
              )}
            </div>

            <div className="py-3">
              <button
                type="button"
                onClick={() =>
                  setAccordionOpen((prev) => ({ ...prev, shipping: !prev.shipping }))
                }
                className="w-full flex items-center justify-between text-left font-sans uppercase tracking-wider text-charcoal font-medium"
              >
                <span>Domestic Shipping &amp; Packaging</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-200 ${
                    accordionOpen.shipping ? "rotate-180" : ""
                  }`}
                />
              </button>
              {accordionOpen.shipping && (
                <div className="mt-2 text-charcoal-muted leading-relaxed font-light space-y-1.5">
                  <p>
                    Packed with archival tissue paper and durable corrugated boxes. Ready-to-ship orders leave within 1–2 business days; made-to-order pieces craft in {product.productionDays || 3} business days first.
                  </p>
                  <p className="text-brand-red font-medium">
                    Complimentary domestic shipping automatically applied on orders above ₹999.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
