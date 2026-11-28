const fs = require("fs");
const path = require("path");

const schemaPath = path.resolve(__dirname, "..", "prisma", "schema.prisma");
const dbUrl = process.env.DATABASE_URL || "file:./dev.db";
const isPostgres =
  dbUrl.startsWith("postgres://") || dbUrl.startsWith("postgresql://");
const targetProvider = isPostgres ? "postgresql" : "sqlite";

let schema = fs.readFileSync(schemaPath, "utf8");

if (isPostgres && process.env.DATABASE_URL_UNPOOLED?.trim()) {
  schema = schema.replace(
    /datasource db \{[\s\S]*?\}/,
    `datasource db {\n  provider  = "postgresql"\n  url       = env("DATABASE_URL")\n  directUrl = env("DATABASE_URL_UNPOOLED")\n}`
  );
} else {
  schema = schema.replace(
    /datasource db \{[\s\S]*?\}/,
    `datasource db {\n  provider = "${targetProvider}"\n  url      = env("DATABASE_URL")\n}`
  );
}

fs.writeFileSync(schemaPath, schema, "utf8");
console.log(`[prepare-db] Datasource provider configured as "${targetProvider}"`);
