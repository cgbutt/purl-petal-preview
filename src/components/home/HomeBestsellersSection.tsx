import Link from "next/link";
import { ProductCard, ProductData } from "@/components/catalogue/ProductCard";

interface HomeBestsellersSectionProps {
  products: ProductData[];
}

export function HomeBestsellersSection({ products }: HomeBestsellersSectionProps) {
  const bestsellers = products.filter((p) => p.isBestseller).slice(0, 3);
  const displayProducts = bestsellers.length > 0 ? bestsellers : products.slice(0, 3);

  if (displayProducts.length === 0) return null;

  return (
    <section
      id="catalogue-section"
      className="bg-cream min-h-[200svh] sm:min-h-[100svh] lg:h-[100svh] pt-[96px] sm:pt-[120px] pb-[48px] sm:pb-[72px] flex items-start"
    >
      <div className="wrap w-full space-y-6 sm:space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-[42px] text-charcoal tracking-tight leading-tight">
            Bestselling Crochet Bouquets &amp; Plushies
          </h2>
          <Link
            href="/shop"
            className="inline-flex items-center min-h-[44px] sm:min-h-0 text-[15px] font-sans font-medium text-brand-red hover:text-brand-red-hover underline underline-offset-4 transition-colors"
          >
            See all creations
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {displayProducts.map((product, idx) => (
            <ProductCard key={product.id} product={product} index={idx} />
          ))}
        </div>
      </div>
    </section>
  );
}
