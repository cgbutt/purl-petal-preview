"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { formatINR } from "@/lib/utils";
import {
  Download,
  Search,
  CheckCircle2,
  RefreshCw,
  Truck,
  ExternalLink,
  AlertCircle,
  X,
  Gift,
  RotateCcw,
} from "lucide-react";

function AdminOrdersContent() {
  const searchParams = useSearchParams();
  const highlightId = searchParams.get("highlight") || "";

  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [search, setSearch] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [shiprocketConfigured, setShiprocketConfigured] = useState(false);

  // Dispatch modal state
  const [dispatchOrder, setDispatchOrder] = useState<any | null>(null);
  const [courierName, setCourierName] = useState("Delhivery");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [trackingUrl, setTrackingUrl] = useState("");
  const [estimatedDeliveryDays, setEstimatedDeliveryDays] = useState("4");
  const [submittingShip, setSubmittingShip] = useState(false);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const [ordersRes, settingsRes] = await Promise.all([
        fetch("/api/admin/orders"),
        fetch("/api/admin/settings"),
      ]);
      const data = await ordersRes.json();
      if (data.success) {
        setOrders(data.orders);
      }
      if (settingsRes.ok) {
        const sData = await settingsRes.json();
        setShiprocketConfigured(Boolean(sData?.integrations?.shiprocketConfigured));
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

  const flashSuccess = (msg: string) => {
    setErrorMessage("");
    setActionMessage(msg);
    setTimeout(() => setActionMessage(""), 4500);
  };

  const flashError = (msg: string) => {
    setActionMessage("");
    setErrorMessage(msg);
  };

  const handleUpdateStatus = async (orderId: string, status: string, shippingStatus?: string) => {
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, shippingStatus }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        flashSuccess("Order status updated.");
        await fetchOrders();
      } else {
        flashError(data.error || "Could not update order status.");
      }
    } catch {
      flashError("Network error updating order status.");
    }
  };

  const handleOpenDispatch = (ord: any) => {
    const existing = ord.shipments?.[0];
    setDispatchOrder(ord);
    setCourierName(existing?.carrier || "Delhivery");
    setTrackingNumber(existing?.trackingNumber || "");
    setTrackingUrl(existing?.trackingUrl || "");
    setEstimatedDeliveryDays(String(existing?.estimatedDeliveryDays || ord.estimatedTransitDays || 4));
  };

  const handleManualShipSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dispatchOrder) return;
    setSubmittingShip(true);
    try {
      const res = await fetch(`/api/admin/orders/${dispatchOrder.id}/ship`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "manual",
          courierName,
          trackingNumber,
          trackingUrl,
          estimatedDeliveryDays: Number(estimatedDeliveryDays) || 4,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setDispatchOrder(null);
        flashSuccess(`Order #${dispatchOrder.orderNumber} marked Shipped & customer notified.`);
        await fetchOrders();
      } else {
        flashError(data.error || "Failed to save shipment tracking.");
      }
    } catch {
      flashError("Failed to save shipment tracking.");
    } finally {
      setSubmittingShip(false);
    }
  };

  const handleBookShiprocket = async () => {
    if (!dispatchOrder) return;
    setSubmittingShip(true);
    try {
      const res = await fetch(`/api/admin/orders/${dispatchOrder.id}/ship`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "shiprocket" }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setDispatchOrder(null);
        flashSuccess(
          `Shiprocket AWB ${data.shipment.trackingNumber} assigned via ${data.shipment.carrier}.`
        );
        await fetchOrders();
      } else {
        flashError(data.error || "Shiprocket booking failed.");
      }
    } catch {
      flashError("Shiprocket booking request failed.");
    } finally {
      setSubmittingShip(false);
    }
  };

  const handleCancelOrder = async (ord: any) => {
    const reason = window.prompt(
      `Cancel order #${ord.orderNumber} and restore ready-to-ship stock? Enter reason:`,
      "Cancelled before dispatch"
    );
    if (!reason) return;
    try {
      const res = await fetch(`/api/admin/orders/${ord.id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        flashSuccess(`Order #${ord.orderNumber} cancelled. Restored ${data.restoredUnits || 0} unit(s).`);
        await fetchOrders();
      } else {
        flashError(data.error || "Could not cancel order.");
      }
    } catch {
      flashError("Network error cancelling order.");
    }
  };

  const handleRefundOrder = async (ord: any) => {
    const reason = window.prompt(
      `Issue Razorpay refund for #${ord.orderNumber} (${formatINR(ord.totalPaise)})? Enter reason:`,
      "Customer requested cancellation / refund"
    );
    if (!reason) return;

    try {
      const res = await fetch(`/api/admin/orders/${ord.id}/refund`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        flashSuccess(data.message || "Refund initiated via Razorpay.");
        await fetchOrders();
      } else {
        flashError(data.error || "Razorpay refund failed.");
      }
    } catch {
      flashError("Network error triggering refund.");
    }
  };

  const handleSyncRefund = async (orderId: string) => {
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/refund`, {
        method: "PATCH",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        flashSuccess(`Refund status synced from Razorpay: ${data.status}`);
        await fetchOrders();
      } else {
        flashError(data.error || "Could not sync refund status.");
      }
    } catch {
      flashError("Failed to sync refund status.");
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
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-brand-border gap-4">
          <div>
            <span className="text-[11px] uppercase tracking-[0.2em] font-sans text-brand-red font-medium">
              Fulfilment &amp; Dispatch
            </span>
            <h1 className="font-serif text-3xl text-charcoal mt-1">Orders Management</h1>
            <p className="text-xs text-charcoal-muted mt-0.5">
              Review verified paid orders, enter manual courier AWB tracking, manage refunds, and export CSV logs.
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

        {errorMessage && (
          <div className="p-3 bg-red-50 border border-brand-red/30 rounded-lg text-brand-red text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-sans">
          <div className="flex items-center space-x-2 overflow-x-auto w-full sm:w-auto">
            {["ALL", "CONFIRMED", "NEEDS_ATTENTION", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED", "PENDING_PAYMENT"].map(
              (st) => (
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
                  {st.replace(/_/g, " ")}
                </button>
              )
            )}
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

        <div className="bg-white rounded-xl border border-brand-border overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-[11px] uppercase tracking-wider text-charcoal-muted bg-brand-neutral/40 border-b border-brand-border">
                <tr>
                  <th className="py-3 px-4">Order #</th>
                  <th className="py-3 px-4">Customer &amp; Destination</th>
                  <th className="py-3 px-4">Items &amp; Gift Note</th>
                  <th className="py-3 px-4">Total</th>
                  <th className="py-3 px-4">Payment</th>
                  <th className="py-3 px-4">Fulfilment / Tracking</th>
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
                  filteredOrders.map((ord) => {
                    const shipment = ord.shipments?.[0];
                    const isHighlighted = highlightId && ord.id === highlightId;
                    return (
                      <tr
                        key={ord.id}
                        className={`transition-colors ${
                          isHighlighted
                            ? "bg-amber-50/70 ring-1 ring-inset ring-amber-300"
                            : "hover:bg-brand-neutral/20"
                        }`}
                      >
                        <td className="py-4 px-4 font-mono font-medium text-charcoal align-top">
                          {ord.orderNumber}
                          <span className="block text-[10px] text-charcoal-light font-sans font-normal mt-0.5">
                            {new Date(ord.createdAt).toLocaleString([], {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                          {ord.status === "NEEDS_ATTENTION" && (
                            <span className="inline-block mt-1 px-1.5 py-0.5 bg-amber-100 text-amber-900 text-[9px] font-sans rounded uppercase">
                              Needs Stock Review
                            </span>
                          )}
                        </td>

                        <td className="py-4 px-4 align-top">
                          <span className="font-medium text-charcoal block">{ord.customerName}</span>
                          <span className="text-[11px] text-charcoal-muted block">{ord.customerEmail}</span>
                          <span className="text-[11px] text-charcoal-light block">
                            +91 {ord.customerPhone}
                          </span>
                          {ord.shippingAddress && (
                            <span className="text-[11px] text-charcoal-light block mt-0.5">
                              {ord.shippingAddress.city}, {ord.shippingAddress.state} ({ord.shippingAddress.postalCode})
                            </span>
                          )}
                        </td>

                        <td className="py-4 px-4 align-top space-y-1 max-w-[240px]">
                          {ord.items?.map((item: any) => (
                            <div key={item.id} className="text-[11px] text-charcoal">
                              <span className="font-medium">{item.title}</span>
                              {item.variantName ? ` (${item.variantName})` : ""} &times; {item.quantity}
                              <span
                                className={`ml-1.5 px-1.5 py-0.2 rounded text-[9px] uppercase ${
                                  item.isMadeToOrder
                                    ? "bg-amber-100 text-amber-900"
                                    : "bg-emerald-50 text-emerald-800"
                                }`}
                              >
                                {item.isMadeToOrder ? `Made (${item.productionDays}d)` : "Ready"}
                              </span>
                            </div>
                          ))}
                          {ord.giftMessage && (
                            <div className="mt-1 p-1.5 bg-brand-neutral/40 rounded text-[10px] italic text-charcoal flex items-start space-x-1">
                              <Gift className="w-3 h-3 text-brand-red shrink-0 mt-0.5" />
                              <span>&ldquo;{ord.giftMessage}&rdquo;</span>
                            </div>
                          )}
                        </td>

                        <td className="py-4 px-4 font-semibold text-charcoal align-top">
                          {formatINR(ord.totalPaise)}
                        </td>

                        <td className="py-4 px-4 align-top space-y-1">
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[10px] uppercase tracking-wider font-semibold ${
                              ord.paymentStatus === "PAID"
                                ? "bg-emerald-100 text-emerald-800"
                                : ord.paymentStatus === "REFUNDED"
                                ? "bg-purple-100 text-purple-800"
                                : ord.paymentStatus === "REFUND_PENDING"
                                ? "bg-indigo-100 text-indigo-800"
                                : ord.paymentStatus === "FAILED" || ord.paymentStatus === "CANCELLED"
                                ? "bg-rose-100 text-rose-800"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {ord.paymentStatus}
                          </span>
                          {ord.payments?.[0]?.providerPaymentId && (
                            <span className="block font-mono text-[10px] text-charcoal-light">
                              {ord.payments[0].providerPaymentId}
                            </span>
                          )}
                        </td>

                        <td className="py-4 px-4 align-top space-y-2">
                          <select
                            value={ord.shippingStatus}
                            onChange={(e) => handleUpdateStatus(ord.id, ord.status, e.target.value)}
                            className="bg-brand-neutral/60 border border-brand-border px-2 py-1 rounded text-xs text-charcoal focus:outline-none block"
                          >
                            <option value="AWAITING_PAYMENT">Awaiting Payment</option>
                            <option value="PREPARING">Preparing</option>
                            <option value="PACKED">Packed</option>
                            <option value="SHIPPED">Shipped</option>
                            <option value="OUT_FOR_DELIVERY">Out for Delivery</option>
                            <option value="DELIVERED">Delivered</option>
                            <option value="CANCELLED">Cancelled</option>
                          </select>
                          {shipment ? (
                            <div className="text-[11px] text-charcoal-muted">
                              <span className="font-medium text-charcoal">{shipment.carrier}</span>
                              <span className="block font-mono">{shipment.trackingNumber}</span>
                            </div>
                          ) : (
                            <span className="text-[10px] text-charcoal-light block">
                              No shipment created yet
                            </span>
                          )}
                        </td>

                        <td className="py-4 px-4 text-right align-top">
                          <div className="flex flex-col items-end gap-1.5">
                            <div className="flex items-center space-x-1.5">
                              {ord.paymentStatus === "PAID" && ord.status !== "CANCELLED" && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenDispatch(ord)}
                                  className="px-2.5 py-1 text-[11px] bg-charcoal hover:bg-brand-red text-cream rounded transition-colors flex items-center space-x-1"
                                >
                                  <Truck className="w-3 h-3" />
                                  <span>{shipment ? "Edit Tracking" : "Mark Shipped"}</span>
                                </button>
                              )}
                              <Link
                                href={`/track?token=${ord.trackingToken}`}
                                target="_blank"
                                className="p-1 border border-brand-border rounded text-charcoal-muted hover:text-charcoal"
                                title="View Protected Customer Tracking"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </Link>
                            </div>

                            <div className="flex items-center space-x-1.5">
                              {ord.status !== "CANCELLED" &&
                                ord.status !== "REFUNDED" &&
                                !["SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED"].includes(ord.shippingStatus) && (
                                  <button
                                    type="button"
                                    onClick={() => handleCancelOrder(ord)}
                                    className="px-2 py-0.5 text-[10px] border border-brand-border text-charcoal-muted hover:text-brand-red rounded"
                                  >
                                    Cancel
                                  </button>
                                )}

                              {ord.paymentStatus === "PAID" && (
                                <button
                                  type="button"
                                  onClick={() => handleRefundOrder(ord)}
                                  className="px-2 py-0.5 text-[10px] border border-rose-300 text-rose-700 hover:bg-rose-50 rounded"
                                >
                                  Refund
                                </button>
                              )}

                              {ord.paymentStatus === "REFUND_PENDING" && (
                                <button
                                  type="button"
                                  onClick={() => handleSyncRefund(ord.id)}
                                  className="px-2 py-0.5 text-[10px] border border-indigo-300 text-indigo-700 hover:bg-indigo-50 rounded flex items-center space-x-1"
                                >
                                  <RotateCcw className="w-2.5 h-2.5" />
                                  <span>Sync Refund</span>
                                </button>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Dispatch / Tracking Modal */}
        {dispatchOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="fixed inset-0 bg-charcoal/40 backdrop-blur-xs" onClick={() => setDispatchOrder(null)} />
            <div className="relative w-full max-w-lg bg-white rounded-2xl border border-brand-border shadow-2xl z-10 p-6 sm:p-8 space-y-5 text-xs font-sans">
              <div className="flex items-center justify-between border-b border-brand-border pb-3">
                <div>
                  <h2 className="font-serif text-2xl text-charcoal">
                    Dispatch #{dispatchOrder.orderNumber}
                  </h2>
                  <p className="text-[11px] text-charcoal-muted">
                    Saving tracking marks the order Shipped and emails {dispatchOrder.customerEmail}.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDispatchOrder(null)}
                  className="p-1 text-charcoal-light hover:text-brand-red"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {shiprocketConfigured && !dispatchOrder.shipments?.[0]?.shiprocketShipmentId && (
                <div className="p-3 bg-brand-neutral/40 border border-brand-border rounded-lg flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-charcoal">Shiprocket Automation Ready</p>
                    <p className="text-[11px] text-charcoal-muted">
                      Create shipment &amp; assign AWB via Shiprocket (idempotent).
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={submittingShip}
                    onClick={handleBookShiprocket}
                    className="px-3.5 py-2 bg-charcoal hover:bg-brand-red text-cream rounded font-medium shrink-0 disabled:opacity-50"
                  >
                    Book Shiprocket
                  </button>
                </div>
              )}

              <form onSubmit={handleManualShipSubmit} className="space-y-4">
                <div>
                  <label className="block text-charcoal font-medium mb-1">Courier Name *</label>
                  <input
                    type="text"
                    required
                    value={courierName}
                    onChange={(e) => setCourierName(e.target.value)}
                    placeholder="e.g. India Post Speed Post, Delhivery, DTDC, Blue Dart"
                    className="w-full px-3 py-2 border border-brand-border rounded-md focus:outline-none focus:border-charcoal"
                  />
                </div>

                <div>
                  <label className="block text-charcoal font-medium mb-1">AWB / Tracking Number *</label>
                  <input
                    type="text"
                    required
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    placeholder="e.g. DL748291042IN"
                    className="w-full px-3 py-2 border border-brand-border rounded-md font-mono focus:outline-none focus:border-charcoal"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-charcoal font-medium mb-1">Courier Tracking URL (Optional)</label>
                    <input
                      type="url"
                      value={trackingUrl}
                      onChange={(e) => setTrackingUrl(e.target.value)}
                      placeholder="https://www.delhivery.com/track/..."
                      className="w-full px-3 py-2 border border-brand-border rounded-md focus:outline-none focus:border-charcoal"
                    />
                  </div>
                  <div>
                    <label className="block text-charcoal font-medium mb-1">Est. Transit (Days)</label>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={estimatedDeliveryDays}
                      onChange={(e) => setEstimatedDeliveryDays(e.target.value)}
                      className="w-full px-3 py-2 border border-brand-border rounded-md focus:outline-none focus:border-charcoal"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-brand-border flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={() => setDispatchOrder(null)}
                    className="px-4 py-2 border border-brand-border rounded-md text-charcoal hover:bg-brand-neutral"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingShip}
                    className="px-5 py-2 bg-brand-red hover:bg-brand-red-hover text-cream uppercase tracking-wider font-medium rounded-md disabled:opacity-50"
                  >
                    {submittingShip ? "Saving..." : "Save & Notify Customer"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-cream py-16" />}>
      <AdminOrdersContent />
    </Suspense>
  );
}
