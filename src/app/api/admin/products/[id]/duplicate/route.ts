import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-auth";
import { duplicateProductInDb } from "@/lib/product-cms";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const unauth = await requireAdminApi(req);
  if (unauth) return unauth;

  try {
    const { id } = await params;
    const product = await duplicateProductInDb(id);
    return NextResponse.json({
      success: true,
      product,
      message: `Created draft copy "${product.title}".`,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to duplicate product." },
      { status: err?.message === "Product not found." ? 404 : 400 }
    );
  }
}
