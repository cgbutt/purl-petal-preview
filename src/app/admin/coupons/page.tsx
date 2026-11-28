"use client";

import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Tag, Plus, Check, Trash2 } from "lucide-react";
import { formatINR } from "@/lib/utils";

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [code, setCode] = useState("");
  const [discountPercentage, setDiscountPercentage] = useState("10");
  const [minSpendRupees, setMinSpendRupees] = useState("0");
  const [freeShipping, setFreeShipping] = useState(false);
  const [description, setDescription] = useState("");
  const [message, setMessage] = useState("");

  const fetchCoupons = async () => {
    try {
      const res = await fetch("/api/admin/coupons");
      const data = await res.json();
      if (data.success) {
        setCoupons(data.coupons);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCoupons();
  }, []);

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          discountPercentage: discountPercentage ? Number(discountPercentage) : undefined,
          minSpendPaise: Math.round(Number(minSpendRupees || 0) * 100),
          freeShipping,
          description,
        }),
      });
      if (res.ok) {
        setMessage(`Coupon "${code.toUpperCase()}" created successfully.`);
        setCode("");
        setDescription("");
        setTimeout(() => setMessage(""), 3000);
        await fetchCoupons();
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-8">
        <div className="pb-6 border-b border-brand-border">
          <span className="text-[11px] uppercase tracking-[0.2em] font-sans text-brand-red font-medium">
            Promotions &amp; Discounts
          </span>
          <h1 className="font-serif text-3xl text-charcoal mt-1">Coupons &amp; Offers</h1>
          <p className="text-xs text-charcoal-muted mt-0.5">
            Manage percentage codes, flat deductions, and complimentary shipping vouchers.
          </p>
        </div>

        {message && (
          <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-green-800 text-xs flex items-center space-x-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{message}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Create Coupon Form */}
          <div className="lg:col-span-5 bg-white p-6 rounded-xl border border-brand-border space-y-4">
            <h2 className="font-serif text-lg text-charcoal border-b border-brand-border pb-3">
              Create New Promo Code
            </h2>

            <form onSubmit={handleCreateCoupon} className="space-y-4 text-xs font-sans">
              <div>
                <label className="block text-charcoal font-medium mb-1">Coupon Code *</label>
                <input
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="e.g. PETAL15"
                  className="w-full px-3 py-2 border border-brand-border rounded uppercase font-mono font-medium focus:outline-none focus:border-charcoal"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-charcoal font-medium mb-1">Discount (%)</label>
                  <input
                    type="number"
                    value={discountPercentage}
                    onChange={(e) => setDiscountPercentage(e.target.value)}
                    placeholder="10"
                    className="w-full px-3 py-2 border border-brand-border rounded focus:outline-none focus:border-charcoal"
                  />
                </div>
                <div>
                  <label className="block text-charcoal font-medium mb-1">Min Spend (₹)</label>
                  <input
                    type="number"
                    value={minSpendRupees}
                    onChange={(e) => setMinSpendRupees(e.target.value)}
                    placeholder="499"
                    className="w-full px-3 py-2 border border-brand-border rounded focus:outline-none focus:border-charcoal"
                  />
                </div>
              </div>

              <div>
                <label className="block text-charcoal font-medium mb-1">Description</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. 15% off festive orders"
                  className="w-full px-3 py-2 border border-brand-border rounded focus:outline-none focus:border-charcoal"
                />
              </div>

              <div>
                <label className="flex items-center space-x-2 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={freeShipping}
                    onChange={(e) => setFreeShipping(e.target.checked)}
                    className="rounded text-brand-red focus:ring-brand-red"
                  />
                  <span>Includes Complimentary Domestic Shipping</span>
                </label>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-brand-red hover:bg-brand-red-hover text-cream uppercase tracking-wider font-medium rounded transition-colors"
              >
                Create Discount Code
              </button>
            </form>
          </div>

          {/* Active Coupons List */}
          <div className="lg:col-span-7 bg-white rounded-xl border border-brand-border overflow-hidden">
            <div className="p-4 border-b border-brand-border bg-brand-neutral/30">
              <h2 className="font-serif text-lg text-charcoal">Active Codes</h2>
            </div>

            <div className="divide-y divide-brand-border-subtle">
              {coupons.map((c) => (
                <div key={c.id} className="p-4 flex items-center justify-between text-xs">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-mono font-bold text-sm text-brand-red">{c.code}</span>
                      {c.freeShipping && (
                        <span className="px-1.5 py-0.5 text-[9px] bg-emerald-100 text-emerald-800 rounded font-medium">
                          Free Shipping
                        </span>
                      )}
                    </div>
                    <p className="text-charcoal-muted mt-0.5">{c.description || "Boutique discount"}</p>
                    <p className="text-[11px] text-charcoal-light">
                      {c.discountPercentage ? `${c.discountPercentage}% OFF` : `₹${c.discountPaise / 100} OFF`}
                      {c.minSpendPaise > 0 ? ` &bull; Min spend ${formatINR(c.minSpendPaise)}` : ""}
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="text-charcoal font-medium">
                      {c.usedCount} / {c.maxUses}
                    </span>
                    <span className="block text-[10px] text-charcoal-muted uppercase">Redeemed</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

