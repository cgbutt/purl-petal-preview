import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { NEON_TX_OPTIONS, prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/admin-auth";
import { isObjectStorageConfigured } from "@/lib/storage/neon-storage";
import {
  buildUniqueSku,
  fullProductInputSchema,
  generateUniqueProductSlug,
  normalizeOrderedImages,
  syncProductInventory,
  validatePricingPaise,
} from "@/lib/product-cms";

export async function GET(req: NextRequest) {
  const unauth = await requireAdminApi(req);
  if (unauth) return unauth;

  try {
    const [products, categories] = await Promise.all([
      prisma.product.findMany({
        orderBy: [{ createdAt: "desc" }],
        include: {
          category: true,
          images: { orderBy: { displayOrder: "asc" } },
          variants: { orderBy: { createdAt: "asc" } },
          inventory: true,
          _count: { select: { orderItems: true } },
        },
      }),
      prisma.category.findMany({
        orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
        include: { _count: { select: { products: true } } },
      }),
    ]);

    return NextResponse.json({
      success: true,
      products,
      categories,
      storageConfigured: isObjectStorageConfigured(),
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const unauth = await requireAdminApi(req);
  if (unauth) return unauth;

  try {
    const raw = await req.json();
    const parsed = fullProductInputSchema.safeParse({
      ...raw,
      description: raw?.description?.trim() || raw?.shortDescription?.trim() || "Handcrafted crochet piece made in India.",
    });
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "Invalid product payload.",
        },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const { pricePaise, compareAtPricePaise } = validatePricingPaise(
      d.priceRupees,
      d.compareAtPriceRupees
    );

    const catExists = await prisma.category.findUnique({ where: { id: d.categoryId } });
    if (!catExists) {
      return NextResponse.json({ success: false, error: "Selected category does not exist." }, { status: 400 });
    }

    const normalizedImages = normalizeOrderedImages(d.images, d.imageUrl, d.title);
    const defaultStock = d.initialStock ?? 10;
    const rawVariants =
      d.variants && d.variants.length > 0
        ? d.variants
        : [
            {
              name: "Standard",
              type: "Edition",
              value: "#B51F2A",
              priceAdjustmentPaise: 0,
              sku: "",
              stock: defaultStock,
              isAvailable: true,
            },
          ];

    const product = await prisma.$transaction(async (tx) => {
      const slug = await generateUniqueProductSlug(tx, d.slug?.trim() || d.title);

      const created = await tx.product.create({
        data: {
          title: d.title,
          slug,
          categoryId: d.categoryId,
          pricePaise,
          compareAtPricePaise,
          description: d.description,
          shortDescription: d.shortDescription || d.description.slice(0, 140),
          materials: d.materials,
          careInstructions: d.careInstructions,
          isBestseller: d.isBestseller,
          isFeatured: d.isFeatured,
          isNew: d.isNew,
          isMadeToOrder: d.isMadeToOrder,
          productionDays: d.isMadeToOrder ? Math.max(1, d.productionDays || 3) : d.productionDays,
          isPublished: d.isArchived ? false : d.isPublished,
          isArchived: d.isArchived,
          images: {
            create: normalizedImages,
          },
          variants: {
            create: rawVariants.map((v, idx) => ({
              name: v.name,
              type: v.type || "Colour",
              value: v.value || "#B51F2A",
              priceAdjustmentPaise: v.priceAdjustmentPaise || 0,
              sku: v.sku?.trim() || buildUniqueSku(d.title, idx + 1),
              stock: Math.max(0, v.stock ?? 0),
              reservedStock: 0,
              isAvailable: v.isAvailable ?? true,
            })),
          },
        },
        include: {
          category: true,
          images: { orderBy: { displayOrder: "asc" } },
          variants: { orderBy: { createdAt: "asc" } },
          _count: { select: { orderItems: true } },
        },
      });

      await syncProductInventory(tx, created.id);

      const withInv = await tx.product.findUnique({
        where: { id: created.id },
        include: {
          category: true,
          images: { orderBy: { displayOrder: "asc" } },
          variants: { orderBy: { createdAt: "asc" } },
          inventory: true,
          _count: { select: { orderItems: true } },
        },
      });

      await tx.auditLog.create({
        data: {
          action: "PRODUCT_CREATED",
          entityType: "PRODUCT",
          entityId: created.id,
          details: `Created "${created.title}" (₹${d.priceRupees}, published=${created.isPublished}).`,
          performedBy: "admin",
        },
      });

      return withInv;
    }, NEON_TX_OPTIONS);

    return NextResponse.json({ success: true, product });
  } catch (err: any) {
    if (err?.code === "P2002") {
      return NextResponse.json(
        { success: false, error: "A variant SKU or product slug already exists. Use unique values." },
        { status: 400 }
      );
    }
    return NextResponse.json({ success: false, error: err?.message || "Failed to create product." }, { status: 400 });
  }
}

const singlePatchSchema = z.object({
  id: z.string().min(1),
  pricePaise: z.number().int().min(100).max(100000000).optional(),
  compareAtPricePaise: z.number().int().min(100).max(100000000).nullable().optional(),
  isArchived: z.boolean().optional(),
  isPublished: z.boolean().optional(),
  isBestseller: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  isNew: z.boolean().optional(),
  isMadeToOrder: z.boolean().optional(),
  productionDays: z.number().int().min(0).max(60).optional(),
});

const bulkPatchSchema = z.object({
  ids: z.array(z.string().min(1)).min(1).max(200),
  action: z.enum([
    "publish",
    "unpublish",
    "archive",
    "unarchive",
    "set_price",
    "adjust_price_percent",
    "set_stock",
    "adjust_stock",
  ]),
  value: z.coerce.number().optional(),
});

export async function PATCH(req: NextRequest) {
  const unauth = await requireAdminApi(req);
  if (unauth) return unauth;

  try {
    const raw = await req.json();

    // Bulk action mode
    if (Array.isArray(raw?.ids)) {
      const parsed = bulkPatchSchema.safeParse(raw);
      if (!parsed.success) {
        return NextResponse.json(
          { success: false, error: parsed.error.issues[0]?.message || "Invalid bulk update payload." },
          { status: 400 }
        );
      }

      const { ids, action, value } = parsed.data;

      const updatedCount = await prisma.$transaction(async (tx) => {
        if (action === "publish") {
          const r = await tx.product.updateMany({
            where: { id: { in: ids } },
            data: { isPublished: true, isArchived: false },
          });
          return r.count;
        }
        if (action === "unpublish") {
          const r = await tx.product.updateMany({
            where: { id: { in: ids } },
            data: { isPublished: false },
          });
          return r.count;
        }
        if (action === "archive") {
          const r = await tx.product.updateMany({
            where: { id: { in: ids } },
            data: { isArchived: true, isPublished: false },
          });
          return r.count;
        }
        if (action === "unarchive") {
          const r = await tx.product.updateMany({
            where: { id: { in: ids } },
            data: { isArchived: false },
          });
          return r.count;
        }
        if (action === "set_price") {
          if (value === undefined || !Number.isFinite(value) || value < 1) {
            throw new Error("Fixed price must be at least ₹1.");
          }
          const pricePaise = Math.round(value * 100);
          const targets = await tx.product.findMany({
            where: { id: { in: ids } },
            select: { id: true, compareAtPricePaise: true },
          });
          for (const t of targets) {
            await tx.product.update({
              where: { id: t.id },
              data: {
                pricePaise,
                compareAtPricePaise:
                  t.compareAtPricePaise && t.compareAtPricePaise <= pricePaise
                    ? null
                    : t.compareAtPricePaise,
              },
            });
          }
          return targets.length;
        }
        if (action === "adjust_price_percent") {
          if (value === undefined || !Number.isFinite(value) || value < -90 || value > 500 || value === 0) {
            throw new Error("Price adjustment percentage must be between -90% and +500%.");
          }
          const targets = await tx.product.findMany({
            where: { id: { in: ids } },
            select: { id: true, pricePaise: true, compareAtPricePaise: true },
          });
          for (const t of targets) {
            const nextPaise = Math.max(100, Math.round(t.pricePaise * (1 + value / 100)));
            await tx.product.update({
              where: { id: t.id },
              data: {
                pricePaise: nextPaise,
                compareAtPricePaise:
                  t.compareAtPricePaise && t.compareAtPricePaise <= nextPaise
                    ? null
                    : t.compareAtPricePaise,
              },
            });
          }
          return targets.length;
        }
        if (action === "set_stock" || action === "adjust_stock") {
          if (value === undefined || !Number.isInteger(value)) {
            throw new Error("Stock value must be a whole number.");
          }
          if (action === "set_stock" && (value < 0 || value > 100000)) {
            throw new Error("Stock must be between 0 and 100,000.");
          }
          if (action === "adjust_stock" && (value === 0 || Math.abs(value) > 10000)) {
            throw new Error("Stock delta must be non-zero within ±10,000.");
          }

          const variants = await tx.productVariant.findMany({
            where: { productId: { in: ids } },
          });
          for (const v of variants) {
            const nextStock =
              action === "set_stock"
                ? Math.max(v.reservedStock, value)
                : Math.max(v.reservedStock, v.stock + value);
            await tx.productVariant.update({
              where: { id: v.id },
              data: { stock: nextStock },
            });
          }
          for (const pid of ids) {
            await syncProductInventory(tx, pid);
          }
          return ids.length;
        }
        return 0;
      }, NEON_TX_OPTIONS);

      await prisma.auditLog.create({
        data: {
          action: `PRODUCT_BULK_${action.toUpperCase()}`,
          entityType: "PRODUCT",
          entityId: ids.slice(0, 5).join(","),
          details: `Applied ${action}${value !== undefined ? ` (${value})` : ""} to ${updatedCount} product(s).`,
          performedBy: "admin",
        },
      });

      return NextResponse.json({
        success: true,
        updatedCount,
        message: `Updated ${updatedCount} product(s).`,
      });
    }

    // Single quick-field toggle
    const parsed = singlePatchSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || "Invalid update payload." },
        { status: 400 }
      );
    }

    const { id, ...fields } = parsed.data;
    const data: Record<string, any> = {};
    for (const [k, v] of Object.entries(fields)) {
      if (v !== undefined) data[k] = v;
    }
    if (data.isArchived === true) {
      data.isPublished = false;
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
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to update product(s)." },
      { status: 400 }
    );
  }
}
