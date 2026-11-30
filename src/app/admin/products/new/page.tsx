import { AdminLayout } from "@/components/admin/AdminLayout";
import { ProductEditor } from "@/components/admin/ProductEditor";

export default function NewAdminProductPage() {
  return (
    <AdminLayout>
      <ProductEditor mode="create" />
    </AdminLayout>
  );
}
