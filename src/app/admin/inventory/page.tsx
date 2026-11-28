"use client";

import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Check, RefreshCw, ArrowDownRight, ArrowUpRight } from "lucide-react";

export default function AdminInventoryPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [movements, setMovements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/inventory");
      const data = await res.json();
      if (data.success) {
        setProducts(data.products);
        setMovements(data.movements);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleRestock = async (productId: string, variantId: string | null, delta: number) => {
    try {
      const res = await fetch("/api/admin/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          variantId,
          deltaQuantity: delta,
          reason: "ADMIN_RESTOCK",
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setMessage(data.message);
        setTimeout(() => setMessage(""), 3000);
        await fetchData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-brand-border gap-4">
          <div>
            <span className="text-[11px] uppercase tracking-[0.2em] font-sans text-brand-red font-medium">
              Stock &amp; Reservations
            </span>
            <h1 className="font-serif text-3xl text-charcoal mt-1">Inventory Management</h1>
            <p className="text-xs text-charcoal-muted mt-0.5">
              Ready-to-ship physical stock vs checkout reservations, separated from Made-to-Order studio pieces.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchData}
            className="p-2 border border-brand-border rounded-md hover:bg-brand-neutral text-charcoal self-start sm:self-auto"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>

        {message && (
          <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-green-800 text-xs flex items-center space-x-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{message}</span>
          </div>
        )}

        <div className="bg-white rounded-xl border border-brand-border overflow-hidden shadow-xs">
          <div className="p-4 border-b border-brand-border bg-brand-neutral/30 flex items-center justify-between">
            <h2 className="font-serif text-lg text-charcoal">Stock &amp; Fulfilment Mode</h2>
            <span className="text-xs text-charcoal-muted font-sans">
              {products.length} active creations
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-[11px] uppercase tracking-wider text-charcoal-muted border-b border-brand-border">
                <tr>
                  <th className="py-3 px-4">Creation</th>
                  <th className="py-3 px-4">Fulfilment Type</th>
                  <th className="py-3 px-4">Available / Reserved</th>
                  <th className="py-3 px-4">Variants</th>
                  <th className="py-3 px-4 text-right">Quick Adjust</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border-subtle">
                {products.map((p) => {
                  const stock = p.inventory?.stockQuantity ?? 0;
                  const reserved = p.inventory?.reservedQuantity ?? 0;
                  const available = Math.max(0, stock - reserved);
                  return (
                    <tr key={p.id} className="hover:bg-brand-neutral/20 transition-colors">
                      <td className="py-4 px-4 font-serif text-charcoal font-medium">
                        {p.title}
                        <span className="block text-[10px] font-sans text-charcoal-muted font-normal">
                          {p.category?.name}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        {p.isMadeToOrder ? (
                          <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-medium">
                            Made to Order ({p.productionDays}d craft)
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-medium">
                            Ready to Ship
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-4">
                        {p.isMadeToOrder ? (
                          <span className="text-charcoal-muted">Crafted per order</span>
                        ) : (
                          <div>
                            <span
                              className={`font-semibold ${
                                available <= 5 ? "text-rose-700 font-bold" : "text-charcoal"
                              }`}
                            >
                              {available} available
                            </span>
                            {reserved > 0 && (
                              <span className="block text-[10px] text-amber-700">
                                {reserved} reserved in checkout
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="py-4 px-4 space-y-1">
                        {p.variants?.map((v: any) => {
                          const vAvail = Math.max(0, v.stock - (v.reservedStock || 0));
                          return (
                            <div key={v.id} className="flex items-center space-x-2 text-[11px]">
                              <span className="text-charcoal font-medium">{v.name}:</span>
                              {!p.isMadeToOrder ? (
                                <>
                                  <span className="text-charcoal-muted">
                                    {vAvail} avail{v.reservedStock ? ` (${v.reservedStock} held)` : ""}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleRestock(p.id, v.id, 5)}
                                    className="text-[10px] bg-brand-neutral hover:bg-brand-border px-1.5 py-0.5 rounded text-charcoal transition-colors"
                                  >
                                    +5
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleRestock(p.id, v.id, -1)}
                                    className="text-[10px] bg-brand-neutral hover:bg-brand-border px-1.5 py-0.5 rounded text-charcoal transition-colors"
                                  >
                                    -1
                                  </button>
                                </>
                              ) : (
                                <span className="text-charcoal-light">Active</span>
                              )}
                            </div>
                          );
                        })}
                      </td>
                      <td className="py-4 px-4 text-right space-x-1.5">
                        {!p.isMadeToOrder && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleRestock(p.id, null, 5)}
                              className="px-2.5 py-1 bg-brand-neutral hover:bg-brand-border rounded text-charcoal transition-colors"
                            >
                              +5
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRestock(p.id, null, 10)}
                              className="px-2.5 py-1 bg-charcoal hover:bg-brand-red text-cream rounded transition-colors"
                            >
                              +10
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-brand-border overflow-hidden shadow-xs">
          <div className="p-4 border-b border-brand-border bg-brand-neutral/30">
            <h2 className="font-serif text-lg text-charcoal">Inventory Movements Ledger</h2>
            <p className="text-[11px] text-charcoal-muted">Audit trail of paid deductions, cancellations, refunds, and restocks</p>
          </div>

          <div className="overflow-x-auto max-h-96">
            <table className="w-full text-xs text-left">
              <thead className="text-[11px] uppercase tracking-wider text-charcoal-muted border-b border-brand-border">
                <tr>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Creation</th>
                  <th className="py-3 px-4">Variant</th>
                  <th className="py-3 px-4">Change</th>
                  <th className="py-3 px-4">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border-subtle">
                {movements.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-charcoal-muted">
                      No stock movements recorded yet.
                    </td>
                  </tr>
                ) : (
                  movements.map((m) => (
                    <tr key={m.id} className="hover:bg-brand-neutral/10">
                      <td className="py-3 px-4 text-charcoal-muted">
                        {new Date(m.createdAt).toLocaleString()}
                      </td>
                      <td className="py-3 px-4 font-medium text-charcoal">{m.product?.title}</td>
                      <td className="py-3 px-4 text-charcoal-muted">{m.variant?.name || "Standard"}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`font-semibold inline-flex items-center space-x-1 ${
                            m.changeQuantity > 0 ? "text-emerald-700" : "text-rose-700"
                          }`}
                        >
                          {m.changeQuantity > 0 ? (
                            <ArrowUpRight className="w-3.5 h-3.5 inline" />
                          ) : (
                            <ArrowDownRight className="w-3.5 h-3.5 inline" />
                          )}
                          <span>
                            {m.changeQuantity > 0 ? `+${m.changeQuantity}` : m.changeQuantity}
                          </span>
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-[10px] text-charcoal-light">
                        {m.reason}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
