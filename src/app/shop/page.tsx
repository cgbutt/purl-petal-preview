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
    <div className="min-h-screen bg-cream pt-[96px] sm:pt-[120px] pb-16">
      <div className="wrap mb-8 nani-shop-heading">
        <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-charcoal mt-1">
          Shop the dukaan
        </h1>
        <p className="text-[16px] text-charcoal-muted font-sans max-w-2xl mt-2 leading-relaxed">
          Crochet bouquets, dolls, charms and little things for home.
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

