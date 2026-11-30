import { Prisma } from "@prisma/client";
import { z } from "zod";
import { NEON_TX_OPTIONS, prisma } from "@/lib/prisma";

export const variantInputSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1, "Variant name is required").max(80),
  type: z.string().trim().min(1).max(40).default("Colour"),
  value: z.string().trim().min(1).max(80).default("#B51F2A"),
  priceAdjustmentPaise: z.coerce.number().int().min(-5000000).max(5000000).default(0),
  sku: z.string().trim().max(80).optional().default(""),
  stock: z.coerce.number().int().min(0, "Stock cannot be negative").max(100000).default(0),
  isAvailable: z.boolean().optional().default(true),
});

export const imageInputSchema = z.object({
  id: z.string().optional(),
  url: z
    .string()
    .trim()
    .min(1, "Image URL is required")
    .refine(
      (u) => u.startsWith("/") || u.startsWith("https://") || u.startsWith("http://"),
      "Image URL must be relative (/) or start with https://"
    ),
  altText: z.string().trim().max(200).optional().default(""),
  isPrimary: z.boolean().optional().default(false),
  displayOrder: z.coerce.number().int().min(0).max(500).optional().default(0),
});

export const fullProductInputSchema = z.object({
  title: z.string().trim().min(2, "Title must be at least 2 characters").max(160),
  slug: z.string().trim().max(180).optional(),
  categoryId: z.string().min(1, "Category is required"),
  priceRupees: z.coerce.number().min(1, "Selling price must be at least ₹1").max(1000000),
  compareAtPriceRupees: z
    .union([z.coerce.number().min(0).max(1000000), z.literal(""), z.null(), z.undefined()])
    .optional(),
  shortDescription: z.string().trim().max(320).optional().default(""),
  description: z.string().trim().min(2, "Description is required").max(5000),
  materials: z
    .string()
    .trim()
    .max(600)
    .optional()
    .default("100% Mercerized Combed Cotton Yarn, Hypoallergenic Polyfill"),
  careInstructions: z
    .string()
    .trim()
    .max(600)
    .optional()
    .default(
      "Spot clean with cool water and mild wool wash. Lay flat in shade to dry. Do not machine wash or tumble dry."
    ),
  isBestseller: z.boolean().optional().default(false),
  isFeatured: z.boolean().optional().default(false),
  isNew: z.boolean().optional().default(true),
  isMadeToOrder: z.boolean().optional().default(false),
  productionDays: z.coerce.number().int().min(0).max(60).optional().default(2),
  isPublished: z.boolean().optional().default(true),
  isArchived: z.boolean().optional().default(false),
  initialStock: z.coerce.number().int().min(0).max(100000).optional(),
  imageUrl: z.string().trim().optional(),
  images: z.array(imageInputSchema).max(12).optional(),
  variants: z.array(variantInputSchema).max(40).optional(),
});

export function toSlug(input: string): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || `creation-${Date.now().toString().slice(-5)}`;
}

export async function generateUniqueProductSlug(
  tx: Prisma.TransactionClient,
  desired: string,
  excludeProductId?: string
): Promise<string> {
  const base = toSlug(desired);
  let candidate = base;
  for (let i = 0; i < 8; i++) {
    const existing = await tx.product.findFirst({
      where: {
        slug: candidate,
        ...(excludeProductId ? { id: { not: excludeProductId } } : {}),
      },
      select: { id: true },
    });
    if (!existing) return candidate;
    candidate = `${base}-${Date.now().toString().slice(-4)}${i > 0 ? i : ""}`;
  }
  return `${base}-${Math.random().toString(36).slice(2, 6)}`;
}

export function buildUniqueSku(prefix = "PNP", idx = 0): string {
  const stamp = Date.now().toString(36).toUpperCase().slice(-5);
  const rand = Math.random().toString(36).toUpperCase().slice(2, 5);
  const cleanPrefix = prefix.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 6) || "PNP";
  return `${cleanPrefix}-${stamp}${idx}${rand}`;
}

/**
 * Ensures image index 0 is ALWAYS the primary image so both storefront gallery
 * (displayOrder asc) and search (isPrimary: true) agree seamlessly.
 */
export function normalizeOrderedImages(
  images: z.infer<typeof imageInputSchema>[] | undefined,
  fallbackUrl: string | undefined,
  productTitle: string
) {
  const raw =
    images && images.length > 0
      ? images
      : [
          {
            url: fallbackUrl || "/products/forever-rose-bouquet.svg",
            altText: `${productTitle} — Handcrafted crochet`,
            isPrimary: true,
            displayOrder: 0,
          },
        ];

  const primaryIdx = raw.findIndex((i) => i.isPrimary);
  const effectivePrimaryIdx = primaryIdx >= 0 ? primaryIdx : 0;
  const primaryItem = raw[effectivePrimaryIdx];
  const rest = raw.filter((_, idx) => idx !== effectivePrimaryIdx);

  return [primaryItem, ...rest].map((img, idx) => ({
    url: img.url,
    altText: img.altText?.trim() || `${productTitle} view ${idx + 1}`,
    isPrimary: idx === 0,
    displayOrder: idx,
  }));
}

export async function syncProductInventory(
  tx: Prisma.TransactionClient,
  productId: string
): Promise<number> {
  const variants = await tx.productVariant.findMany({
    where: { productId },
    select: { stock: true, reservedStock: true },
  });
  const totalStock = variants.reduce((s, v) => s + Math.max(0, v.stock), 0);
  const totalReserved = variants.reduce((s, v) => s + Math.max(0, v.reservedStock), 0);

  await tx.inventory.upsert({
    where: { productId },
    update: {
      stockQuantity: totalStock,
      reservedQuantity: totalReserved,
    },
    create: {
      productId,
      stockQuantity: totalStock,
      reservedQuantity: totalReserved,
    },
  });

  return totalStock;
}

export function validatePricingPaise(
  priceRupees: number,
  compareAtPriceRupees: number | string | null | undefined
) {
  const pricePaise = Math.round(priceRupees * 100);
  if (!Number.isFinite(pricePaise) || pricePaise < 100) {
    throw new Error("Selling price must be at least ₹1.");
  }

  let compareAtPricePaise: number | null = null;
  if (
    compareAtPriceRupees !== undefined &&
    compareAtPriceRupees !== null &&
    compareAtPriceRupees !== ""
  ) {
    const num = Number(compareAtPriceRupees);
    if (!Number.isFinite(num) || num < 0) {
      throw new Error("Compare-at price must be a valid positive number.");
    }
    if (num > 0) {
      const candidate = Math.round(num * 100);
      if (candidate <= pricePaise) {
        throw new Error(
          "Original / Compare-at price must be higher than the selling price (leave empty if not discounted)."
        );
      }
      compareAtPricePaise = candidate;
    }
  }

  return { pricePaise, compareAtPricePaise };
}

export async function duplicateProductInDb(productId: string) {
  return prisma.$transaction(async (tx) => {
    const source = await tx.product.findUnique({
      where: { id: productId },
      include: {
        images: { orderBy: { displayOrder: "asc" } },
        variants: { orderBy: { createdAt: "asc" } },
      },
    });
    if (!source) {
      throw new Error("Product not found.");
    }

    const copyTitle = `${source.title} (Copy)`.slice(0, 160);
    const copySlug = await generateUniqueProductSlug(tx, copyTitle);

    const created = await tx.product.create({
      data: {
        title: copyTitle,
        slug: copySlug,
        description: source.description,
        shortDescription: source.shortDescription,
        pricePaise: source.pricePaise,
        compareAtPricePaise: source.compareAtPricePaise,
        categoryId: source.categoryId,
        isBestseller: source.isBestseller,
        isFeatured: source.isFeatured,
        isNew: source.isNew,
        isMadeToOrder: source.isMadeToOrder,
        productionDays: source.productionDays,
        isPublished: false, // Draft until reviewed by admin
        isArchived: false,
        materials: source.materials,
        careInstructions: source.careInstructions,
        images: {
          create: source.images.map((img, idx) => ({
            url: img.url,
            altText: img.altText,
            isPrimary: idx === 0,
            displayOrder: idx,
          })),
        },
        variants: {
          create: source.variants.map((v, idx) => ({
            name: v.name,
            type: v.type,
            value: v.value,
            priceAdjustmentPaise: v.priceAdjustmentPaise,
            sku: buildUniqueSku(source.title, idx + 1),
            stock: v.stock,
            reservedStock: 0,
            isAvailable: v.isAvailable,
          })),
        },
      },
      include: {
        category: true,
        images: { orderBy: { displayOrder: "asc" } },
        variants: { orderBy: { createdAt: "asc" } },
        inventory: true,
        _count: { select: { orderItems: true } },
      },
    });

    await syncProductInventory(tx, created.id);

    await tx.auditLog.create({
      data: {
        action: "PRODUCT_DUPLICATED",
        entityType: "PRODUCT",
        entityId: created.id,
        details: `Duplicated "${source.title}" into Draft "${created.title}".`,
        performedBy: "admin",
      },
    });

    return created;
  }, NEON_TX_OPTIONS);
}

export async function deleteProductPreservingOrders(productId: string) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.product.findUnique({
      where: { id: productId },
      include: {
        _count: { select: { orderItems: true } },
      },
    });
    if (!existing) {
      throw new Error("Product not found.");
    }

    // Preserve historical customer OrderItem and InventoryMovement rows cleanly
    await tx.orderItem.updateMany({
      where: { productId },
      data: { productId: null, variantId: null },
    });
    await tx.inventoryMovement.updateMany({
      where: { productId },
      data: { productId: null, variantId: null },
    });

    await tx.product.delete({ where: { id: productId } });

    await tx.auditLog.create({
      data: {
        action: "PRODUCT_DELETED",
        entityType: "PRODUCT",
        entityId: productId,
        details: `Deleted "${existing.title}" (/product/${existing.slug}). Preserved ${existing._count.orderItems} historical order line item(s).`,
        performedBy: "admin",
      },
    });

    return {
      deletedTitle: existing.title,
      preservedOrderItems: existing._count.orderItems,
    };
  }, NEON_TX_OPTIONS);
}
