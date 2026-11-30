import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { ProductDetailView } from "@/components/product/ProductDetailView";
import { ProductCard } from "@/components/catalogue/ProductCard";
import { isAuthenticatedAdmin } from "@/lib/admin-auth";
import { ChevronRight } from "lucide-react";
import type { Metadata } from "next";

export const revalidate = 0;

interface ProductPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ preview?: string }>;
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await prisma.product.findUnique({
    where: { slug },
    include: { images: true },
  });

  if (!product) return { title: "Piece Not Found — purl & petal" };

  return {
    title: `${product.title} — purl & petal`,
    description: product.shortDescription || product.description.slice(0, 160),
    openGraph: {
      title: product.title,
      description: product.shortDescription || product.description.slice(0, 160),
      images: product.images[0] ? [product.images[0].url] : [],
    },
  };
}

export default async function ProductPage({ params, searchParams }: ProductPageProps) {
  const { slug } = await params;
  const { preview } = await searchParams;

  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      category: true,
      images: { orderBy: { displayOrder: "asc" } },
      variants: { orderBy: { createdAt: "asc" } },
    },
  });

  if (!product) {
    notFound();
  }

  const isPreviewBanner = product.isArchived || !product.isPublished;
  if (isPreviewBanner) {
    const canPreview = preview === "1" && (await isAuthenticatedAdmin());
    if (!canPreview) {
      notFound();
    }
  }

  // Fetch related products in same category (or other bestsellers)
  const relatedProducts = await prisma.product.findMany({
    where: {
      id: { not: product.id },
      isArchived: false,
      isPublished: true,
      categoryId: product.categoryId,
    },
    take: 3,
    include: {
      category: true,
      images: { orderBy: { displayOrder: "asc" } },
      variants: { orderBy: { createdAt: "asc" } },
    },
  });

  // If fewer than 3, backfill with general bestsellers
  let displayRelated = relatedProducts;
  if (relatedProducts.length < 3) {
    const additional = await prisma.product.findMany({
      where: {
        id: { notIn: [product.id, ...relatedProducts.map((p) => p.id)] },
        isArchived: false,
        isPublished: true,
      },
      take: 3 - relatedProducts.length,
      include: {
        category: true,
        images: { orderBy: { displayOrder: "asc" } },
        variants: { orderBy: { createdAt: "asc" } },
      },
    });
    displayRelated = [...relatedProducts, ...additional];
  }

  return (
    <div className="min-h-screen bg-cream py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {isPreviewBanner && (
          <div className="mb-6 px-4 py-2.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 text-xs flex items-center justify-between gap-2">
            <span>
              <strong>Admin Preview:</strong> This creation is currently{" "}
              {product.isArchived ? "Archived" : "Unpublished (Draft)"} and hidden from shoppers.
            </span>
            <Link
              href={`/admin/products/${product.id}`}
              className="underline font-medium shrink-0 hover:text-brand-red"
            >
              Back to Editor
            </Link>
          </div>
        )}
        {/* Breadcrumb Navigation */}
        <nav className="flex items-center space-x-2 text-xs font-sans uppercase tracking-[0.15em] text-charcoal-muted mb-8">
          <Link href="/" className="hover:text-brand-red transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3 h-3 text-charcoal-light" />
          <Link href="/shop" className="hover:text-brand-red transition-colors">
            Shop
          </Link>
          <ChevronRight className="w-3 h-3 text-charcoal-light" />
          <Link
            href={`/shop?category=${product.category.slug}`}
            className="hover:text-brand-red transition-colors"
          >
            {product.category.name}
          </Link>
          <ChevronRight className="w-3 h-3 text-charcoal-light" />
          <span className="text-charcoal truncate max-w-[200px]">{product.title}</span>
        </nav>

        {/* Product Detail Main View */}
        <ProductDetailView product={product as any} />

        {/* Related Creations Section */}
        {displayRelated.length > 0 && (
          <section className="mt-28 pt-16 border-t border-brand-border">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-2">
              <div>
                <span className="text-[11px] uppercase tracking-[0.2em] text-brand-red font-sans font-medium">
                  Curated Pairings
                </span>
                <h2 className="font-serif text-2xl sm:text-3xl text-charcoal mt-1">
                  You May Also Cherish
                </h2>
              </div>
              <Link
                href="/shop"
                className="text-xs uppercase tracking-[0.1em] text-charcoal-muted hover:text-brand-red font-sans transition-colors"
              >
                View Complete Atelier &rarr;
              </Link>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-6 sm:gap-8">
              {displayRelated.map((rel, idx) => (
                <ProductCard key={rel.id} product={rel as any} index={idx} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

