import crypto from "crypto";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

export const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB (fits within Vercel serverless limit)

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

function getStorageEnv() {
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID?.trim() || "";
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY?.trim() || "";
  const endpoint = process.env.AWS_ENDPOINT_URL_S3?.trim() || "";
  const region = process.env.AWS_REGION?.trim() || "ap-southeast-1";
  const bucket = process.env.NEON_STORAGE_BUCKET?.trim() || "product-images";

  return { accessKeyId, secretAccessKey, endpoint, region, bucket };
}

export function isObjectStorageConfigured(): boolean {
  const cfg = getStorageEnv();
  return Boolean(cfg.accessKeyId && cfg.secretAccessKey && cfg.endpoint && cfg.bucket);
}

/**
 * Verifies real binary magic bytes so renamed non-image files are rejected.
 */
export function verifyImageSignature(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) return false;

  if (mimeType === "image/jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === "image/png") {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === "image/gif") {
    const hdr = buffer.subarray(0, 6).toString("ascii");
    return hdr === "GIF87a" || hdr === "GIF89a";
  }
  if (mimeType === "image/webp") {
    return (
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  if (mimeType === "image/avif") {
    return buffer.subarray(4, 8).toString("ascii") === "ftyp";
  }
  return false;
}

function sanitizeBaseName(name: string): string {
  return name
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "creation";
}

export async function uploadProductImageToNeonStorage(params: {
  buffer: Buffer;
  mimeType: string;
  originalName: string;
}) {
  const cfg = getStorageEnv();
  if (!cfg.accessKeyId || !cfg.secretAccessKey || !cfg.endpoint || !cfg.bucket) {
    throw new Error(
      "Neon Object Storage is not configured. Check AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_ENDPOINT_URL_S3, and NEON_STORAGE_BUCKET."
    );
  }

  if (!ALLOWED_IMAGE_MIME_TYPES.has(params.mimeType)) {
    throw new Error("Unsupported file type. Please upload JPEG, PNG, WebP, GIF, or AVIF images.");
  }

  if (params.buffer.length === 0 || params.buffer.length > MAX_IMAGE_BYTES) {
    throw new Error("Image size must be between 1 byte and 4 MB.");
  }

  if (!verifyImageSignature(params.buffer, params.mimeType)) {
    throw new Error("File contents do not match a valid image header.");
  }

  const ext = MIME_TO_EXT[params.mimeType] || "jpg";
  const uniqueId = crypto.randomBytes(6).toString("hex");
  const cleanName = sanitizeBaseName(params.originalName);
  const key = `products/${Date.now()}-${uniqueId}-${cleanName}.${ext}`;

  const s3 = new S3Client({
    region: cfg.region,
    endpoint: cfg.endpoint,
    forcePathStyle: true,
    credentials: {
      accessKeyId: cfg.accessKeyId,
      secretAccessKey: cfg.secretAccessKey,
    },
  });

  await s3.send(
    new PutObjectCommand({
      Bucket: cfg.bucket,
      Key: key,
      Body: params.buffer,
      ContentType: params.mimeType,
      CacheControl: "public, max-age=31536000, immutable",
    })
  );

  const publicUrl = `${cfg.endpoint.replace(/\/$/, "")}/${cfg.bucket}/${key}`;

  return {
    url: publicUrl,
    key,
    sizeBytes: params.buffer.length,
    contentType: params.mimeType,
  };
}
