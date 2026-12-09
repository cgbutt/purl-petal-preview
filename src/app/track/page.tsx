"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import { Search, CheckCircle2, AlertCircle, MapPin, ExternalLink, Clock } from "lucide-react";

interface TimelineItem {
  key: string;
  label: string;
  desc: string;
  completed: boolean;
  current: boolean;
}

interface TrackingData {
  orderNumber: string;
  status: string;
  paymentStatus: string;
  shippingStatus: string;
  statusHeadline: string;
  hasShipment: boolean;
  courierName: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  estimatedProductionDays: number;
  estimatedTransitDays: number;
  destination: string;
  createdAt: string;
  timeline: TimelineItem[];
  items: {
    title: string;
    variantName?: string | null;
    quantity: number;
    isMadeToOrder?: boolean;
    productionDays?: number;
    image: string;
  }[];
}

function TrackingContent() {
  const searchParams = useSearchParams();
  const tokenParam = searchParams.get("token") || "";

  const [orderNumber, setOrderNumber] = useState("");
  const [verifyValue, setVerifyValue] = useState("");
  const [data, setData] = useState<TrackingData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchByToken = async (token: string) => {
    if (!token.trim()) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/tracking?token=${encodeURIComponent(token.trim())}`);
      const result = await res.json();
      if (res.ok && result.success) {
        setData(result);
      } else {
        setError(result.error || "Order not found for this tracking link.");
        setData(null);
      }
    } catch {
      setError("Failed to query tracking status.");
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (tokenParam) {
      fetchByToken(tokenParam);
    }
  }, [tokenParam]);

  const handleVerifiedLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderNumber.trim() || !verifyValue.trim()) {
      setError("Please enter both your Order Number and checkout Email or 10-digit Phone.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const res = await fetch(
        `/api/tracking?order=${encodeURIComponent(orderNumber.trim())}&verify=${encodeURIComponent(
          verifyValue.trim()
        )}`
      );
      const result = await res.json();
      if (res.ok && result.success) {
        setData(result);
      } else {
        setError(result.error || "Order not found or verification mismatch.");
        setData(null);
      }
    } catch {
      setError("Failed to verify tracking details.");
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-cream pt-[96px] sm:pt-[120px] pb-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-xl mx-auto space-y-3 mb-10">
          <span className="text-[11px] uppercase tracking-[0.2em] font-sans text-brand-red font-medium">
            Order &amp; Dispatch Status
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl text-charcoal">Track Your Creation</h1>
          <p className="text-xs text-charcoal-muted font-sans font-light">
            Use the private tracking link from your confirmation email, or verify with your Order Number and checkout email/phone.
          </p>
        </div>

        <div className="bg-white p-4 sm:p-6 rounded-2xl border border-brand-border shadow-sm mb-10">
          <form onSubmit={handleVerifiedLookup} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-5 relative">
              <Search className="w-4 h-4 text-charcoal-light absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Order # (e.g. PNP-2026-...)"
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-brand-neutral/30 border border-brand-border rounded-lg text-xs font-sans text-charcoal focus:outline-none focus:border-charcoal"
              />
            </div>
            <div className="sm:col-span-4">
              <input
                type="text"
                placeholder="Checkout email or 10-digit phone"
                value={verifyValue}
                onChange={(e) => setVerifyValue(e.target.value)}
                className="w-full px-4 py-3 bg-brand-neutral/30 border border-brand-border rounded-lg text-xs font-sans text-charcoal focus:outline-none focus:border-charcoal"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="sm:col-span-3 px-6 py-3 bg-charcoal hover:bg-brand-red text-cream text-xs uppercase tracking-[0.15em] font-sans font-medium rounded-lg transition-colors disabled:opacity-50"
            >
              {loading ? "Checking..." : "Track Order"}
            </button>
          </form>
        </div>

        {error && (
          <div className="p-4 bg-red-50 border border-brand-red/30 rounded-xl flex items-center space-x-3 text-brand-red text-xs mb-8">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {data && (
          <div className="space-y-8 animate-in fade-in duration-300">
            <div className="bg-white rounded-2xl border border-brand-border p-6 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-brand-border pb-6 gap-4">
                <div>
                  <span className="text-[11px] uppercase tracking-wider font-sans text-brand-red font-medium">
                    Order #{data.orderNumber}
                  </span>
                  <h2 className="font-serif text-2xl text-charcoal mt-1">
                    {data.statusHeadline}
                  </h2>

                  {data.hasShipment && data.trackingNumber ? (
                    <div className="text-xs text-charcoal-muted mt-1 space-y-1">
                      <p>
                        Courier: <strong className="text-charcoal">{data.courierName}</strong> &bull; AWB:{" "}
                        <span className="font-mono text-charcoal font-medium">{data.trackingNumber}</span>
                      </p>
                      {data.trackingUrl && (
                        <a
                          href={data.trackingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center space-x-1 text-brand-red hover:underline font-medium"
                        >
                          <span>Track on Courier Website</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-charcoal-muted mt-1 flex items-center space-x-1.5">
                      <Clock className="w-3.5 h-3.5 text-brand-red shrink-0" />
                      <span>
                        {data.estimatedProductionDays > 0
                          ? `Studio crafting (~${data.estimatedProductionDays} business days) • Courier AWB appears once dispatched.`
                          : "Preparing your order • Courier AWB will appear here once dispatched."}
                      </span>
                    </p>
                  )}
                </div>

                <div className="flex items-center space-x-2 text-xs font-sans bg-brand-neutral/60 px-4 py-2.5 rounded-lg border border-brand-border shrink-0">
                  <MapPin className="w-4 h-4 text-brand-red shrink-0" />
                  <div>
                    <span className="text-charcoal-muted block text-[10px] uppercase">Destination</span>
                    <span className="text-charcoal font-medium">{data.destination}</span>
                  </div>
                </div>
              </div>

              <div className="py-6">
                <div className="space-y-6 sm:space-y-0 sm:grid sm:grid-cols-5 relative">
                  <div className="hidden sm:block absolute top-4 left-6 right-6 h-0.5 bg-brand-border -z-0" />

                  {data.timeline.map((step, idx) => (
                    <div key={step.key} className="flex sm:flex-col items-start sm:items-center relative z-10 space-x-4 sm:space-x-0">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-medium border-2 transition-colors ${
                          step.completed
                            ? "bg-brand-red border-brand-red text-cream"
                            : step.current
                            ? "bg-white border-brand-red text-brand-red ring-4 ring-brand-red/10"
                            : "bg-white border-brand-border text-charcoal-light"
                        }`}
                      >
                        {step.completed ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                      </div>

                      <div className="sm:text-center sm:mt-3">
                        <p
                          className={`text-xs font-sans font-medium leading-snug ${
                            step.current ? "text-brand-red font-semibold" : "text-charcoal"
                          }`}
                        >
                          {step.label}
                        </p>
                        <p className="text-[10px] text-charcoal-muted mt-0.5 leading-tight max-w-[130px] hidden sm:block">
                          {step.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-brand-border pt-6">
                <h4 className="text-xs uppercase tracking-wider font-semibold text-charcoal mb-4 font-sans">
                  Items in this Order
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {data.items.map((item, i) => (
                    <div key={i} className="flex items-center space-x-3 p-3 bg-brand-neutral/30 rounded-lg border border-brand-border">
                      <div className="relative w-12 h-12 rounded bg-brand-neutral overflow-hidden shrink-0 border border-brand-border">
                        <Image src={item.image} alt={item.title} fill sizes="48px" className="object-cover" />
                      </div>
                      <div className="text-xs font-sans">
                        <p className="font-serif text-charcoal font-medium">{item.title}</p>
                        {item.variantName && (
                          <p className="text-[11px] text-charcoal-muted">{item.variantName}</p>
                        )}
                        <p className="text-[11px] text-charcoal-light">
                          Qty: {item.quantity}
                          {item.isMadeToOrder ? ` • Made to Order (${item.productionDays}d)` : ""}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function TrackPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-cream py-20" />}>
      <TrackingContent />
    </Suspense>
  );
}
