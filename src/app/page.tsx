import Link from "next/link";
import { ArrowDownRight, ArrowRight, ArrowUpRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ProductCard } from "@/components/catalogue/ProductCard";

export const revalidate = 0;

const categoryTitles: Record<string, string> = {
  bouquets: "Crochet bouquets",
  flowers: "Single stems",
  plushies: "Dolls & plushies",
  accessories: "Charms & accessories",
  seasonal: "Festive décor",
};

export default async function HomePage() {
  const products = await prisma.product.findMany({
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
  });

  const cover = products.find((item) => item.category.slug === "bouquets" && item.images.length)
    ?? products.find((item) => item.images.length);
  const coverImage = cover?.images[0];
  const categories = [...new Map(products.map((item) => [item.category.slug, item.category])).values()]
    .sort((a, b) => a.displayOrder - b.displayOrder);

  return (
    <div className="nani-home">
      <section className="nani-hero" aria-labelledby="home-title">
        <div className="wrap nani-hero-grid" data-enter>
          <div className="nani-intro">
            <p className="nani-kicker">A handmade shop from India</p>
            <h1 id="home-title"><img src="/assets/nani-ki-dukaan.webp" alt="Nani Ki Dukaan" fetchPriority="high" /></h1>
            <p className="nani-deck">Crochet flowers, dolls and little things for home. Made by hand, one stitch at a time.</p>
            <Link className="nani-button" href="/shop">Shop the collection <ArrowUpRight size={20} aria-hidden="true" /></Link>
          </div>
          {cover && coverImage && (
            <Link href={`/product/${cover.slug}`} className="nani-cover">
              <div className="nani-cover-image">
                <img src={coverImage.url} alt={coverImage.altText || cover.title} fetchPriority="high" />
              </div>
              <span className="nani-cover-label">{cover.title}<ArrowDownRight size={19} aria-hidden="true" /></span>
            </Link>
          )}
        </div>
        <div className="nani-ribbon"><div className="wrap"><span lang="hi">ऊन और प्यार</span><span>Flowers · Dolls · Décor</span></div></div>
      </section>

      {categories.length > 0 && (
        <section className="wrap nani-section" aria-labelledby="collections-title">
          <div className="nani-section-heading">
            <h2 id="collections-title">Find your kind of gift</h2>
            <Link className="nani-text-link" href="/shop">Shop all <ArrowRight size={18} aria-hidden="true" /></Link>
          </div>
          <div className="nani-categories">
            {categories.map((category) => {
              const picture = products.find((item) => item.category.id === category.id && item.images.length)?.images[0];
              return (
                <Link key={category.id} className="nani-category" href={`/shop?category=${encodeURIComponent(category.slug)}`}>
                  {picture && <img src={picture.url} alt="" loading="lazy" />}
                  <span>{categoryTitles[category.slug] ?? category.name}<ArrowUpRight size={20} aria-hidden="true" /></span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {products.length > 0 && (
        <section className="nani-shelf" aria-labelledby="shelf-title">
          <div className="wrap nani-section">
            <div className="nani-section-heading"><h2 id="shelf-title">On Nani’s shelf</h2><Link className="nani-text-link" href="/shop">See the full shop <ArrowRight size={18} aria-hidden="true" /></Link></div>
            <div className="nani-products">{products.slice(0, 4).map((product) => <ProductCard key={product.id} product={product} />)}</div>
          </div>
        </section>
      )}

      <section className="nani-story">
        <div className="wrap nani-story-inner">
          <div><p className="nani-kicker">Our story</p><h2>It starts with Nani.</h2></div>
          <div><p>Nani’s handmade gifts are at the heart of this dukaan. Her craft turns a ball of yarn into flowers for a vase, dolls to keep close and little things that make a home feel like yours.</p><Link className="nani-text-link" href="/about">Meet Nani Ki Dukaan <ArrowRight size={18} aria-hidden="true" /></Link></div>
        </div>
      </section>
    </div>
  );
}
