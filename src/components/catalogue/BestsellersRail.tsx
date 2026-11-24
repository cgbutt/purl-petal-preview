"use client";

import { useRef } from "react";
import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { ProductCard, ProductData } from "./ProductCard";

interface BestsellersRailProps {
  products: ProductData[];
}

export function BestsellersRail({ products }: BestsellersRailProps) {
  const railRef = useRef<HTMLDivElement>(null);
  const bestsellers = products.filter((p) => p.isBestseller);

  if (bestsellers.length === 0) return null;

  const scroll = (direction: "left" | "right") => {
    if (!railRef.current) return;
    const scrollAmount = direction === "left" ? -320 : 320;
    railRef.current.scrollBy({ left: scrollAmount, behavior: "smooth" });
  };

  return (
    <div className="mb-14 pt-2">
      {/* Header with Title and Scroll Controls */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 pb-4 border-b border-brand-border gap-4">
        <div>
          <div className="flex items-center space-x-2 text-[11px] uppercase tracking-[0.22em] text-brand-red font-medium mb-1.5 font-sans">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Curated Icons &bull; High Demand</span>
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl text-charcoal font-normal tracking-tight">
            Bestselling Creations
          </h2>
          <p className="text-xs sm:text-sm text-charcoal-muted font-sans font-light mt-1">
            Our most cherished hand-hooked bouquets and heirloom plushies, loved by patrons across India.
          </p>
        </div>

        {/* Navigation Scroll Chevrons */}
        <div className="flex items-center space-x-2 shrink-0">
          <button
            type="button"
            onClick={() => scroll("left")}
            className="w-9 h-9 rounded-full border border-brand-border hover:border-charcoal hover:bg-charcoal hover:text-cream transition-all flex items-center justify-center text-charcoal active:scale-95"
            aria-label="Scroll bestsellers left"
          >
            <ChevronLeft className="w-4 h-4 stroke-[1.5]" />
          </button>
          <button
            type="button"
            onClick={() => scroll("right")}
            className="w-9 h-9 rounded-full border border-brand-border hover:border-charcoal hover:bg-charcoal hover:text-cream transition-all flex items-center justify-center text-charcoal active:scale-95"
            aria-label="Scroll bestsellers right"
          >
            <ChevronRight className="w-4 h-4 stroke-[1.5]" />
          </button>
        </div>
      </div>

      {/* Horizontal Scrolling Track */}
      <div
        ref={railRef}
        className="flex space-x-6 overflow-x-auto pb-4 scrollbar-none snap-x snap-mandatory scroll-smooth -mx-4 px-4 sm:mx-0 sm:px-0"
      >
        {bestsellers.map((product, idx) => (
          <div key={product.id} className="w-64 sm:w-72 shrink-0 snap-start">
            <ProductCard product={product} index={idx} />
          </div>
        ))}
      </div>
    </div>
  );
}

