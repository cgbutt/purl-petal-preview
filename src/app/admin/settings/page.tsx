import { AdminLayout } from "@/components/admin/AdminLayout";
import { Settings, Shield, Database, Cpu } from "lucide-react";

export default function AdminSettingsPage() {
  return (
    <AdminLayout>
      <div className="space-y-8">
        <div className="pb-6 border-b border-brand-border">
          <span className="text-[11px] uppercase tracking-[0.2em] font-sans text-brand-red font-medium">
            System &amp; Environment
          </span>
          <h1 className="font-serif text-3xl text-charcoal mt-1">Boutique Architecture</h1>
          <p className="text-xs text-charcoal-muted mt-0.5">
            Zero-cost local infrastructure configuration and provider interchangeable adapters.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 text-xs font-sans">
          {/* Active Providers */}
          <div className="lg:col-span-6 bg-white p-6 rounded-xl border border-brand-border space-y-4">
            <h2 className="font-serif text-lg text-charcoal border-b border-brand-border pb-3 flex items-center space-x-2">
              <Cpu className="w-4 h-4 text-brand-red" />
              <span>Configured Service Providers</span>
            </h2>

            <div className="space-y-3">
              <div className="p-3 bg-brand-neutral/40 rounded-lg flex items-center justify-between">
                <div>
                  <span className="font-medium text-charcoal block">Payment Gateway</span>
                  <span className="text-charcoal-muted text-[11px]">PAYMENT_PROVIDER=mock</span>
                </div>
                <span className="px-2 py-0.5 text-[10px] uppercase font-bold bg-green-100 text-green-800 rounded">
                  Mock Active (₹0)
                </span>
              </div>

              <div className="p-3 bg-brand-neutral/40 rounded-lg flex items-center justify-between">
                <div>
                  <span className="font-medium text-charcoal block">Shipping &amp; Logistics</span>
                  <span className="text-charcoal-muted text-[11px]">SHIPPING_PROVIDER=mock</span>
                </div>
                <span className="px-2 py-0.5 text-[10px] uppercase font-bold bg-green-100 text-green-800 rounded">
                  Mock Express (₹0)
                </span>
              </div>

              <div className="p-3 bg-brand-neutral/40 rounded-lg flex items-center justify-between">
                <div>
                  <span className="font-medium text-charcoal block">Transactional Email</span>
                  <span className="text-charcoal-muted text-[11px]">EMAIL_PROVIDER=local</span>
                </div>
                <span className="px-2 py-0.5 text-[10px] uppercase font-bold bg-green-100 text-green-800 rounded">
                  SQLite Sandbox (₹0)
                </span>
              </div>

              <div className="p-3 bg-brand-neutral/40 rounded-lg flex items-center justify-between">
                <div>
                  <span className="font-medium text-charcoal block">Asset Storage</span>
                  <span className="text-charcoal-muted text-[11px]">STORAGE_PROVIDER=local</span>
                </div>
                <span className="px-2 py-0.5 text-[10px] uppercase font-bold bg-green-100 text-green-800 rounded">
                  Local /public (₹0)
                </span>
              </div>
            </div>
          </div>

          {/* Database & Security */}
          <div className="lg:col-span-6 bg-white p-6 rounded-xl border border-brand-border space-y-4">
            <h2 className="font-serif text-lg text-charcoal border-b border-brand-border pb-3 flex items-center space-x-2">
              <Database className="w-4 h-4 text-charcoal" />
              <span>Database &amp; Data Security</span>
            </h2>

            <div className="space-y-3">
              <div className="p-3 bg-brand-neutral/40 rounded-lg">
                <span className="font-medium text-charcoal block">Database Engine</span>
                <span className="text-charcoal-muted text-[11px]">
                  SQLite &bull; <code>prisma/dev.db</code> (Local Persistent Storage)
                </span>
              </div>

              <div className="p-3 bg-brand-neutral/40 rounded-lg">
                <span className="font-medium text-charcoal block">Monetary Arithmetic</span>
                <span className="text-charcoal-muted text-[11px]">
                  Integer paise precision everywhere (e.g. ₹999 = 99900 paise) preventing floating point errors.
                </span>
              </div>

              <div className="p-3 bg-brand-neutral/40 rounded-lg">
                <span className="font-medium text-charcoal block">Future PostgreSQL / Supabase Migration</span>
                <span className="text-charcoal-muted text-[11px]">
                  Data schema is fully compatible with Postgres. Switching simply requires updating <code>provider = &quot;postgresql&quot;</code> in <code>prisma/schema.prisma</code>.
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

