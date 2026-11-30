import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    const productCount = await prisma.product.count({ where: { isArchived: false, isPublished: true } });
    return NextResponse.json({
      ok: true,
      database: process.env.DATABASE_URL?.startsWith("postgres") ? "postgresql" : "sqlite",
      products: productCount,
    });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: "Database connectivity check failed" },
      { status: 500 }
    );
  }
}
