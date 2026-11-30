import { prisma } from "@/lib/prisma";
import { isObjectStorageConfigured } from "@/lib/storage/neon-storage";

export const adminProductListSelect = {
  id: true,
  title: true,
  slug: true,
  pricePaise: true,
  compareAtPricePaise: true,
  isBestseller: true,
  isFeatured: true,
  isNew: true,
  isMadeToOrder: true,
  productionDays: true,
  isPublished: true,
  isArchived: true,
  createdAt: true,
  category: {
    select: {
      id: true,
      name: true,
      slug: true,
    },
  },
  images: {
    take: 1,
    orderBy: [{ isPrimary: "desc" as const }, { displayOrder: "asc" as const }],
    select: {
      id: true,
      url: true,
      altText: true,
      isPrimary: true,
    },
  },
  variants: {
    orderBy: { createdAt: "asc" as const },
    select: {
      id: true,
      name: true,
      sku: true,
      stock: true,
      reservedStock: true,
      isAvailable: true,
    },
  },
  inventory: {
    select: {
      stockQuantity: true,
      reservedQuantity: true,
    },
  },
  _count: {
    select: { orderItems: true },
  },
};

export async function getAdminProductsListData() {
  const [products, categories] = await Promise.all([
    prisma.product.findMany({
      orderBy: [{ createdAt: "desc" }],
      select: adminProductListSelect,
    }),
    prisma.category.findMany({
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        displayOrder: true,
        _count: { select: { products: true } },
      },
    }),
  ]);

  return {
    products: products.map((p) => ({
      ...p,
      createdAt: p.createdAt instanceof Date ? p.createdAt.toISOString() : String(p.createdAt),
    })),
    categories,
  };
}

export async function getAdminProductEditorData(productId?: string) {
  const storageConfigured = isObjectStorageConfigured();

  if (!productId) {
    const categories = await prisma.category.findMany({
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        slug: true,
      },
    });
    return { product: null, categories, storageConfigured };
  }

  const [product, categories] = await Promise.all([
    prisma.product.findUnique({
      where: { id: productId },
      include: {
        category: {
          select: { id: true, name: true, slug: true },
        },
        images: { orderBy: { displayOrder: "asc" } },
        variants: { orderBy: { createdAt: "asc" } },
        inventory: {
          select: { stockQuantity: true, reservedQuantity: true },
        },
        _count: { select: { orderItems: true } },
      },
    }),
    prisma.category.findMany({
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        slug: true,
      },
    }),
  ]);

  return {
    product,
    categories,
    storageConfigured,
  };
}
