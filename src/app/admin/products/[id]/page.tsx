import { AdminLayout } from "@/components/admin/AdminLayout";
import { ProductEditor } from "@/components/admin/ProductEditor";

export default async function EditAdminProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <AdminLayout>
      <ProductEditor mode="edit" productId={id} />
    </AdminLayout>
  );
}
