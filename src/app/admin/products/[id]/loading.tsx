import { AdminLayout } from "@/components/admin/AdminLayout";
import { Loader2 } from "lucide-react";

export default function AdminProductEditLoading() {
  return (
    <AdminLayout>
      <div data-admin-loading="editor" className="space-y-6 pb-16">
        <div className="sticky top-0 z-20 -mx-4 sm:-mx-6 px-4 sm:px-6 py-3.5 bg-cream/95 border-b border-brand-border flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-lg bg-brand-neutral animate-pulse" />
            <div className="space-y-1.5">
              <div className="h-6 w-48 bg-brand-neutral rounded animate-pulse" />
              <div className="h-3 w-32 bg-brand-neutral rounded animate-pulse" />
            </div>
          </div>
          <div className="h-9 w-32 bg-brand-neutral rounded-lg animate-pulse" />
        </div>
        <div className="py-16 text-center text-xs text-charcoal-muted flex items-center justify-center space-x-2">
          <Loader2 className="w-4 h-4 animate-spin text-brand-red" />
          <span>Loading creation editor...</span>
        </div>
      </div>
    </AdminLayout>
  );
}
