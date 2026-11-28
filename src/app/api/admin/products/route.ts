import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const products = await prisma.product.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        category: true,
        images: true,
        variants: true,
        inventory: true,
      },
    });
    return NextResponse.json({ success: true, products });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      title,
      categoryId,
      priceRupees,
      description,
      shortDescription,
      isBestseller = false,
      isNew = true,
      isMadeToOrder = false,
      productionDays = 2,
      imageUrl = "/products/forever-rose-bouquet.svg",
      initialStock = 15,
    } = body;

    if (!title || !categoryId || !priceRupees) {
      return NextResponse.json(
        { success: false, error: "Title, category, and price are required." },
        { status: 400 }
      );
    }

    const slug = title
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/[\s_-]+/g, "-")
      .replace(/^-+|-+$/g, "");

    const pricePaise = Math.round(Number(priceRupees) * 100);

    const product = await prisma.product.create({
      data: {
        title,
        slug: `${slug}-${Date.now().toString().slice(-4)}`,
        categoryId,
        pricePaise,
        description: description || "Hand-crocheted botanical piece.",
        shortDescription: shortDescription || "Artisanal yarn creation.",
        isBestseller: Boolean(isBestseller),
        isNew: Boolean(isNew),
        isMadeToOrder: Boolean(isMadeToOrder),
        productionDays: Number(productionDays) || 2,
        images: {
          create: [
            {
              url: imageUrl,
              altText: `${title} - Handcrafted crochet`,
              isPrimary: true,
            },
          ],
        },
        variants: {
          create: [
            {
              name: "Standard",
              type: "Edition",
              value: "#B51F2A",
              sku: `ART-${Date.now().toString().slice(-6)}`,
              stock: Number(initialStock) || 15,
            },
          ],
        },
        inventory: {
          create: {
            stockQuantity: Number(initialStock) || 15,
          },
        },
      },
      include: {
        category: true,
        images: true,
        variants: true,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "PRODUCT_CREATED",
        entityType: "PRODUCT",
        entityId: product.id,
        details: `Product "${product.title}" created by admin for ₹${priceRupees}.`,
        performedBy: "admin",
      },
    });

    return NextResponse.json({ success: true, product });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, pricePaise, isArchived, isBestseller, isNew } = body;

    const data: any = {};
    if (pricePaise !== undefined) data.pricePaise = pricePaise;
    if (isArchived !== undefined) data.isArchived = isArchived;
    if (isBestseller !== undefined) data.isBestseller = isBestseller;
    if (isNew !== undefined) data.isNew = isNew;

    const updated = await prisma.product.update({
      where: { id },
      data,
    });

    return NextResponse.json({ success: true, product: updated });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

