import { AdminProductsClient } from "@/components/admin/AdminProductsClient";
import { getAdminProductsListData } from "@/lib/admin-products-queries";

export const dynamic = "force-dynamic";

interface AdminProductsPageProps {
  searchParams: Promise<{
    q?: string;
    vis?: string;
    cat?: string;
    fulfil?: string;
    tag?: string;
    sort?: string;
    page?: string;
  }>;
}

export default async function AdminProductsPage({ searchParams }: AdminProductsPageProps) {
  const [params, data] = await Promise.all([searchParams, getAdminProductsListData()]);
  const parsedPage = Number.parseInt(params.page || "1", 10);

  return (
    <AdminProductsClient
      initialProducts={data.products}
      initialCategories={data.categories}
      initialFilters={{
        q: params.q || "",
        vis: params.vis || "all",
        cat: params.cat || "all",
        fulfil: params.fulfil || "all",
        tag: params.tag || "all",
        sort: params.sort || "newest",
        page: Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1,
      }}
    />
  );
}
