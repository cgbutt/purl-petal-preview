import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-auth";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_BYTES,
  isObjectStorageConfigured,
  uploadProductImageToNeonStorage,
} from "@/lib/storage/neon-storage";

export async function POST(req: NextRequest) {
  const unauth = await requireAdminApi(req);
  if (unauth) return unauth;

  if (!isObjectStorageConfigured()) {
    return NextResponse.json(
      {
        success: false,
        error:
          "Image storage is not configured. Ensure Neon Object Storage AWS_* variables are set on the deployment.",
      },
      { status: 503 }
    );
  }

  try {
    const formData = await req.formData();
    const entries = [...formData.getAll("files"), ...formData.getAll("file")].filter(
      (item): item is File => item instanceof File && item.size > 0
    );

    if (entries.length === 0) {
      return NextResponse.json(
        { success: false, error: "Select at least one image file to upload." },
        { status: 400 }
      );
    }

    if (entries.length > 10) {
      return NextResponse.json(
        { success: false, error: "You can upload up to 10 images at a time." },
        { status: 400 }
      );
    }

    const uploaded = [];

    for (const file of entries) {
      if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
        return NextResponse.json(
          {
            success: false,
            error: `"${file.name}" has unsupported format (${file.type || "unknown"}). Allowed: JPG, PNG, WebP, GIF, AVIF.`,
          },
          { status: 400 }
        );
      }
      if (file.size > MAX_IMAGE_BYTES) {
        return NextResponse.json(
          {
            success: false,
            error: `"${file.name}" exceeds the 4 MB per-image limit. Please compress or resize it first.`,
          },
          { status: 400 }
        );
      }

      const arrayBuf = await file.arrayBuffer();
      const result = await uploadProductImageToNeonStorage({
        buffer: Buffer.from(arrayBuf),
        mimeType: file.type,
        originalName: file.name,
      });

      uploaded.push({
        ...result,
        originalName: file.name,
      });
    }

    return NextResponse.json({
      success: true,
      files: uploaded,
    });
  } catch (err: any) {
    console.error("Image upload error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Image upload failed." },
      { status: 400 }
    );
  }
}
