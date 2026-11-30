import { after, NextRequest, NextResponse } from "next/server";
import { NEON_TX_OPTIONS, prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/admin-auth";
import { getAdminProductEditorData } from "@/lib/admin-products-queries";
import {
  buildUniqueSku,
  deleteProductPreservingOrders,
  fullProductInputSchema,
  generateUniqueProductSlug,
  normalizeOrderedImages,
  toSlug,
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
    const { product, categories, storageConfigured } = await getAdminProductEditorData(id);

    if (!product) {
      return NextResponse.json({ success: false, error: "Product not found." }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      product,
      categories,
      storageConfigured,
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
          variants: { orderBy: { createdAt: "asc" } },
          images: { orderBy: { displayOrder: "asc" } },
          inventory: { select: { stockQuantity: true, reservedQuantity: true } },
        },
      });
      if (!existing) {
        throw new Error("Product not found.");
      }

      // Skip category lookup unless category actually changed
      if (d.categoryId !== existing.categoryId) {
        const catExists = await tx.category.findUnique({
          where: { id: d.categoryId },
          select: { id: true },
        });
        if (!catExists) {
          throw new Error("Selected category does not exist.");
        }
      }

      // Skip slug uniqueness query when handle hasn't changed
      const desiredSlug = d.slug?.trim();
      const nextSlug =
        desiredSlug && toSlug(desiredSlug) !== existing.slug
          ? await generateUniqueProductSlug(tx, desiredSlug, id)
          : existing.slug;

      const normalizedImages = normalizeOrderedImages(
        d.images,
        existing.images[0]?.url || "/products/forever-rose-bouquet.svg",
        d.title
      );

      const imagesChanged =
        normalizedImages.length !== existing.images.length ||
        normalizedImages.some((img, idx) => {
          const ex = existing.images[idx];
          return (
            !ex ||
            ex.url !== img.url ||
            ex.altText !== img.altText ||
            ex.isPrimary !== img.isPrimary ||
            ex.displayOrder !== img.displayOrder
          );
        });

      // Reconcile variants preserving IDs and active reservations, updating only changed rows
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
      const variantOps: Promise<unknown>[] = [];
      let totalStock = 0;
      let totalReserved = 0;

      for (let i = 0; i < incomingVariants.length; i++) {
        const v = incomingVariants[i];
        const existingVar = v.id ? existingMap.get(v.id) : undefined;
        const cleanSku = v.sku?.trim() || existingVar?.sku || buildUniqueSku(d.title, i + 1);
        const cleanStock = Math.max(0, v.stock ?? 0);
        const cleanAvail = v.isAvailable ?? true;

        if (existingVar) {
          if (cleanStock < existingVar.reservedStock) {
            throw new Error(
              `Stock for variant "${v.name}" (${cleanStock}) cannot be lower than its ${existingVar.reservedStock} active checkout hold(s).`
            );
          }
          keepIds.add(existingVar.id);
          totalStock += cleanStock;
          totalReserved += Math.max(0, existingVar.reservedStock);

          const changed =
            existingVar.name !== v.name ||
            existingVar.type !== v.type ||
            existingVar.value !== v.value ||
            existingVar.priceAdjustmentPaise !== v.priceAdjustmentPaise ||
            existingVar.sku !== cleanSku ||
            existingVar.stock !== cleanStock ||
            existingVar.isAvailable !== cleanAvail;

          if (changed) {
            variantOps.push(
              tx.productVariant.update({
                where: { id: existingVar.id },
                data: {
                  name: v.name,
                  type: v.type,
                  value: v.value,
                  priceAdjustmentPaise: v.priceAdjustmentPaise,
                  sku: cleanSku,
                  stock: cleanStock,
                  isAvailable: cleanAvail,
                },
              })
            );
          }
        } else {
          totalStock += cleanStock;
          variantOps.push(
            tx.productVariant.create({
              data: {
                productId: id,
                name: v.name,
                type: v.type,
                value: v.value,
                priceAdjustmentPaise: v.priceAdjustmentPaise,
                sku: cleanSku,
                stock: cleanStock,
                reservedStock: 0,
                isAvailable: cleanAvail,
              },
            })
          );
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
        await Promise.all([
          tx.orderItem.updateMany({
            where: { variantId: { in: removedIds } },
            data: { variantId: null },
          }),
          tx.inventoryMovement.updateMany({
            where: { variantId: { in: removedIds } },
            data: { variantId: null },
          }),
        ]);
        await tx.productVariant.deleteMany({
          where: { id: { in: removedIds } },
        });
      }

      if (variantOps.length > 0) {
        await Promise.all(variantOps);
      }

      const invChanged =
        !existing.inventory ||
        existing.inventory.stockQuantity !== totalStock ||
        existing.inventory.reservedQuantity !== totalReserved;

      if (invChanged) {
        await tx.inventory.upsert({
          where: { productId: id },
          update: {
            stockQuantity: totalStock,
            reservedQuantity: totalReserved,
          },
          create: {
            productId: id,
            stockQuantity: totalStock,
            reservedQuantity: totalReserved,
          },
        });
      }

      if (imagesChanged) {
        await tx.productImage.deleteMany({ where: { productId: id } });
      }

      // Update product and return the complete final record in one query (skip extra findUnique)
      const finalProduct = await tx.product.update({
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
          ...(imagesChanged
            ? {
                images: {
                  create: normalizedImages,
                },
              }
            : {}),
        },
        include: {
          category: { select: { id: true, name: true, slug: true } },
          images: { orderBy: { displayOrder: "asc" } },
          variants: { orderBy: { createdAt: "asc" } },
          inventory: true,
          _count: { select: { orderItems: true } },
        },
      });

      return finalProduct;
    }, NEON_TX_OPTIONS);

    // Record audit log after responding on live requests so save confirmation is immediate
    const writeAudit = () =>
      prisma.auditLog
        .create({
          data: {
            action: "PRODUCT_UPDATED",
            entityType: "PRODUCT",
            entityId: id,
            details: `Full CMS save for "${d.title}" (₹${d.priceRupees}, ${d.variants?.length ?? 1} variant(s)).`,
            performedBy: "admin",
          },
        })
        .catch((auditErr) => console.error("Audit log failed after product save:", auditErr));

    try {
      after(writeAudit);
    } catch {
      await writeAudit();
    }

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
