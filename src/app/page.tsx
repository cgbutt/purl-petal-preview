import { prisma } from "@/lib/prisma";
import { PreRenderedWoolBallHero } from "@/components/home/PreRenderedWoolBallHero";
import { ProductCatalogue } from "@/components/catalogue/ProductCatalogue";

export const revalidate = 0;

export default async function HomePage() {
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
    <div className="min-h-screen bg-cream">
      {/* Signature Pre-Rendered Wool Ball Hero with GSAP ScrollTrigger Scrub */}
      <PreRenderedWoolBallHero />

      {/* The Product Catalogue Section (Immediately Accessible) */}
      <ProductCatalogue initialProducts={products as any} initialCategories={categories} />
    </div>
  );
}
