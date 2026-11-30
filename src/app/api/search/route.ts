import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const rawQuery = searchParams.get("q")?.trim() || "";

    if (!rawQuery) {
      return NextResponse.json({ products: [] });
    }

    const qLower = rawQuery.toLowerCase();

    // Portable case-insensitive match across SQLite and PostgreSQL
    const candidates = await prisma.product.findMany({
      where: {
        isArchived: false,
        isPublished: true,
      },
      orderBy: [{ isFeatured: "desc" }, { isBestseller: "desc" }, { createdAt: "desc" }],
      include: {
        category: true,
        images: {
          orderBy: { displayOrder: "asc" },
          take: 1,
        },
      },
    });

    const filtered = candidates
      .filter((p) => {
        if (qLower === "under500") return p.pricePaise <= 50000;
        const haystack = `${p.title} ${p.shortDescription || ""} ${p.description} ${p.category?.name || ""}`.toLowerCase();
        return haystack.includes(qLower);
      })
      .slice(0, 8);

    const formatted = filtered.map((p) => ({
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
