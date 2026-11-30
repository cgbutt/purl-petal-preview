import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/admin-auth";
import { toSlug } from "@/lib/product-cms";

export async function GET(req: NextRequest) {
  const unauth = await requireAdminApi(req);
  if (unauth) return unauth;

  try {
    const categories = await prisma.category.findMany({
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      include: {
        _count: { select: { products: true } },
      },
    });
    return NextResponse.json({ success: true, categories });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

const createCatSchema = z.object({
  name: z.string().trim().min(2, "Category name must be at least 2 characters").max(60),
  description: z.string().trim().max(240).optional().default(""),
  displayOrder: z.coerce.number().int().min(0).max(999).optional().default(0),
});

export async function POST(req: NextRequest) {
  const unauth = await requireAdminApi(req);
  if (unauth) return unauth;

  try {
    const raw = await req.json();
    const parsed = createCatSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || "Invalid category data." },
        { status: 400 }
      );
    }

    const baseSlug = toSlug(parsed.data.name);
    const dup = await prisma.category.findFirst({
      where: { OR: [{ name: parsed.data.name }, { slug: baseSlug }] },
    });
    if (dup) {
      return NextResponse.json(
        { success: false, error: `A category named "${dup.name}" already exists.` },
        { status: 409 }
      );
    }

    const category = await prisma.category.create({
      data: {
        name: parsed.data.name,
        slug: baseSlug,
        description: parsed.data.description || null,
        displayOrder: parsed.data.displayOrder,
      },
      include: { _count: { select: { products: true } } },
    });

    await prisma.auditLog.create({
      data: {
        action: "CATEGORY_CREATED",
        entityType: "CATEGORY",
        entityId: category.id,
        details: `Created category "${category.name}" (/${category.slug}).`,
        performedBy: "admin",
      },
    });

    return NextResponse.json({ success: true, category });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

const updateCatSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2).max(60).optional(),
  description: z.string().trim().max(240).nullable().optional(),
  displayOrder: z.coerce.number().int().min(0).max(999).optional(),
});

export async function PATCH(req: NextRequest) {
  const unauth = await requireAdminApi(req);
  if (unauth) return unauth;

  try {
    const raw = await req.json();
    const parsed = updateCatSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: "Invalid category update." }, { status: 400 });
    }

    const { id, name, description, displayOrder } = parsed.data;
    const data: Record<string, any> = {};
    if (name !== undefined) {
      data.name = name;
      data.slug = toSlug(name);
    }
    if (description !== undefined) data.description = description;
    if (displayOrder !== undefined) data.displayOrder = displayOrder;

    const category = await prisma.category.update({
      where: { id },
      data,
      include: { _count: { select: { products: true } } },
    });

    return NextResponse.json({ success: true, category });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const unauth = await requireAdminApi(req);
  if (unauth) return unauth;

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id")?.trim();
    if (!id) {
      return NextResponse.json({ success: false, error: "Category id is required." }, { status: 400 });
    }

    const cat = await prisma.category.findUnique({
      where: { id },
      include: { _count: { select: { products: true } } },
    });
    if (!cat) {
      return NextResponse.json({ success: false, error: "Category not found." }, { status: 404 });
    }
    if (cat._count.products > 0) {
      return NextResponse.json(
        {
          success: false,
          error: `Cannot delete "${cat.name}" while ${cat._count.products} product(s) still belong to it. Move those products to another category first.`,
        },
        { status: 400 }
      );
    }

    await prisma.category.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
