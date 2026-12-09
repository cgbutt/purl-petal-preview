import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { ArrowRight } from "lucide-react";

export const revalidate = 0;

export default async function CollectionsPage() {
  const categories = await prisma.category.findMany({
    orderBy: { displayOrder: "asc" },
    include: {
      products: {
        where: { isArchived: false, isPublished: true },
        take: 1,
        include: { images: { orderBy: { displayOrder: "asc" } } },
      },
    },
  });

  return (
    <div className="min-h-screen bg-cream pt-[96px] sm:pt-[120px] pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-12">
          <span className="text-[11px] uppercase tracking-[0.2em] font-sans text-brand-red font-medium">
            Curated Lines
          </span>
          <h1 className="font-serif text-3xl sm:text-5xl text-charcoal mt-2">
            The Atelier Collections
          </h1>
          <p className="text-xs sm:text-sm text-charcoal-muted font-sans font-light mt-2 leading-relaxed">
            Organized by botanical purpose, companion silhouettes, and seasonal celebrations.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {categories.map((cat) => {
            const previewProduct = cat.products[0];
            const previewImg =
              previewProduct?.images[0]?.url || "/products/forever-rose-bouquet.svg";

            return (
              <Link
                key={cat.id}
                href={`/shop?category=${cat.slug}`}
                className="group block bg-white rounded-2xl border border-brand-border overflow-hidden transition-all duration-300 hover:shadow-card"
              >
                <div className="relative aspect-4/3 w-full bg-brand-neutral overflow-hidden">
                  <Image
                    src={previewImg}
                    alt={cat.name}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-6">
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-2xl text-charcoal group-hover:text-brand-red transition-colors">
                      {cat.name}
                    </h3>
                    <ArrowRight className="w-4 h-4 text-charcoal-light group-hover:text-brand-red transition-transform group-hover:translate-x-1" />
                  </div>
                  <p className="text-xs text-charcoal-muted font-sans font-light mt-2 leading-relaxed">
                    {cat.description || "Discover handcrafted creations in this collection."}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

