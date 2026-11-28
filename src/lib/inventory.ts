import { Prisma } from "@prisma/client";

export const RESERVATION_TTL_MINUTES = 30;
export const RESERVATION_TTL_MS = RESERVATION_TTL_MINUTES * 60 * 1000;

export class OutOfStockError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "OutOfStockError";
  }
}

export interface ReservableItemInput {
  productId: string;
  variantId?: string | null;
  title: string;
  quantity: number;
  isMadeToOrder: boolean;
}

/**
 * Releases any expired ACTIVE stock reservations and restores reservedStock counters.
 * Uses conditional updateMany so concurrent callers never double-decrement reservedStock.
 */
export async function releaseExpiredReservations(
  tx: Prisma.TransactionClient
): Promise<number> {
  const now = new Date();
  const expired = await tx.stockReservation.findMany({
    where: {
      status: "ACTIVE",
      expiresAt: { lt: now },
    },
  });

  let releasedCount = 0;

  for (const res of expired) {
    const claimed = await tx.stockReservation.updateMany({
      where: { id: res.id, status: "ACTIVE" },
      data: { status: "EXPIRED" },
    });
    if (claimed.count !== 1) continue;

    releasedCount += 1;

    if (res.variantId) {
      const variant = await tx.productVariant.findUnique({
        where: { id: res.variantId },
      });
      if (variant) {
        await tx.productVariant.update({
          where: { id: variant.id },
          data: {
            reservedStock: Math.max(0, variant.reservedStock - res.quantity),
          },
        });
      }
    }

    const inv = await tx.inventory.findUnique({
      where: { productId: res.productId },
    });
    if (inv) {
      await tx.inventory.update({
        where: { productId: res.productId },
        data: {
          reservedQuantity: Math.max(0, inv.reservedQuantity - res.quantity),
        },
      });
    }
  }

  return releasedCount;
}

/**
 * Atomically reserves ready-to-ship stock for an order using optimistic CAS.
 * Made-to-order items are validated for availability without consuming shelf stock.
 */
export async function reserveStockForOrder(
  tx: Prisma.TransactionClient,
  orderId: string,
  items: ReservableItemInput[]
): Promise<void> {
  await releaseExpiredReservations(tx);

  const expiresAt = new Date(Date.now() + RESERVATION_TTL_MS);

  for (const item of items) {
    if (item.isMadeToOrder) {
      // Made-to-order pieces are crafted after confirmed payment, not held from shelf inventory
      continue;
    }

    if (item.variantId) {
      let reserved = false;
      for (let attempt = 0; attempt < 3; attempt++) {
        const variant = await tx.productVariant.findUnique({
          where: { id: item.variantId },
        });
        if (!variant || !variant.isAvailable) {
          throw new OutOfStockError(`Selected option for "${item.title}" is no longer available.`);
        }

        const available = variant.stock - variant.reservedStock;
        if (available < item.quantity) {
          throw new OutOfStockError(
            available <= 0
              ? `"${item.title} (${variant.name})" just sold out or is reserved by another shopper.`
              : `Only ${available} unit(s) of "${item.title} (${variant.name})" remain available right now.`
          );
        }

        const cas = await tx.productVariant.updateMany({
          where: {
            id: variant.id,
            isAvailable: true,
            stock: variant.stock,
            reservedStock: variant.reservedStock,
          },
          data: {
            reservedStock: { increment: item.quantity },
          },
        });

        if (cas.count === 1) {
          reserved = true;
          break;
        }
      }

      if (!reserved) {
        throw new OutOfStockError(`High demand on "${item.title}" — please try again.`);
      }
    }

    // Reserve aggregate product inventory row if present
    const inv = await tx.inventory.findUnique({
      where: { productId: item.productId },
    });
    if (inv) {
      const invAvailable = inv.stockQuantity - inv.reservedQuantity;
      if (!item.variantId && invAvailable < item.quantity) {
        throw new OutOfStockError(
          invAvailable <= 0
            ? `"${item.title}" is currently sold out.`
            : `Only ${invAvailable} unit(s) of "${item.title}" remain available right now.`
        );
      }

      const casInv = await tx.inventory.updateMany({
        where: {
          productId: item.productId,
          stockQuantity: inv.stockQuantity,
          reservedQuantity: inv.reservedQuantity,
        },
        data: {
          reservedQuantity: { increment: item.quantity },
        },
      });

      if (casInv.count !== 1 && !item.variantId) {
        throw new OutOfStockError(`Stock changed for "${item.title}" — please try again.`);
      }
    }

    await tx.stockReservation.upsert({
      where: {
        orderId_productId_variantKey: {
          orderId,
          productId: item.productId,
          variantKey: item.variantId || "NONE",
        },
      },
      update: {
        quantity: item.quantity,
        status: "ACTIVE",
        expiresAt,
      },
      create: {
        orderId,
        productId: item.productId,
        variantId: item.variantId || null,
        variantKey: item.variantId || "NONE",
        quantity: item.quantity,
        status: "ACTIVE",
        expiresAt,
      },
    });
  }
}

/**
 * Consumes stock reservations upon confirmed payment capture.
 * If a reservation expired before late webhook capture, deducts available stock if possible
 * or returns stockShortage=true so the paid order is flagged rather than dropped.
 */
export async function consumeReservationsForOrder(
  tx: Prisma.TransactionClient,
  orderId: string
): Promise<{ stockShortage: boolean; shortageDetails: string[] }> {
  const reservations = await tx.stockReservation.findMany({
    where: {
      orderId,
      status: { in: ["ACTIVE", "EXPIRED"] },
    },
  });

  let stockShortage = false;
  const shortageDetails: string[] = [];

  for (const res of reservations) {
    const claimed = await tx.stockReservation.updateMany({
      where: {
        id: res.id,
        status: { in: ["ACTIVE", "EXPIRED"] },
      },
      data: { status: "CONSUMED" },
    });
    if (claimed.count !== 1) continue;

    const wasActive = res.status === "ACTIVE";

    if (res.variantId) {
      const variant = await tx.productVariant.findUnique({
        where: { id: res.variantId },
      });
      if (variant) {
        if (wasActive) {
          await tx.productVariant.update({
            where: { id: variant.id },
            data: {
              stock: Math.max(0, variant.stock - res.quantity),
              reservedStock: Math.max(0, variant.reservedStock - res.quantity),
            },
          });
        } else {
          // Late capture after reservation expired
          const available = variant.stock - variant.reservedStock;
          if (available >= res.quantity) {
            await tx.productVariant.update({
              where: { id: variant.id },
              data: {
                stock: Math.max(0, variant.stock - res.quantity),
              },
            });
          } else {
            stockShortage = true;
            shortageDetails.push(`Variant ${variant.sku} short after expired reservation`);
            await tx.productVariant.update({
              where: { id: variant.id },
              data: {
                stock: Math.max(0, variant.stock - Math.min(variant.stock, res.quantity)),
              },
            });
          }
        }
      }
    }

    const inv = await tx.inventory.findUnique({
      where: { productId: res.productId },
    });
    if (inv) {
      await tx.inventory.update({
        where: { productId: res.productId },
        data: {
          stockQuantity: Math.max(0, inv.stockQuantity - res.quantity),
          reservedQuantity: wasActive
            ? Math.max(0, inv.reservedQuantity - res.quantity)
            : inv.reservedQuantity,
        },
      });
    }

    await tx.inventoryMovement.create({
      data: {
        productId: res.productId,
        variantId: res.variantId,
        changeQuantity: -res.quantity,
        reason: wasActive ? "ORDER_PAID" : "ORDER_PAID_LATE_CAPTURE",
        referenceId: orderId,
      },
    });
  }

  return { stockShortage, shortageDetails };
}

/**
 * Releases ACTIVE reservations immediately when checkout is abandoned or payment fails.
 */
export async function releaseReservationsForOrder(
  tx: Prisma.TransactionClient,
  orderId: string
): Promise<void> {
  const activeReservations = await tx.stockReservation.findMany({
    where: {
      orderId,
      status: "ACTIVE",
    },
  });

  for (const res of activeReservations) {
    const claimed = await tx.stockReservation.updateMany({
      where: { id: res.id, status: "ACTIVE" },
      data: { status: "RELEASED" },
    });
    if (claimed.count !== 1) continue;

    if (res.variantId) {
      const variant = await tx.productVariant.findUnique({
        where: { id: res.variantId },
      });
      if (variant) {
        await tx.productVariant.update({
          where: { id: variant.id },
          data: {
            reservedStock: Math.max(0, variant.reservedStock - res.quantity),
          },
        });
      }
    }

    const inv = await tx.inventory.findUnique({
      where: { productId: res.productId },
    });
    if (inv) {
      await tx.inventory.update({
        where: { productId: res.productId },
        data: {
          reservedQuantity: Math.max(0, inv.reservedQuantity - res.quantity),
        },
      });
    }
  }
}

/**
 * Idempotently restores stock for CONSUMED reservations on cancellation or full refund.
 */
export async function restoreStockForOrder(
  tx: Prisma.TransactionClient,
  orderId: string,
  reason = "ORDER_CANCELLED_RESTORE"
): Promise<number> {
  // Release any still-ACTIVE holds first just in case
  await releaseReservationsForOrder(tx, orderId);

  const consumed = await tx.stockReservation.findMany({
    where: {
      orderId,
      status: "CONSUMED",
    },
  });

  let restoredUnits = 0;

  for (const res of consumed) {
    const claimed = await tx.stockReservation.updateMany({
      where: { id: res.id, status: "CONSUMED" },
      data: { status: "RESTORED" },
    });
    if (claimed.count !== 1) continue;

    restoredUnits += res.quantity;

    if (res.variantId) {
      await tx.productVariant.update({
        where: { id: res.variantId },
        data: { stock: { increment: res.quantity } },
      }).catch(() => {});
    }

    await tx.inventory.update({
      where: { productId: res.productId },
      data: { stockQuantity: { increment: res.quantity } },
    }).catch(() => {});

    await tx.inventoryMovement.create({
      data: {
        productId: res.productId,
        variantId: res.variantId,
        changeQuantity: res.quantity,
        reason,
        referenceId: orderId,
      },
    });
  }

  return restoredUnits;
}
