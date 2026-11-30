"use client";

import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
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
    <div className="mb-8">
      {/* Header with Title and Scroll Controls */}
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-brand-border gap-4">
        <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl text-charcoal font-normal tracking-tight">
          Bestselling Creations
        </h2>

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

