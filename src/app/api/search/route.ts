import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const query = searchParams.get("q") || "";

    if (!query.trim()) {
      return NextResponse.json({ products: [] });
    }

    const products = await prisma.product.findMany({
      where: {
        isArchived: false,
        isPublished: true,
        OR: [
          { title: { contains: query } },
          { description: { contains: query } },
          { shortDescription: { contains: query } },
        ],
      },
      take: 8,
      include: {
        category: true,
        images: {
          where: { isPrimary: true },
          take: 1,
        },
      },
    });

    const formatted = products.map((p) => ({
      id: p.id,
      name: p.title,
      slug: p.slug,
      category: p.category.name,
      pricePaise: p.pricePaise,
      image: p.images[0]?.url || "/products/forever-rose-bouquet.svg",
    }));

    return NextResponse.json({ products: formatted });
  } catch (error: any) {
    console.error("Search API error:", error);
    return NextResponse.json({ products: [] }, { status: 500 });
  }
}

