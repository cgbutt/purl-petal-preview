"use client";

import { useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";

export default function AdminShippingPage() {
  const [testPin, setTestPin] = useState("560038");
  const [pinResult, setPinResult] = useState<any>(null);
  const [loadingPin, setLoadingPin] = useState(false);

  const handleTestPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingPin(true);
    try {
      const res = await fetch(`/api/shipping/validate-pin?pin=${encodeURIComponent(testPin)}`);
      const data = await res.json();
      setPinResult(data);
    } catch {
      setPinResult({ valid: false, message: "Lookup failed" });
    } finally {
      setLoadingPin(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-8">
        <div className="pb-6 border-b border-brand-border">
          <span className="text-[11px] uppercase tracking-[0.2em] font-sans text-brand-red font-medium">
            Logistics &amp; Transit Estimates
          </span>
          <h1 className="font-serif text-3xl text-charcoal mt-1">Shipping &amp; Dispatch</h1>
          <p className="text-xs text-charcoal-muted mt-0.5">
            Launch at ₹0 using manual courier AWB entry in Admin Orders, or connect Shiprocket anytime.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 bg-white p-6 rounded-xl border border-brand-border space-y-4">
            <h2 className="font-serif text-lg text-charcoal border-b border-brand-border pb-3">
              Dispatch Options
            </h2>

            <div className="space-y-3 text-xs font-sans">
              <div className="p-3 bg-brand-neutral/40 rounded-lg">
                <span className="font-medium text-charcoal block">Manual Courier Entry (₹0 Platform Fee)</span>
                <span className="text-charcoal-muted text-[11px]">
                  Book parcels directly with India Post, Delhivery, or DTDC, then enter Courier Name, AWB, and Tracking URL in Admin Orders &rarr; Mark Shipped.
                </span>
              </div>

              <div className="p-3 bg-brand-neutral/40 rounded-lg">
                <span className="font-medium text-charcoal block">Shiprocket Integration (Optional)</span>
                <span className="text-charcoal-muted text-[11px]">
                  Set <code>SHIPPING_PROVIDER=shiprocket</code> plus Shiprocket credentials to enable live PIN serviceability, idempotent AWB booking, and webhook tracking updates.
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 bg-white p-6 rounded-xl border border-brand-border space-y-4">
            <h2 className="font-serif text-lg text-charcoal border-b border-brand-border pb-3">
              PIN Code Serviceability Check
            </h2>

            <form onSubmit={handleTestPin} className="space-y-3 text-xs font-sans">
              <div>
                <label className="block text-charcoal font-medium mb-1">Enter 6-Digit PIN Code</label>
                <div className="flex space-x-2">
                  <input
                    type="text"
                    maxLength={6}
                    value={testPin}
                    onChange={(e) => setTestPin(e.target.value)}
                    placeholder="e.g. 110001 or 560038"
                    className="flex-1 px-3 py-2 border border-brand-border rounded focus:outline-none focus:border-charcoal font-mono"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-charcoal hover:bg-brand-red text-cream font-medium rounded transition-colors"
                  >
                    {loadingPin ? "Checking..." : "Check PIN"}
                  </button>
                </div>
              </div>

              {pinResult && (
                <div
                  className={`p-4 rounded-lg border text-xs ${
                    pinResult.valid
                      ? "bg-green-50 border-green-200 text-green-900"
                      : "bg-red-50 border-red-200 text-red-900"
                  }`}
                >
                  <p className="font-semibold">{pinResult.message}</p>
                  {pinResult.valid && (
                    <div className="mt-2 space-y-0.5 text-[11px]">
                      <p>Source: {pinResult.source}</p>
                      <p>Estimated Courier Transit: {pinResult.estimatedTransitDays} business days</p>
                    </div>
                  )}
                </div>
              )}
            </form>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
