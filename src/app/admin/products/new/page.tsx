import { AdminLayout } from "@/components/admin/AdminLayout";
import { ProductEditor } from "@/components/admin/ProductEditor";
import { getAdminProductEditorData } from "@/lib/admin-products-queries";

export const dynamic = "force-dynamic";

export default async function NewAdminProductPage() {
  const { categories, storageConfigured } = await getAdminProductEditorData();
  return (
    <AdminLayout>
      <ProductEditor
        mode="create"
        initialCategories={categories}
        initialStorageConfigured={storageConfigured}
      />
    </AdminLayout>
  );
}
