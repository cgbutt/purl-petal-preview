import { prisma } from "@/lib/prisma";
import { ProductCatalogue } from "@/components/catalogue/ProductCatalogue";
import { Search } from "lucide-react";

export const revalidate = 0;

interface SearchPageProps {
  searchParams: Promise<{ q?: string; category?: string }>;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const { q = "", category = "all" } = await searchParams;

  const [products, categories] = await Promise.all([
    prisma.product.findMany({
      where: { isArchived: false, isPublished: true },
      orderBy: [
        { isFeatured: "desc" },
        { isBestseller: "desc" },
        { isNew: "desc" },
        { createdAt: "desc" },
      ],
      include: {
        category: true,
        images: { orderBy: { displayOrder: "asc" } },
        variants: { orderBy: { createdAt: "asc" } },
      },
    }),
    prisma.category.findMany({ orderBy: { displayOrder: "asc" } }),
  ]);

  return (
    <div className="min-h-screen bg-cream pt-[96px] sm:pt-[120px] pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-6">
        <span className="text-[11px] uppercase tracking-[0.2em] font-sans text-brand-red font-medium">
          Search the Atelier
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl text-charcoal mt-1">
          {q ? `Search results for "${q}"` : "Search Creations"}
        </h1>
        <p className="text-xs text-charcoal-muted font-sans font-light mt-1">
          Explore handcrafted crochet bouquets, single stems, and amigurumi plushies.
        </p>
      </div>

      <ProductCatalogue
        initialProducts={products as any}
        initialCategory={category}
        initialCategories={categories}
      />
    </div>
  );
}

