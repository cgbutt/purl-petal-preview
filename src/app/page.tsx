import { prisma } from "@/lib/prisma";
import { WoolBallHero } from "@/components/home/WoolBallHero";
import { ProductCatalogue } from "@/components/catalogue/ProductCatalogue";
import Link from "next/link";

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

      {/* Editorial Vignette: Our Philosophy */}
      <section className="border-t border-brand-border py-24 bg-cream">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center space-y-6">
          <span className="text-[11px] uppercase tracking-[0.25em] text-brand-red font-sans font-medium">
            The Purl &amp; Petal Philosophy
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl text-charcoal max-w-2xl mx-auto font-normal leading-snug">
            In a fast-paced world, we choose the deliberate slowness of yarn and hook.
          </h2>
          <p className="text-xs sm:text-sm text-charcoal-muted max-w-xl mx-auto font-sans font-light leading-relaxed">
            Fresh flowers bring immense joy, but their beauty vanishes within days. We created purl &amp; petal so your tokens of affection, graduation blooms, and holiday memories remain as vibrant and tender five years later as they are today.
          </p>
          <div className="pt-4">
            <Link
              href="/about"
              className="inline-block px-8 py-3.5 bg-charcoal text-cream text-xs uppercase tracking-[0.15em] font-sans hover:bg-brand-red transition-colors rounded-sm"
            >
              Read Our Story &rarr;
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
