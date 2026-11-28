const fs = require("fs");
const path = require("path");

const schemaPath = path.resolve(__dirname, "..", "prisma", "schema.prisma");
const dbUrl = process.env.DATABASE_URL || "file:./dev.db";
const targetProvider =
  dbUrl.startsWith("postgres://") || dbUrl.startsWith("postgresql://")
    ? "postgresql"
    : "sqlite";

const schema = fs.readFileSync(schemaPath, "utf8");
const updated = schema.replace(
  /provider\s*=\s*"(sqlite|postgresql)"/,
  `provider = "${targetProvider}"`
);

if (updated !== schema) {
  fs.writeFileSync(schemaPath, updated, "utf8");
  console.log(`[prepare-db] Updated prisma/schema.prisma datasource provider to "${targetProvider}"`);
} else {
  console.log(`[prepare-db] Datasource provider already "${targetProvider}"`);
}
