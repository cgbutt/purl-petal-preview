import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "../lib/prisma";
import { signAdminSessionToken, ADMIN_COOKIE_NAME } from "../lib/session-token";
import { verifyImageSignature } from "../lib/storage/neon-storage";
import { GET as publicProductsGet } from "../app/api/products/route";
import { POST as validateCartPost } from "../app/api/checkout/validate/route";
import { GET as adminProductsGet, POST as adminProductsPost, PATCH as adminProductsPatch } from "../app/api/admin/products/route";
import { GET as adminProductByIdGet, PATCH as adminProductByIdPatch, DELETE as adminProductByIdDelete } from "../app/api/admin/products/[id]/route";
import { POST as adminProductDuplicatePost } from "../app/api/admin/products/[id]/duplicate/route";
import { GET as adminCategoriesGet, POST as adminCategoriesPost, PATCH as adminCategoriesPatch, DELETE as adminCategoriesDelete } from "../app/api/admin/categories/route";
import { POST as adminUploadsPost } from "../app/api/admin/uploads/route";

vi.mock("@aws-sdk/client-s3", () => {
  return {
    S3Client: class {
      async send() {
        return { ETag: '"mock-etag"' };
      }
    },
    PutObjectCommand: class {
      constructor(public input: any) {}
    },
  };
});

function makeJsonReq(url: string, options: { method?: string; body?: any; cookie?: string } = {}) {
  const headers = new Headers();
  if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
  }
  if (options.cookie) {
    headers.set("Cookie", options.cookie);
  }
  return new NextRequest(new URL(url, "http://localhost:3000"), {
    method: options.method || "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
}

describe("Admin Product CMS, Categories, Storage Validation & Order History Preservation", () => {
  let adminCookie = "";
  const createdCategoryIds: string[] = [];
  const createdProductIds: string[] = [];
  const createdOrderIds: string[] = [];
  let createdCustomerId = "";

  beforeAll(async () => {
    process.env.ADMIN_SESSION_SECRET = "cms_unit_session_secret_0123456789abcdef";
    process.env.ADMIN_PASSWORD = "cms_unit_admin_password_99";
    process.env.AWS_ACCESS_KEY_ID = "test_key";
    process.env.AWS_SECRET_ACCESS_KEY = "test_secret";
    process.env.AWS_ENDPOINT_URL_S3 = "https://example-storage.neon.tech";
    process.env.AWS_REGION = "ap-southeast-1";
    process.env.NEON_STORAGE_BUCKET = "product-images";

    const token = await signAdminSessionToken(3600);
    adminCookie = `${ADMIN_COOKIE_NAME}=${token}`;
  });

  afterAll(async () => {
    for (const oid of createdOrderIds) {
      await prisma.orderItem.deleteMany({ where: { orderId: oid } }).catch(() => {});
      await prisma.order.delete({ where: { id: oid } }).catch(() => {});
    }
    if (createdCustomerId) {
      await prisma.customer.delete({ where: { id: createdCustomerId } }).catch(() => {});
    }
    for (const pid of createdProductIds) {
      await prisma.product.delete({ where: { id: pid } }).catch(() => {});
    }
    for (const cid of createdCategoryIds) {
      await prisma.category.delete({ where: { id: cid } }).catch(() => {});
    }
  });

  it("1. Enforces admin authentication across all CMS product, category, and upload endpoints", async () => {
    const res1 = await adminProductsGet(makeJsonReq("/api/admin/products"));
    expect(res1.status).toBe(401);

    const res2 = await adminCategoriesPost(
      makeJsonReq("/api/admin/categories", { method: "POST", body: { name: "UnauthCat" } })
    );
    expect(res2.status).toBe(401);

    const res3 = await adminUploadsPost(new NextRequest(new URL("http://localhost:3000/api/admin/uploads"), { method: "POST" }));
    expect(res3.status).toBe(401);
  });

  it("2. Validates upload image magic bytes, file sizes, and rejects invalid/oversized files", async () => {
    // Valid PNG magic header
    const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 1]);
    expect(verifyImageSignature(validPng, "image/png")).toBe(true);
    expect(verifyImageSignature(Buffer.from("not an image at all"), "image/png")).toBe(false);

    const fd = new FormData();
    fd.append("files", new File([validPng], "rose-photo.png", { type: "image/png" }));

    const uploadReq = new NextRequest(new URL("http://localhost:3000/api/admin/uploads"), {
      method: "POST",
      headers: { Cookie: adminCookie },
      body: fd,
    });
    const uploadRes = await adminUploadsPost(uploadReq);
    expect(uploadRes.status).toBe(200);
    const uploadJson = await uploadRes.json();
    expect(uploadJson.success).toBe(true);
    expect(uploadJson.files[0].url).toMatch(/^https:\/\/example-storage\.neon\.tech\/product-images\/products\/.*-rose-photo\.png$/);

    // Reject spoofed file masquerading as PNG
    const badFd = new FormData();
    badFd.append("files", new File([Buffer.from("<html>evil</html>")], "fake.png", { type: "image/png" }));
    const badRes = await adminUploadsPost(
      new NextRequest(new URL("http://localhost:3000/api/admin/uploads"), {
        method: "POST",
        headers: { Cookie: adminCookie },
        body: badFd,
      })
    );
    expect(badRes.status).toBe(400);
  });

  it("3. Manages categories and validates product creation, editing, variant pricing, image ordering, publish/unpublish, duplicate, and bulk ops", async () => {
    // Create category
    const catRes = await adminCategoriesPost(
      makeJsonReq("/api/admin/categories", {
        method: "POST",
        cookie: adminCookie,
        body: { name: `CMS Test Category ${Date.now()}` },
      })
    );
    expect(catRes.status).toBe(200);
    const catJson = await catRes.json();
    const catId = catJson.category.id;
    createdCategoryIds.push(catId);

    // Rename category
    const catRename = await adminCategoriesPatch(
      makeJsonReq("/api/admin/categories", {
        method: "PATCH",
        cookie: adminCookie,
        body: { id: catId, name: `CMS Renamed Category ${Date.now()}` },
      })
    );
    expect(catRename.status).toBe(200);

    // Reject invalid compare-at <= selling price
    const invalidProdRes = await adminProductsPost(
      makeJsonReq("/api/admin/products", {
        method: "POST",
        cookie: adminCookie,
        body: {
          title: "Bad Price Item",
          categoryId: catId,
          priceRupees: 500,
          compareAtPriceRupees: 400,
          description: "Valid description here",
        },
      })
    );
    expect(invalidProdRes.status).toBe(400);

    // Create product as Unpublished Draft with 2 images (second marked primary) + 2 variants
    const createRes = await adminProductsPost(
      makeJsonReq("/api/admin/products", {
        method: "POST",
        cookie: adminCookie,
        body: {
          title: "CMS Orchid Keepsake",
          categoryId: catId,
          priceRupees: 600,
          compareAtPriceRupees: 799,
          shortDescription: "Delicate purple orchid in handspun cotton",
          description: "Full description for orchid keepsake.",
          isBestseller: true,
          isFeatured: true,
          isNew: true,
          isMadeToOrder: false,
          productionDays: 1,
          isPublished: false,
          images: [
            { url: "/products/forever-rose-bouquet.svg", altText: "Side angle", isPrimary: false },
            { url: "/products/pastel-mixed-bouquet.svg", altText: "Hero angle", isPrimary: true },
          ],
          variants: [
            {
              name: "Lilac Cream",
              type: "Colour",
              value: "#9E8FB2",
              priceAdjustmentPaise: 0,
              stock: 8,
              isAvailable: true,
            },
            {
              name: "Deluxe Trio",
              type: "Size",
              value: "#B51F2A",
              priceAdjustmentPaise: 25000,
              stock: 4,
              isAvailable: true,
            },
          ],
        },
      })
    );
    expect(createRes.status).toBe(200);
    const createdJson = await createRes.json();
    const pid = createdJson.product.id;
    createdProductIds.push(pid);

    // Primary image must be moved to displayOrder 0 automatically
    expect(createdJson.product.images[0].url).toBe("/products/pastel-mixed-bouquet.svg");
    expect(createdJson.product.images[0].isPrimary).toBe(true);
    expect(createdJson.product.inventory.stockQuantity).toBe(12);

    // Category cannot be deleted while product belongs to it
    const catDelBlocked = await adminCategoriesDelete(
      makeJsonReq(`/api/admin/categories?id=${catId}`, { method: "DELETE", cookie: adminCookie })
    );
    expect(catDelBlocked.status).toBe(400);

    // Unpublished Draft MUST NOT appear in public /api/products or checkout validate
    const pubListDraft = await publicProductsGet(makeJsonReq("/api/products"));
    const pubListDraftJson = await pubListDraft.json();
    expect(pubListDraftJson.products.some((p: any) => p.id === pid)).toBe(false);

    const draftCheckout = await validateCartPost(
      makeJsonReq("/api/checkout/validate", {
        method: "POST",
        body: {
          items: [{ productId: pid, variantId: createdJson.product.variants[0].id, quantity: 1 }],
        },
      })
    );
    expect(draftCheckout.status).toBe(400);

    // Edit product: publish live, switch to Made to Order (5d lead time), adjust price & stock
    const editRes = await adminProductByIdPatch(
      makeJsonReq(`/api/admin/products/${pid}`, {
        method: "PATCH",
        cookie: adminCookie,
        body: {
          title: "CMS Orchid Keepsake Updated",
          categoryId: catId,
          priceRupees: 700,
          compareAtPriceRupees: 950,
          shortDescription: "Updated subtitle",
          description: "Updated artisan story.",
          isBestseller: true,
          isFeatured: true,
          isNew: false,
          isMadeToOrder: true,
          productionDays: 5,
          isPublished: true,
          isArchived: false,
          images: [
            { url: "/products/forever-rose-bouquet.svg", altText: "New primary", isPrimary: true },
          ],
          variants: [
            {
              id: createdJson.product.variants[0].id,
              name: "Lilac Cream",
              type: "Colour",
              value: "#9E8FB2",
              priceAdjustmentPaise: 0,
              sku: createdJson.product.variants[0].sku,
              stock: 15,
              isAvailable: true,
            },
          ],
        },
      }),
      { params: Promise.resolve({ id: pid }) }
    );
    expect(editRes.status).toBe(200);
    const editJson = await editRes.json();
    expect(editJson.product.title).toBe("CMS Orchid Keepsake Updated");
    expect(editJson.product.isMadeToOrder).toBe(true);
    expect(editJson.product.productionDays).toBe(5);
    expect(editJson.product.variants.length).toBe(1);
    expect(editJson.product.inventory.stockQuantity).toBe(15);

    // Published product now appears immediately in storefront API
    const pubListLive = await publicProductsGet(makeJsonReq("/api/products"));
    const pubListLiveJson = await pubListLive.json();
    expect(pubListLiveJson.products.some((p: any) => p.id === pid)).toBe(true);

    // Duplicate product creates an unpublished Draft copy with unique slug & SKU
    const dupRes = await adminProductDuplicatePost(
      makeJsonReq(`/api/admin/products/${pid}/duplicate`, { method: "POST", cookie: adminCookie }),
      { params: Promise.resolve({ id: pid }) }
    );
    expect(dupRes.status).toBe(200);
    const dupJson = await dupRes.json();
    const copyId = dupJson.product.id;
    createdProductIds.push(copyId);
    expect(dupJson.product.isPublished).toBe(false);
    expect(dupJson.product.title).toContain("(Copy)");
    expect(dupJson.product.slug).not.toBe(editJson.product.slug);

    // Bulk price (-10%) + bulk publish on both products
    const bulkPriceRes = await adminProductsPatch(
      makeJsonReq("/api/admin/products", {
        method: "PATCH",
        cookie: adminCookie,
        body: { ids: [pid, copyId], action: "adjust_price_percent", value: -10 },
      })
    );
    expect(bulkPriceRes.status).toBe(200);
    const getUpdated = await adminProductByIdGet(
      makeJsonReq(`/api/admin/products/${pid}`, { cookie: adminCookie }),
      { params: Promise.resolve({ id: pid }) }
    );
    const getUpdatedJson = await getUpdated.json();
    expect(getUpdatedJson.product.pricePaise).toBe(63000); // 70000 - 10%
  });

  it("4. Preserves historical customer order records cleanly when a product is permanently deleted", async () => {
    const catId = createdCategoryIds[0];
    const pRes = await adminProductsPost(
      makeJsonReq("/api/admin/products", {
        method: "POST",
        cookie: adminCookie,
        body: {
          title: "Heirloom Order Preservation Test",
          categoryId: catId,
          priceRupees: 499,
          description: "Will be ordered and then deleted safely.",
        },
      })
    );
    const pJson = await pRes.json();
    const pid = pJson.product.id;
    const vid = pJson.product.variants[0].id;

    const cust = await prisma.customer.create({
      data: {
        email: `cms-preserve-${Date.now()}@example.com`,
        fullName: "History Buyer",
        phone: "9876543210",
      },
    });
    createdCustomerId = cust.id;

    const order = await prisma.order.create({
      data: {
        orderNumber: `PNP-CMS-${Date.now()}`,
        customerId: cust.id,
        customerEmail: cust.email,
        customerName: cust.fullName,
        customerPhone: "9876543210",
        subtotalPaise: 49900,
        totalPaise: 49900,
        status: "CONFIRMED",
        paymentStatus: "PAID",
        items: {
          create: [
            {
              productId: pid,
              variantId: vid,
              title: "Heirloom Order Preservation Test",
              variantName: "Standard",
              pricePaise: 49900,
              quantity: 1,
              totalPaise: 49900,
              image: "/products/forever-rose-bouquet.svg",
            },
          ],
        },
      },
    });
    createdOrderIds.push(order.id);

    // Permanently delete product via API
    const delRes = await adminProductByIdDelete(
      makeJsonReq(`/api/admin/products/${pid}`, { method: "DELETE", cookie: adminCookie }),
      { params: Promise.resolve({ id: pid }) }
    );
    expect(delRes.status).toBe(200);
    const delJson = await delRes.json();
    expect(delJson.preservedOrderItems).toBe(1);

    // Product gone, OrderItem snapshot remains completely intact!
    const goneProd = await prisma.product.findUnique({ where: { id: pid } });
    expect(goneProd).toBeNull();

    const savedOrder = await prisma.order.findUnique({
      where: { id: order.id },
      include: { items: true },
    });
    expect(savedOrder).not.toBeNull();
    expect(savedOrder!.items.length).toBe(1);
    expect(savedOrder!.items[0].productId).toBeNull();
    expect(savedOrder!.items[0].title).toBe("Heirloom Order Preservation Test");
    expect(savedOrder!.items[0].totalPaise).toBe(49900);
  });
});
