import { NextRequest, NextResponse } from "next/server";
import { NEON_TX_OPTIONS, prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/admin-auth";
import { isObjectStorageConfigured } from "@/lib/storage/neon-storage";
import {
  buildUniqueSku,
  deleteProductPreservingOrders,
  fullProductInputSchema,
  generateUniqueProductSlug,
  normalizeOrderedImages,
  syncProductInventory,
  validatePricingPaise,
} from "@/lib/product-cms";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const unauth = await requireAdminApi(req);
  if (unauth) return unauth;

  try {
    const { id } = await params;
    const [product, categories] = await Promise.all([
      prisma.product.findUnique({
        where: { id },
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
      }),
    ]);

    if (!product) {
      return NextResponse.json({ success: false, error: "Product not found." }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      product,
      categories,
      storageConfigured: isObjectStorageConfigured(),
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const unauth = await requireAdminApi(req);
  if (unauth) return unauth;

  try {
    const { id } = await params;
    const raw = await req.json();
    const parsed = fullProductInputSchema.safeParse(raw);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "Invalid product fields.",
        },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const { pricePaise, compareAtPricePaise } = validatePricingPaise(
      d.priceRupees,
      d.compareAtPriceRupees
    );

    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.product.findUnique({
        where: { id },
        include: {
          variants: true,
          images: true,
        },
      });
      if (!existing) {
        throw new Error("Product not found.");
      }

      const catExists = await tx.category.findUnique({ where: { id: d.categoryId } });
      if (!catExists) {
        throw new Error("Selected category does not exist.");
      }

      const nextSlug = d.slug?.trim()
        ? await generateUniqueProductSlug(tx, d.slug.trim(), id)
        : existing.slug;

      const normalizedImages = normalizeOrderedImages(
        d.images,
        existing.images[0]?.url || "/products/forever-rose-bouquet.svg",
        d.title
      );

      // Update product metadata + replace ordered images cleanly
      await tx.productImage.deleteMany({ where: { productId: id } });

      await tx.product.update({
        where: { id },
        data: {
          title: d.title,
          slug: nextSlug,
          categoryId: d.categoryId,
          pricePaise,
          compareAtPricePaise,
          shortDescription: d.shortDescription || null,
          description: d.description,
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
        },
      });

      // Reconcile variants preserving IDs and active reservations
      const incomingVariants =
        d.variants && d.variants.length > 0
          ? d.variants
          : [
              {
                id: existing.variants[0]?.id,
                name: "Standard",
                type: "Edition",
                value: "#B51F2A",
                priceAdjustmentPaise: 0,
                sku: existing.variants[0]?.sku || buildUniqueSku(d.title, 1),
                stock: d.initialStock ?? existing.variants[0]?.stock ?? 10,
                isAvailable: true,
              },
            ];

      const existingMap = new Map(existing.variants.map((v) => [v.id, v]));
      const keepIds = new Set<string>();

      for (let i = 0; i < incomingVariants.length; i++) {
        const v = incomingVariants[i];
        const existingVar = v.id ? existingMap.get(v.id) : undefined;

        if (existingVar) {
          if (v.stock < existingVar.reservedStock) {
            throw new Error(
              `Stock for variant "${v.name}" (${v.stock}) cannot be lower than its ${existingVar.reservedStock} active checkout hold(s).`
            );
          }
          keepIds.add(existingVar.id);
          await tx.productVariant.update({
            where: { id: existingVar.id },
            data: {
              name: v.name,
              type: v.type,
              value: v.value,
              priceAdjustmentPaise: v.priceAdjustmentPaise,
              sku: v.sku?.trim() || existingVar.sku,
              stock: v.stock,
              isAvailable: v.isAvailable,
            },
          });
        } else {
          const createdVar = await tx.productVariant.create({
            data: {
              productId: id,
              name: v.name,
              type: v.type,
              value: v.value,
              priceAdjustmentPaise: v.priceAdjustmentPaise,
              sku: v.sku?.trim() || buildUniqueSku(d.title, i + 1),
              stock: Math.max(0, v.stock),
              reservedStock: 0,
              isAvailable: v.isAvailable,
            },
          });
          keepIds.add(createdVar.id);
        }
      }

      const removedIds = existing.variants
        .filter((v) => !keepIds.has(v.id))
        .map((v) => v.id);

      if (removedIds.length > 0) {
        const activeReserved = existing.variants.find(
          (v) => removedIds.includes(v.id) && v.reservedStock > 0
        );
        if (activeReserved) {
          throw new Error(
            `Cannot remove variant "${activeReserved.name}" while ${activeReserved.reservedStock} unit(s) are reserved in active checkouts.`
          );
        }
        await tx.orderItem.updateMany({
          where: { variantId: { in: removedIds } },
          data: { variantId: null },
        });
        await tx.inventoryMovement.updateMany({
          where: { variantId: { in: removedIds } },
          data: { variantId: null },
        });
        await tx.productVariant.deleteMany({
          where: { id: { in: removedIds } },
        });
      }

      await syncProductInventory(tx, id);

      const finalProduct = await tx.product.findUnique({
        where: { id },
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
          action: "PRODUCT_UPDATED",
          entityType: "PRODUCT",
          entityId: id,
          details: `Full CMS save for "${d.title}" (₹${d.priceRupees}, ${incomingVariants.length} variant(s), ${normalizedImages.length} image(s)).`,
          performedBy: "admin",
        },
      });

      return finalProduct;
    }, NEON_TX_OPTIONS);

    return NextResponse.json({ success: true, product: updated });
  } catch (err: any) {
    if (err?.code === "P2002") {
      return NextResponse.json(
        { success: false, error: "SKU or slug already belongs to another item. Please use unique values." },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to update product." },
      { status: 400 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const unauth = await requireAdminApi(req);
  if (unauth) return unauth;

  try {
    const { id } = await params;
    const result = await deleteProductPreservingOrders(id);
    return NextResponse.json({
      success: true,
      ...result,
      message: `"${result.deletedTitle}" deleted. Preserved ${result.preservedOrderItems} historical customer order line item(s).`,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to delete product." },
      { status: err?.message === "Product not found." ? 404 : 400 }
    );
  }
}
