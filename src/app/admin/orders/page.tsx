"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { formatINR } from "@/lib/utils";
import {
  Download,
  Search,
  Filter,
  CheckCircle2,
  RefreshCw,
  RotateCcw,
  Truck,
  ExternalLink,
  AlertCircle,
} from "lucide-react";

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [search, setSearch] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [actionMessage, setActionMessage] = useState("");

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/orders");
      const data = await res.json();
      if (data.success) {
        setOrders(data.orders);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleUpdateStatus = async (orderId: string, status: string, shippingStatus?: string) => {
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, shippingStatus }),
      });
      if (res.ok) {
        setActionMessage(`Order status updated successfully.`);
        setTimeout(() => setActionMessage(""), 3000);
        await fetchOrders();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSimulateRefund = async (orderId: string) => {
    const confirm = window.confirm("Are you sure you want to simulate a full refund for this order?");
    if (!confirm) return;

    try {
      const res = await fetch(`/api/admin/orders/${orderId}/refund`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: "Admin simulated refund from control panel" }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setActionMessage("Simulated refund processed and local confirmation email generated.");
        setTimeout(() => setActionMessage(""), 4000);
        await fetchOrders();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const filteredOrders = orders.filter((o) => {
    if (filterStatus !== "ALL" && o.status !== filterStatus && o.paymentStatus !== filterStatus) {
      return false;
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      const matchNum = o.orderNumber.toLowerCase().includes(q);
      const matchName = o.customerName.toLowerCase().includes(q);
      const matchEmail = o.customerEmail.toLowerCase().includes(q);
      if (!matchNum && !matchName && !matchEmail) return false;
    }
    return true;
  });

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-brand-border gap-4">
          <div>
            <span className="text-[11px] uppercase tracking-[0.2em] font-sans text-brand-red font-medium">
              Fulfillment &amp; Transactions
            </span>
            <h1 className="font-serif text-3xl text-charcoal mt-1">Orders Management</h1>
            <p className="text-xs text-charcoal-muted mt-0.5">
              Review live test orders, update dispatch states, simulate refunds, and export CSV logs.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <a
              href="/api/admin/orders/export-csv"
              download="purl-and-petal-orders.csv"
              className="px-4 py-2 bg-charcoal hover:bg-brand-red text-cream text-xs uppercase tracking-wider font-sans rounded-md transition-colors flex items-center space-x-2"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </a>
            <button
              type="button"
              onClick={fetchOrders}
              className="p-2 border border-brand-border rounded-md hover:bg-brand-neutral text-charcoal"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {actionMessage && (
          <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-green-800 text-xs flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{actionMessage}</span>
          </div>
        )}

        {/* Filters & Search */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-sans">
          <div className="flex items-center space-x-2 overflow-x-auto w-full sm:w-auto">
            {["ALL", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "REFUNDED"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilterStatus(st)}
                className={`px-3 py-1.5 rounded-md uppercase tracking-wider transition-colors whitespace-nowrap ${
                  filterStatus === st
                    ? "bg-charcoal text-cream font-medium"
                    : "bg-white border border-brand-border text-charcoal-muted hover:text-charcoal"
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-charcoal-light absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search order #, customer, email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 border border-brand-border rounded-md bg-white focus:outline-none focus:border-charcoal text-xs"
            />
          </div>
        </div>

        {/* Orders Table */}
        <div className="bg-white rounded-xl border border-brand-border overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-[11px] uppercase tracking-wider text-charcoal-muted bg-brand-neutral/40 border-b border-brand-border">
                <tr>
                  <th className="py-3 px-4">Order #</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Items</th>
                  <th className="py-3 px-4">Total</th>
                  <th className="py-3 px-4">Payment</th>
                  <th className="py-3 px-4">Shipping Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border-subtle">
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-charcoal-muted">
                      No orders match your filter.
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-brand-neutral/20 transition-colors">
                      <td className="py-4 px-4 font-mono font-medium text-charcoal">
                        {ord.orderNumber}
                        <span className="block text-[10px] text-charcoal-light font-sans font-normal">
                          {new Date(ord.createdAt).toLocaleDateString([], {
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <span className="font-medium text-charcoal block">{ord.customerName}</span>
                        <span className="text-[11px] text-charcoal-muted">{ord.customerEmail}</span>
                        <span className="text-[11px] text-charcoal-light block">
                          {ord.shippingAddress?.city}, {ord.shippingAddress?.state}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-charcoal-muted">
                        {ord.items?.length || 0} creations
                        <span className="block text-[10px] text-charcoal-light truncate max-w-[140px]">
                          {ord.items?.[0]?.title}
                        </span>
                      </td>
                      <td className="py-4 px-4 font-semibold text-charcoal">
                        {formatINR(ord.totalPaise)}
                      </td>
                      <td className="py-4 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] uppercase tracking-wider font-semibold ${
                            ord.paymentStatus === "PAID"
                              ? "bg-emerald-100 text-emerald-800"
                              : ord.paymentStatus === "REFUNDED"
                              ? "bg-purple-100 text-purple-800"
                              : ord.paymentStatus === "FAILED"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {ord.paymentStatus}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <select
                          value={ord.shippingStatus}
                          onChange={(e) => handleUpdateStatus(ord.id, ord.status, e.target.value)}
                          className="bg-brand-neutral/60 border border-brand-border px-2 py-1 rounded text-xs text-charcoal focus:outline-none"
                        >
                          <option value="ORDER_RECEIVED">Order Received</option>
                          <option value="PROCESSING">Processing</option>
                          <option value="PACKED">Packed</option>
                          <option value="SHIPPED">Shipped</option>
                          <option value="OUT_FOR_DELIVERY">Out for Delivery</option>
                          <option value="DELIVERED">Delivered</option>
                        </select>
                      </td>
                      <td className="py-4 px-4 text-right space-x-2">
                        <Link
                          href={`/track?token=${ord.trackingToken}`}
                          target="_blank"
                          className="inline-block p-1 text-charcoal-muted hover:text-charcoal"
                          title="View Guest Tracking Page"
                        >
                          <ExternalLink className="w-4 h-4 inline" />
                        </Link>
                        {ord.paymentStatus === "PAID" && (
                          <button
                            type="button"
                            onClick={() => handleSimulateRefund(ord.id)}
                            className="px-2.5 py-1 text-[11px] border border-rose-300 text-rose-700 hover:bg-rose-50 rounded transition-colors"
                          >
                            Refund
                          </button>
                        )}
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

