import { AdminLayout } from "@/components/admin/AdminLayout";
import { Loader2 } from "lucide-react";

export default function AdminProductsLoading() {
  return (
    <AdminLayout>
      <div data-admin-loading="products" className="space-y-6 animate-pulse">
        <div className="pb-5 border-b border-brand-border flex items-center justify-between">
          <div className="space-y-2">
            <div className="h-3 w-28 bg-brand-neutral rounded" />
            <div className="h-8 w-56 bg-brand-neutral rounded" />
          </div>
          <div className="h-9 w-36 bg-brand-neutral rounded-lg" />
        </div>
        <div className="py-12 flex items-center justify-center space-x-2 text-xs text-charcoal-muted">
          <Loader2 className="w-4 h-4 animate-spin text-brand-red" />
          <span>Loading product catalogue...</span>
        </div>
      </div>
    </AdminLayout>
  );
}
