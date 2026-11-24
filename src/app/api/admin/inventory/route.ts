import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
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

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { productId, variantId, deltaQuantity, reason = "MANUAL_RESTOCK" } = body;

    const delta = Number(deltaQuantity);
    if (!productId || isNaN(delta) || delta === 0) {
      return NextResponse.json(
        { success: false, error: "Valid productId and delta quantity are required." },
        { status: 400 }
      );
    }

    await prisma.$transaction(async (tx) => {
      // Update overall inventory
      const inv = await tx.inventory.findUnique({
        where: { productId },
      });
      if (inv) {
        await tx.inventory.update({
          where: { productId },
          data: {
            stockQuantity: Math.max(0, inv.stockQuantity + delta),
          },
        });
      }

      // If variant specified, update variant stock
      if (variantId) {
        const v = await tx.productVariant.findUnique({
          where: { id: variantId },
        });
        if (v) {
          await tx.productVariant.update({
            where: { id: variantId },
            data: {
              stock: Math.max(0, v.stock + delta),
            },
          });
        }
      }

      // Record movement log
      await tx.inventoryMovement.create({
        data: {
          productId,
          variantId: variantId || null,
          changeQuantity: delta,
          reason,
        },
      });
    });

    return NextResponse.json({ success: true, message: `Inventory adjusted by ${delta > 0 ? `+${delta}` : delta}.` });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

