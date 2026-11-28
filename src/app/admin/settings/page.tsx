"use client";

import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Settings, Database, Cpu, CheckCircle2, AlertCircle } from "lucide-react";

export default function AdminSettingsPage() {
  const [sellerEmail, setSellerEmail] = useState("");
  const [shippingFeeRupees, setShippingFeeRupees] = useState("79");
  const [freeThresholdRupees, setFreeThresholdRupees] = useState("999");
  const [integrations, setIntegrations] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      const res = await fetch("/api/admin/settings");
      if (!res.ok) return;
      const data = await res.json();
      if (data.success) {
        setSellerEmail(data.settings.sellerNotificationEmail || "");
        setShippingFeeRupees(String(Math.round((data.settings.standardShippingFeePaise || 7900) / 100)));
        setFreeThresholdRupees(
          String(Math.round((data.settings.freeShippingThresholdPaise || 99900) / 100))
        );
        setIntegrations(data.integrations);
      }
    })();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sellerNotificationEmail: sellerEmail,
          standardShippingFeePaise: Math.round(Number(shippingFeeRupees || 0) * 100),
          freeShippingThresholdPaise: Math.round(Number(freeThresholdRupees || 0) * 100),
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setMessage("Store settings updated successfully.");
      } else {
        setError(data.error || "Could not update settings.");
      }
    } catch {
      setError("Network error updating settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-8 text-xs font-sans">
        <div className="pb-6 border-b border-brand-border">
          <span className="text-[11px] uppercase tracking-[0.2em] font-sans text-brand-red font-medium">
            Store &amp; Provider Configuration
          </span>
          <h1 className="font-serif text-3xl text-charcoal mt-1">Settings &amp; Integrations</h1>
          <p className="text-xs text-charcoal-muted mt-0.5">
            Configure seller order alerts, shipping thresholds, and inspect provider readiness without exposing secrets.
          </p>
        </div>

        {message && (
          <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-green-800 flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{message}</span>
          </div>
        )}
        {error && (
          <div className="p-3 bg-red-50 border border-brand-red/30 rounded-lg text-brand-red flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 bg-white p-6 rounded-xl border border-brand-border space-y-4">
            <h2 className="font-serif text-lg text-charcoal border-b border-brand-border pb-3 flex items-center space-x-2">
              <Settings className="w-4 h-4 text-brand-red" />
              <span>Seller Notifications &amp; Shipping Policy</span>
            </h2>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-charcoal font-medium mb-1">
                  Seller Notification Email (for Paid Orders)
                </label>
                <input
                  type="email"
                  value={sellerEmail}
                  onChange={(e) => setSellerEmail(e.target.value)}
                  placeholder="atelier-owner@example.com"
                  className="w-full px-3 py-2 border border-brand-border rounded-md focus:outline-none focus:border-charcoal"
                />
                <p className="text-[11px] text-charcoal-muted mt-1">
                  Receives instant fulfilment details (items, variants, quantities, gift note, admin link) on payment capture.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-charcoal font-medium mb-1">Standard Shipping (₹ INR)</label>
                  <input
                    type="number"
                    min={0}
                    value={shippingFeeRupees}
                    onChange={(e) => setShippingFeeRupees(e.target.value)}
                    className="w-full px-3 py-2 border border-brand-border rounded-md focus:outline-none focus:border-charcoal"
                  />
                </div>
                <div>
                  <label className="block text-charcoal font-medium mb-1">Free Shipping Above (₹ INR)</label>
                  <input
                    type="number"
                    min={0}
                    value={freeThresholdRupees}
                    onChange={(e) => setFreeThresholdRupees(e.target.value)}
                    className="w-full px-3 py-2 border border-brand-border rounded-md focus:outline-none focus:border-charcoal"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 bg-charcoal hover:bg-brand-red text-cream uppercase tracking-wider font-medium rounded-md transition-colors disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Store Settings"}
              </button>
            </form>
          </div>

          <div className="lg:col-span-6 bg-white p-6 rounded-xl border border-brand-border space-y-4">
            <h2 className="font-serif text-lg text-charcoal border-b border-brand-border pb-3 flex items-center space-x-2">
              <Cpu className="w-4 h-4 text-brand-red" />
              <span>Environment Provider Status</span>
            </h2>

            {integrations && (
              <div className="space-y-3">
                <div className="p-3 bg-brand-neutral/40 rounded-lg flex items-center justify-between">
                  <div>
                    <span className="font-medium text-charcoal block">Razorpay Checkout</span>
                    <span className="text-charcoal-muted text-[11px]">
                      Webhook secret: {integrations.razorpayWebhookConfigured ? "Configured" : "Not set"}
                    </span>
                  </div>
                  <span
                    className={`px-2 py-0.5 text-[10px] uppercase font-bold rounded ${
                      integrations.paymentsEnabled
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-rose-100 text-rose-800"
                    }`}
                  >
                    {integrations.paymentMode}
                  </span>
                </div>

                <div className="p-3 bg-brand-neutral/40 rounded-lg flex items-center justify-between">
                  <div>
                    <span className="font-medium text-charcoal block">Shipping Mode</span>
                    <span className="text-charcoal-muted text-[11px]">
                      Manual AWB entry always available
                    </span>
                  </div>
                  <span className="px-2 py-0.5 text-[10px] uppercase font-bold bg-brand-neutral border text-charcoal rounded">
                    {integrations.shippingMode}
                  </span>
                </div>

                <div className="p-3 bg-brand-neutral/40 rounded-lg flex items-center justify-between">
                  <div>
                    <span className="font-medium text-charcoal block">Transactional Email</span>
                    <span className="text-charcoal-muted text-[11px]">
                      Resend API or SMTP (Nodemailer)
                    </span>
                  </div>
                  <span
                    className={`px-2 py-0.5 text-[10px] uppercase font-bold rounded ${
                      integrations.emailProvider === "unconfigured"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-emerald-100 text-emerald-800"
                    }`}
                  >
                    {integrations.emailProvider}
                  </span>
                </div>

                <div className="p-3 bg-brand-neutral/40 rounded-lg flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Database className="w-4 h-4 text-charcoal-muted" />
                    <span className="font-medium text-charcoal">Database Engine</span>
                  </div>
                  <span className="px-2 py-0.5 text-[10px] uppercase font-bold bg-brand-neutral border text-charcoal rounded">
                    {integrations.databaseProvider}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
