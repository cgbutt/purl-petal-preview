"use client";

import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Truck, Check, Search, ShieldCheck } from "lucide-react";

export default function AdminShippingPage() {
  const [testPin, setTestPin] = useState("560038");
  const [pinResult, setPinResult] = useState<any>(null);
  const [loadingPin, setLoadingPin] = useState(false);

  const handleTestPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingPin(true);
    try {
      const res = await fetch(`/api/shipping/validate-pin?pin=${testPin}`);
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
            Logistics &amp; Rates
          </span>
          <h1 className="font-serif text-3xl text-charcoal mt-1">Shipping Configuration</h1>
          <p className="text-xs text-charcoal-muted mt-0.5">
            Configurable domestic delivery thresholds and Indian PIN code validation simulator.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Rate Policies */}
          <div className="lg:col-span-6 bg-white p-6 rounded-xl border border-brand-border space-y-4">
            <h2 className="font-serif text-lg text-charcoal border-b border-brand-border pb-3">
              Standard Domestic Rates
            </h2>

            <div className="space-y-3 text-xs font-sans">
              <div className="flex justify-between items-center p-3 bg-brand-neutral/40 rounded-lg">
                <div>
                  <span className="font-medium text-charcoal block">Standard Courier Delivery</span>
                  <span className="text-charcoal-muted text-[11px]">Applied to orders under ₹999</span>
                </div>
                <span className="font-semibold text-charcoal text-sm">₹79.00</span>
              </div>

              <div className="flex justify-between items-center p-3 bg-brand-neutral/40 rounded-lg">
                <div>
                  <span className="font-medium text-charcoal block">Complimentary Shipping Threshold</span>
                  <span className="text-charcoal-muted text-[11px]">Automatically unlocked for patrons</span>
                </div>
                <span className="font-semibold text-brand-red text-sm">Above ₹999.00</span>
              </div>

              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-[11px]">
                <strong className="block font-medium">Zero-Cost Infrastructure:</strong>
                All shipping providers, PIN codes and tracking numbers are simulated locally. Later, the <code>ShippingProvider</code> interface connects directly with Shiprocket without UI redesign.
              </div>
            </div>
          </div>

          {/* Indian PIN Code Verification Tester */}
          <div className="lg:col-span-6 bg-white p-6 rounded-xl border border-brand-border space-y-4">
            <h2 className="font-serif text-lg text-charcoal border-b border-brand-border pb-3">
              Test Indian PIN Code Engine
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
                    {loadingPin ? "Checking..." : "Verify PIN"}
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
                      <p>Region: {pinResult.city}, {pinResult.state}</p>
                      <p>Estimated Express Days: {pinResult.estimatedDays} business days</p>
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

