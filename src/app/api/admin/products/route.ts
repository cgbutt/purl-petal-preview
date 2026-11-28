import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/admin-auth";

export async function GET(req: NextRequest) {
  const unauth = await requireAdminApi(req);
  if (unauth) return unauth;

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

const createProductSchema = z.object({
  title: z.string().trim().min(2).max(160),
  categoryId: z.string().min(1),
  priceRupees: z.coerce.number().positive(),
  description: z.string().trim().optional(),
  shortDescription: z.string().trim().optional(),
  isBestseller: z.boolean().optional(),
  isNew: z.boolean().optional(),
  isMadeToOrder: z.boolean().optional(),
  productionDays: z.coerce.number().int().min(1).max(30).optional(),
  imageUrl: z.string().trim().optional(),
  initialStock: z.coerce.number().int().min(0).max(10000).optional(),
});

export async function POST(req: NextRequest) {
  const unauth = await requireAdminApi(req);
  if (unauth) return unauth;

  try {
    const raw = await req.json();
    const parsed = createProductSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Title, category, and positive price are required." },
        { status: 400 }
      );
    }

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
    } = parsed.data;

    const slug = title
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/[\s_-]+/g, "-")
      .replace(/^-+|-+$/g, "");

    const pricePaise = Math.round(priceRupees * 100);

    const product = await prisma.product.create({
      data: {
        title,
        slug: `${slug}-${Date.now().toString().slice(-4)}`,
        categoryId,
        pricePaise,
        description: description || "Hand-crocheted botanical piece.",
        shortDescription: shortDescription || "Artisanal yarn creation.",
        isBestseller,
        isNew,
        isMadeToOrder,
        productionDays,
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
              stock: initialStock,
            },
          ],
        },
        inventory: {
          create: {
            stockQuantity: initialStock,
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

const patchProductSchema = z.object({
  id: z.string().min(1),
  pricePaise: z.number().int().positive().optional(),
  isArchived: z.boolean().optional(),
  isBestseller: z.boolean().optional(),
  isNew: z.boolean().optional(),
  isMadeToOrder: z.boolean().optional(),
  productionDays: z.number().int().min(1).max(30).optional(),
});

export async function PATCH(req: NextRequest) {
  const unauth = await requireAdminApi(req);
  if (unauth) return unauth;

  try {
    const raw = await req.json();
    const parsed = patchProductSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: "Invalid update payload." }, { status: 400 });
    }

    const { id, ...fields } = parsed.data;
    const data: Record<string, any> = {};
    for (const [k, v] of Object.entries(fields)) {
      if (v !== undefined) data[k] = v;
    }

    const updated = await prisma.product.update({
      where: { id },
      data,
    });

    await prisma.auditLog.create({
      data: {
        action: "PRODUCT_UPDATED",
        entityType: "PRODUCT",
        entityId: id,
        details: JSON.stringify(data),
        performedBy: "admin",
      },
    });

    return NextResponse.json({ success: true, product: updated });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
