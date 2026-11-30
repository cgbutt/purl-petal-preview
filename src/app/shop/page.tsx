import { prisma } from "@/lib/prisma";
import { ProductCatalogue } from "@/components/catalogue/ProductCatalogue";

export const revalidate = 0;

interface ShopPageProps {
  searchParams: Promise<{ category?: string; filter?: string }>;
}

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const params = await searchParams;
  const categoryParam = params.category || "all";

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
    <div className="min-h-screen bg-cream py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-6">
        <span className="text-[11px] uppercase tracking-[0.2em] font-sans text-brand-red font-medium">
          The Full Atelier
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl text-charcoal mt-1">
          Handmade Crochet Creations
        </h1>
        <p className="text-xs sm:text-sm text-charcoal-muted font-sans font-light max-w-xl mt-2 leading-relaxed">
          Explore botanical floral arrangements, adorable amigurumi companions, bag charms, and holiday keepsakes lovingly made with combed cotton yarn.
        </p>
      </div>

      <ProductCatalogue
        initialProducts={products as any}
        initialCategory={categoryParam}
        initialCategories={categories}
      />
    </div>
  );
}

