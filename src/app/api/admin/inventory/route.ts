import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { NEON_TX_OPTIONS, prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/admin-auth";
import { releaseExpiredReservations } from "@/lib/inventory";

export async function GET(req: NextRequest) {
  const unauth = await requireAdminApi(req);
  if (unauth) return unauth;

  try {
    await prisma.$transaction(async (tx) => {
      await releaseExpiredReservations(tx);
    }, NEON_TX_OPTIONS);

    const products = await prisma.product.findMany({
      where: { isArchived: false },
      include: {
        category: true,
        variants: true,
        inventory: true,
      },
    });

    const movements = await prisma.inventoryMovement.findMany({
      orderBy: { createdAt: "desc" },
      take: 40,
      include: {
        product: true,
        variant: true,
      },
    });

    return NextResponse.json({ success: true, products, movements });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

const adjustSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().nullable().optional(),
  deltaQuantity: z.number().int().refine((n) => n !== 0 && Math.abs(n) <= 5000, {
    message: "Delta quantity must be non-zero.",
  }),
  reason: z.string().trim().max(80).default("MANUAL_RESTOCK"),
});

export async function POST(req: NextRequest) {
  const unauth = await requireAdminApi(req);
  if (unauth) return unauth;

  try {
    const raw = await req.json();
    const parsed = adjustSchema.safeParse({
      ...raw,
      deltaQuantity: Number(raw?.deltaQuantity),
    });
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Valid productId and non-zero integer deltaQuantity are required." },
        { status: 400 }
      );
    }

    const { productId, variantId, deltaQuantity: delta, reason } = parsed.data;

    await prisma.$transaction(async (tx) => {
      const inv = await tx.inventory.findUnique({ where: { productId } });
      if (inv) {
        await tx.inventory.update({
          where: { productId },
          data: {
            stockQuantity: Math.max(inv.reservedQuantity, inv.stockQuantity + delta),
          },
        });
      }

      if (variantId) {
        const v = await tx.productVariant.findUnique({ where: { id: variantId } });
        if (v) {
          await tx.productVariant.update({
            where: { id: variantId },
            data: {
              stock: Math.max(v.reservedStock, v.stock + delta),
            },
          });
        }
      }

      await tx.inventoryMovement.create({
        data: {
          productId,
          variantId: variantId || null,
          changeQuantity: delta,
          reason,
        },
      });

      await tx.auditLog.create({
        data: {
          action: "INVENTORY_ADJUSTED",
          entityType: "PRODUCT",
          entityId: productId,
          details: `Stock adjusted by ${delta} (variant=${variantId || "all"}) reason=${reason}`,
          performedBy: "admin",
        },
      });
    }, NEON_TX_OPTIONS);

    return NextResponse.json({
      success: true,
      message: `Inventory adjusted by ${delta > 0 ? `+${delta}` : delta}.`,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
