import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function resolveDatabaseUrl(): string | undefined {
  const raw = process.env.DATABASE_URL?.trim();
  if (!raw) return undefined;

  // Neon pooled endpoints (-pooler) require pgbouncer=true for Prisma prepared statements
  if (
    (raw.startsWith("postgres://") || raw.startsWith("postgresql://")) &&
    raw.includes("-pooler") &&
    !raw.includes("pgbouncer=")
  ) {
    const sep = raw.includes("?") ? "&" : "?";
    return `${raw}${sep}pgbouncer=true&connect_timeout=15`;
  }
  return raw;
}

const resolvedUrl = resolveDatabaseUrl();

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(resolvedUrl ? { datasources: { db: { url: resolvedUrl } } } : {}),
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

export const NEON_TX_OPTIONS = {
  maxWait: 10000,
  timeout: 20000,
} as const;

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
