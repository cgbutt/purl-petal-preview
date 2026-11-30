import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category");
    const sort = searchParams.get("sort") || "featured";
    const minPrice = searchParams.get("minPrice");
    const maxPrice = searchParams.get("maxPrice");
    const color = searchParams.get("color");
    const availability = searchParams.get("availability");
    const q = searchParams.get("q");

    const where: any = {
      isArchived: false,
      isPublished: true,
    };

    if (category && category !== "all") {
      where.category = {
        slug: category,
      };
    }

    if (q) {
      where.OR = [
        { title: { contains: q } },
        { description: { contains: q } },
        { shortDescription: { contains: q } },
      ];
    }

    if (minPrice || maxPrice) {
      where.pricePaise = {};
      if (minPrice) where.pricePaise.gte = Number(minPrice) * 100;
      if (maxPrice) where.pricePaise.lte = Number(maxPrice) * 100;
    }

    if (availability === "made-to-order") {
      where.isMadeToOrder = true;
    } else if (availability === "in-stock") {
      where.isMadeToOrder = false;
    }

    if (color && color !== "all") {
      where.variants = {
        some: {
          name: { contains: color },
        },
      };
    }

    let orderBy: any = [{ createdAt: "desc" }];
    if (sort === "bestselling") {
      orderBy = [{ isBestseller: "desc" }, { createdAt: "desc" }];
    } else if (sort === "newest") {
      orderBy = [{ isNew: "desc" }, { createdAt: "desc" }];
    } else if (sort === "price-asc") {
      orderBy = [{ pricePaise: "asc" }];
    } else if (sort === "price-desc") {
      orderBy = [{ pricePaise: "desc" }];
    } else if (sort === "featured") {
      orderBy = [{ isFeatured: "desc" }, { isBestseller: "desc" }, { isNew: "desc" }, { createdAt: "desc" }];
    }

    const products = await prisma.product.findMany({
      where,
      orderBy,
      include: {
        category: true,
        images: {
          orderBy: { displayOrder: "asc" },
        },
        variants: {
          orderBy: { createdAt: "asc" },
        },
      },
    });

    return NextResponse.json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error: any) {
    console.error("Products API error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

