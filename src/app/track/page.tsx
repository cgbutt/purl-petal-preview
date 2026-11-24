"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Search, Truck, CheckCircle2, Clock, PackageCheck, AlertCircle, MapPin } from "lucide-react";

interface TimelineItem {
  key: string;
  label: string;
  desc: string;
  completed: boolean;
  current: boolean;
}

interface TrackingData {
  orderNumber: string;
  customerName: string;
  status: string;
  shippingStatus: string;
  trackingNumber: string;
  carrier: string;
  estimatedDeliveryDays: number;
  destination: string;
  createdAt: string;
  timeline: TimelineItem[];
  items: { title: string; variantName?: string | null; quantity: number; image: string }[];
}

function TrackingContent() {
  const searchParams = useSearchParams();
  const tokenParam = searchParams.get("token") || searchParams.get("order") || "";

  const [query, setQuery] = useState(tokenParam);
  const [data, setData] = useState<TrackingData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchTracking = async (searchVal: string) => {
    if (!searchVal.trim()) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/tracking?q=${encodeURIComponent(searchVal.trim())}`);
      const result = await res.json();
      if (res.ok && result.success) {
        setData(result);
      } else {
        setError(result.error || "Order not found. Please verify your tracking number or order ID.");
        setData(null);
      }
    } catch {
      setError("Failed to query courier status.");
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (tokenParam) {
      setQuery(tokenParam);
      fetchTracking(tokenParam);
    }
  }, [tokenParam]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchTracking(query);
  };

  return (
    <div className="min-h-screen bg-cream py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        {/* Header */}
        <div className="text-center max-w-xl mx-auto space-y-3 mb-10">
          <span className="text-[11px] uppercase tracking-[0.2em] font-sans text-brand-red font-medium">
            Live Package Tracker
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl text-charcoal">Track Your Creation</h1>
          <p className="text-xs text-charcoal-muted font-sans font-light">
            Enter your order number (e.g. PNP-2026-1001) or mock tracking reference.
          </p>
        </div>

        {/* Search Bar */}
        <div className="bg-white p-4 sm:p-6 rounded-2xl border border-brand-border shadow-sm mb-10">
          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-charcoal-light absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Enter order number (e.g. PNP-2026-1001) or tracking token"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-brand-neutral/30 border border-brand-border rounded-lg text-xs font-sans text-charcoal focus:outline-none focus:border-charcoal"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-8 py-3 bg-charcoal hover:bg-brand-red text-cream text-xs uppercase tracking-[0.15em] font-sans font-medium rounded-lg transition-colors shrink-0 disabled:opacity-50"
            >
              {loading ? "Locating..." : "Track Parcel"}
            </button>
          </form>
        </div>

        {error && (
          <div className="p-4 bg-red-50 border border-brand-red/30 rounded-xl flex items-center space-x-3 text-brand-red text-xs mb-8">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Tracking Details View */}
        {data && (
          <div className="space-y-8 animate-in fade-in duration-300">
            {/* Overview Summary */}
            <div className="bg-white rounded-2xl border border-brand-border p-6 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-brand-border pb-6 gap-4">
                <div>
                  <span className="text-[11px] uppercase tracking-wider font-sans text-brand-red font-medium">
                    Order #{data.orderNumber}
                  </span>
                  <h2 className="font-serif text-2xl text-charcoal mt-1">
                    {data.shippingStatus.replace(/_/g, " ")}
                  </h2>
                  <p className="text-xs text-charcoal-muted mt-0.5">
                    Carrier: {data.carrier} &bull; AWB:{" "}
                    <span className="font-mono text-charcoal font-medium">{data.trackingNumber}</span>
                  </p>
                </div>

                <div className="flex items-center space-x-2 text-xs font-sans bg-brand-neutral/60 px-4 py-2.5 rounded-lg border border-brand-border shrink-0">
                  <MapPin className="w-4 h-4 text-brand-red shrink-0" />
                  <div>
                    <span className="text-charcoal-muted block text-[10px] uppercase">Destination</span>
                    <span className="text-charcoal font-medium">{data.destination}</span>
                  </div>
                </div>
              </div>

              {/* Progress Stepper */}
              <div className="py-6">
                <div className="space-y-6 sm:space-y-0 sm:grid sm:grid-cols-6 relative">
                  {/* Desktop connecting line */}
                  <div className="hidden sm:block absolute top-4 left-6 right-6 h-0.5 bg-brand-border -z-0" />

                  {data.timeline.map((step, idx) => (
                    <div key={step.key} className="flex sm:flex-col items-start sm:items-center relative z-10 space-x-4 sm:space-x-0">
                      {/* Step Circle */}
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

                      {/* Step Label */}
                      <div className="sm:text-center sm:mt-3">
                        <p
                          className={`text-xs font-sans font-medium leading-snug ${
                            step.current ? "text-brand-red font-semibold" : "text-charcoal"
                          }`}
                        >
                          {step.label}
                        </p>
                        <p className="text-[10px] text-charcoal-muted mt-0.5 leading-tight max-w-[120px] hidden sm:block">
                          {step.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Items included in parcel */}
              <div className="border-t border-brand-border pt-6">
                <h4 className="text-xs uppercase tracking-wider font-semibold text-charcoal mb-4 font-sans">
                  Creations in this Parcel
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
                        <p className="text-[11px] text-charcoal-light">Qty: {item.quantity}</p>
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

