/**
 * Safe SQLite -> PostgreSQL migration & verification utility.
 * Usage:
 *   1. Backup SQLite DB automatically before export
 *   2. TARGET_POSTGRES_URL="postgresql://..." node scripts/migrate-sqlite-to-postgres.mjs
 *
 * Verifies Category, Product, Variant, Price sum, and Inventory counts match 100%.
 */
import fs from "fs";
import path from "path";
import { execSync } from "child_process";
import { PrismaClient } from "@prisma/client";

const root = path.resolve(import.meta.dirname, "..");

async function main() {
  const targetPostgresUrl = process.env.TARGET_POSTGRES_URL?.trim();
  if (!targetPostgresUrl || !targetPostgresUrl.startsWith("postgres")) {
    console.error("Set TARGET_POSTGRES_URL=postgresql://... to run migration.");
    process.exit(1);
  }

  // 1. Backup SQLite DB before doing anything
  const sqlitePath = path.join(root, "prisma", "dev.db");
  if (fs.existsSync(sqlitePath)) {
    const backupDir = path.join(root, "backups");
    fs.mkdirSync(backupDir, { recursive: true });
    const backupFile = path.join(backupDir, `dev.db.pg-migration.${Date.now()}.bak`);
    fs.copyFileSync(sqlitePath, backupFile);
    console.log(`✓ Backed up SQLite DB to ${backupFile}`);
  }

  // 2. Read authoritative catalogue counts & data from SQLite
  const sqlitePrisma = new PrismaClient();
  const [categories, products, coupons, settings] = await Promise.all([
    sqlitePrisma.category.findMany(),
    sqlitePrisma.product.findMany({
      include: { images: true, variants: true, inventory: true },
    }),
    sqlitePrisma.coupon.findMany(),
    sqlitePrisma.storeSetting.findMany(),
  ]);

  const sqliteSummary = {
    categories: categories.length,
    products: products.length,
    variants: products.reduce((s, p) => s + p.variants.length, 0),
    inventories: products.filter((p) => p.inventory).length,
    pricePaiseSum: products.reduce((s, p) => s + p.pricePaise, 0),
    variantStockSum: products.reduce(
      (s, p) => s + p.variants.reduce((vs, v) => vs + v.stock, 0),
      0
    ),
  };
  await sqlitePrisma.$disconnect();
  console.log("Source SQLite counts:", sqliteSummary);

  // 3. Switch schema to PostgreSQL temporarily, push schema, migrate data, and verify
  const envPg = { ...process.env, DATABASE_URL: targetPostgresUrl };
  execSync("node scripts/prepare-db.cjs", { cwd: root, env: envPg, stdio: "inherit" });
  execSync("npx prisma db push --skip-generate", { cwd: root, env: envPg, stdio: "inherit" });
  execSync("npx prisma generate", { cwd: root, env: envPg, stdio: "inherit" });

  const { PrismaClient: PgClient } = await import("@prisma/client");
  const pgPrisma = new PgClient({ datasources: { db: { url: targetPostgresUrl } } });

  for (const cat of categories) {
    await pgPrisma.category.upsert({
      where: { id: cat.id },
      update: { name: cat.name, slug: cat.slug, description: cat.description, displayOrder: cat.displayOrder },
      create: cat,
    });
  }

  for (const prod of products) {
    const { images, variants, inventory, ...productData } = prod;
    await pgPrisma.product.upsert({
      where: { id: prod.id },
      update: {
        title: prod.title,
        pricePaise: prod.pricePaise,
        compareAtPricePaise: prod.compareAtPricePaise,
        isMadeToOrder: prod.isMadeToOrder,
        productionDays: prod.productionDays,
        isArchived: prod.isArchived,
      },
      create: productData,
    });

    for (const img of images) {
      await pgPrisma.productImage.upsert({
        where: { id: img.id },
        update: { url: img.url, altText: img.altText, isPrimary: img.isPrimary },
        create: img,
      });
    }

    for (const v of variants) {
      await pgPrisma.productVariant.upsert({
        where: { id: v.id },
        update: { stock: v.stock, priceAdjustmentPaise: v.priceAdjustmentPaise, isAvailable: v.isAvailable },
        create: v,
      });
    }

    if (inventory) {
      await pgPrisma.inventory.upsert({
        where: { productId: prod.id },
        update: { stockQuantity: inventory.stockQuantity, reservedQuantity: inventory.reservedQuantity },
        create: inventory,
      });
    }
  }

  for (const coupon of coupons) {
    await pgPrisma.coupon.upsert({
      where: { code: coupon.code },
      update: { isActive: coupon.isActive, discountPaise: coupon.discountPaise, discountPercentage: coupon.discountPercentage },
      create: coupon,
    });
  }

  for (const s of settings) {
    await pgPrisma.storeSetting.upsert({
      where: { key: s.key },
      update: { value: s.value },
      create: s,
    });
  }

  // 4. Verify destination counts
  const pgProducts = await pgPrisma.product.findMany({ include: { variants: true, inventory: true } });
  const pgSummary = {
    categories: await pgPrisma.category.count(),
    products: pgProducts.length,
    variants: pgProducts.reduce((s, p) => s + p.variants.length, 0),
    inventories: pgProducts.filter((p) => p.inventory).length,
    pricePaiseSum: pgProducts.reduce((s, p) => s + p.pricePaise, 0),
    variantStockSum: pgProducts.reduce(
      (s, p) => s + p.variants.reduce((vs, v) => vs + v.stock, 0),
      0
    ),
  };
  await pgPrisma.$disconnect();

  // Restore sqlite schema provider for local dev
  execSync("node scripts/prepare-db.cjs && npx prisma generate", {
    cwd: root,
    env: { ...process.env, DATABASE_URL: "file:./dev.db" },
    stdio: "inherit",
  });

  console.log("Target PostgreSQL counts:", pgSummary);
  if (JSON.stringify(sqliteSummary) !== JSON.stringify(pgSummary)) {
    throw new Error("Count verification mismatch between SQLite and PostgreSQL!");
  }
  console.log("✓ Migration verified: all product, variant, price, and inventory counts match!");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
