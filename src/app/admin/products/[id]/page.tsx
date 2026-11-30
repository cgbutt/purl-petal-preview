import Link from "next/link";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { ProductEditor } from "@/components/admin/ProductEditor";
import { getAdminProductEditorData } from "@/lib/admin-products-queries";

export const dynamic = "force-dynamic";

export default async function EditAdminProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { product, categories, storageConfigured } = await getAdminProductEditorData(id);

  if (!product) {
    return (
      <AdminLayout>
        <div className="py-20 text-center space-y-3">
          <h1 className="font-serif text-2xl text-charcoal">Product not found</h1>
          <p className="text-xs text-charcoal-muted">
            This creation may have been deleted or the URL is incorrect.
          </p>
          <Link
            href="/admin/products"
            className="inline-block px-4 py-2 bg-charcoal text-cream text-xs rounded-lg"
          >
            Back to Products
          </Link>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <ProductEditor
        mode="edit"
        productId={id}
        initialProduct={product}
        initialCategories={categories}
        initialStorageConfigured={storageConfigured}
      />
    </AdminLayout>
  );
}
