import { prisma } from "@/lib/prisma";
import { WoolBallHero } from "@/components/home/WoolBallHero";
import { ProductCatalogue } from "@/components/catalogue/ProductCatalogue";

export const revalidate = 0;

export default async function HomePage() {
  const products = await prisma.product.findMany({
    where: { isArchived: false },
    orderBy: [{ isBestseller: "desc" }, { isNew: "desc" }, { createdAt: "desc" }],
    include: {
      category: true,
      images: { orderBy: { displayOrder: "asc" } },
      variants: { orderBy: { createdAt: "asc" } },
    },
  });

  return (
    <div className="min-h-screen bg-cream">
      {/* Signature 3D Wool Ball Hero with GSAP ScrollTrigger Scrub */}
      <WoolBallHero />

      {/* The Product Catalogue Section (Immediately Accessible) */}
      <ProductCatalogue initialProducts={products as any} />
    </div>
  );
}
