/**
 * Safe SQLite -> PostgreSQL migration & verification utility (Windows/Linux safe).
 * Usage:
 *   TARGET_POSTGRES_URL="postgresql://..." node scripts/migrate-sqlite-to-postgres.mjs
 */
import fs from "fs";
import path from "path";
import { execSync } from "child_process";

const root = path.resolve(import.meta.dirname, "..");

async function main() {
  const targetPostgresUrl = process.env.TARGET_POSTGRES_URL?.trim();
  if (!targetPostgresUrl || !targetPostgresUrl.startsWith("postgres")) {
    console.error("Set TARGET_POSTGRES_URL=postgresql://... to run migration.");
    process.exit(1);
  }

  // 1. Backup SQLite DB automatically
  const sqlitePath = path.join(root, "prisma", "dev.db");
  const backupDir = path.join(root, "backups");
  fs.mkdirSync(backupDir, { recursive: true });
  if (fs.existsSync(sqlitePath)) {
    const backupFile = path.join(backupDir, `dev.db.pg-migration.${Date.now()}.bak`);
    fs.copyFileSync(sqlitePath, backupFile);
    console.log(`✓ Backed up SQLite DB to ${backupFile}`);
  }

  const snapshotPath = path.join(backupDir, "sqlite-export-snapshot.json");

  // 2. Step A (Child process with SQLite client): export catalogue & counts cleanly
  execSync("node scripts/prepare-db.cjs && npx prisma generate", {
    cwd: root,
    env: { ...process.env, DATABASE_URL: "file:./dev.db" },
    stdio: "inherit",
  });

  const exportScript = `
    const fs = require("fs");
    const { PrismaClient } = require("@prisma/client");
    const p = new PrismaClient();
    (async () => {
      const [categories, products, coupons, settings] = await Promise.all([
        p.category.findMany(),
        p.product.findMany({ include: { images: true, variants: true, inventory: true } }),
        p.coupon.findMany(),
        p.storeSetting.findMany(),
      ]);
      const summary = {
        categories: categories.length,
        products: products.length,
        variants: products.reduce((s, x) => s + x.variants.length, 0),
        inventories: products.filter((x) => x.inventory).length,
        pricePaiseSum: products.reduce((s, x) => s + x.pricePaise, 0),
        variantStockSum: products.reduce((s, x) => s + x.variants.reduce((vs, v) => vs + v.stock, 0), 0),
      };
      fs.writeFileSync(${JSON.stringify(snapshotPath)}, JSON.stringify({ summary, categories, products, coupons, settings }, null, 2));
      console.log("Source SQLite counts:", summary);
      await p.$disconnect();
    })();
  `;
  execSync("node", {
    cwd: root,
    input: exportScript,
    stdio: ["pipe", "inherit", "inherit"],
    env: { ...process.env, DATABASE_URL: "file:./dev.db" },
  });

  // 3. Step B (Child process with PostgreSQL client): push schema, upsert catalogue, verify counts
  const directPgUrl = targetPostgresUrl.includes("-pooler")
    ? targetPostgresUrl.replace("-pooler.", ".")
    : targetPostgresUrl;
  const runtimePgUrl =
    targetPostgresUrl.includes("-pooler") && !targetPostgresUrl.includes("pgbouncer=")
      ? `${targetPostgresUrl}${targetPostgresUrl.includes("?") ? "&" : "?"}pgbouncer=true&connect_timeout=15`
      : targetPostgresUrl;

  const envPg = { ...process.env, DATABASE_URL: directPgUrl };
  execSync("node scripts/prepare-db.cjs && npx prisma db push --skip-generate && npx prisma generate", {
    cwd: root,
    env: envPg,
    stdio: "inherit",
  });

  const importScript = `
    const fs = require("fs");
    const { PrismaClient } = require("@prisma/client");
    const data = JSON.parse(fs.readFileSync(${JSON.stringify(snapshotPath)}, "utf8"));
    const pg = new PrismaClient({ datasources: { db: { url: process.env.PG_IMPORT_URL } } });
    (async () => {
      for (const cat of data.categories) {
        await pg.category.upsert({
          where: { id: cat.id },
          update: { name: cat.name, slug: cat.slug, description: cat.description, displayOrder: cat.displayOrder },
          create: cat,
        });
      }
      for (const prod of data.products) {
        const { images, variants, inventory, ...productData } = prod;
        await pg.product.upsert({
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
          await pg.productImage.upsert({
            where: { id: img.id },
            update: { url: img.url, altText: img.altText, isPrimary: img.isPrimary },
            create: img,
          });
        }
        for (const v of variants) {
          await pg.productVariant.upsert({
            where: { id: v.id },
            update: { stock: v.stock, priceAdjustmentPaise: v.priceAdjustmentPaise, isAvailable: v.isAvailable },
            create: v,
          });
        }
        if (inventory) {
          await pg.inventory.upsert({
            where: { productId: prod.id },
            update: { stockQuantity: inventory.stockQuantity, reservedQuantity: inventory.reservedQuantity },
            create: inventory,
          });
        }
      }
      for (const coupon of data.coupons) {
        await pg.coupon.upsert({
          where: { code: coupon.code },
          update: {
            isActive: coupon.isActive,
            discountPaise: coupon.discountPaise,
            discountPercentage: coupon.discountPercentage,
            minSpendPaise: coupon.minSpendPaise,
            freeShipping: coupon.freeShipping,
          },
          create: coupon,
        });
      }
      for (const s of data.settings) {
        await pg.storeSetting.upsert({
          where: { key: s.key },
          update: { value: s.value },
          create: s,
        });
      }
      const pgProducts = await pg.product.findMany({ include: { variants: true, inventory: true } });
      const pgSummary = {
        categories: await pg.category.count(),
        products: pgProducts.length,
        variants: pgProducts.reduce((s, p) => s + p.variants.length, 0),
        inventories: pgProducts.filter((p) => p.inventory).length,
        pricePaiseSum: pgProducts.reduce((s, p) => s + p.pricePaise, 0),
        variantStockSum: pgProducts.reduce((s, p) => s + p.variants.reduce((vs, v) => vs + v.stock, 0), 0),
      };
      console.log("Target Neon PostgreSQL counts:", pgSummary);
      if (JSON.stringify(data.summary) !== JSON.stringify(pgSummary)) {
        throw new Error("Count verification mismatch between SQLite and Neon PostgreSQL!");
      }
      console.log("✓ Verified 100% count match for categories, products, variants, prices, and inventory!");
      await pg.$disconnect();
    })();
  `;
  execSync("node", {
    cwd: root,
    input: importScript,
    stdio: ["pipe", "inherit", "inherit"],
    env: { ...process.env, PG_IMPORT_URL: runtimePgUrl },
  });

  // 4. Restore SQLite schema provider cleanly for local dev/tests
  execSync("node scripts/prepare-db.cjs && npx prisma generate", {
    cwd: root,
    env: { ...process.env, DATABASE_URL: "file:./dev.db" },
    stdio: "inherit",
  });

  // Clean temporary snapshot containing only non-PII catalogue data
  fs.rmSync(snapshotPath, { force: true });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
