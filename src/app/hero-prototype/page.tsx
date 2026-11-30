import { prisma } from "@/lib/prisma";
import { WoolBallHero } from "@/components/home/WoolBallHero";
import { PreRenderedWoolBallHero } from "@/components/home/PreRenderedWoolBallHero";
import { LottieVectorWoolBallHero } from "@/components/home/LottieVectorWoolBallHero";
import { ProductCatalogue } from "@/components/catalogue/ProductCatalogue";

export const revalidate = 0;

export default async function HeroPrototypePage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  const { mode = "prerendered" } = await searchParams;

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
      {mode === "canvas" ? (
        <WoolBallHero />
      ) : mode === "lottie" ? (
        <LottieVectorWoolBallHero />
      ) : (
        <PreRenderedWoolBallHero />
      )}
      <ProductCatalogue initialProducts={products as any} initialCategories={categories} />
    </div>
  );
}
