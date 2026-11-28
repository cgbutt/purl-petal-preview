import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { isAuthenticatedAdmin } from "@/lib/admin-auth";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { formatINR } from "@/lib/utils";
import {
  TrendingUp,
  ShoppingBag,
  Users,
  AlertTriangle,
  ArrowRight,
  Package,
  Boxes,
  Truck,
} from "lucide-react";

export const revalidate = 0;

export default async function AdminDashboardPage() {
  const isAuthed = await isAuthenticatedAdmin();
  if (!isAuthed) {
    redirect("/admin/login");
  }

  // Real Database Calculations
  const orders = await prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      items: true,
      shippingAddress: true,
      payments: true,
    },
  });

  const paidOrders = orders.filter((o) => o.paymentStatus === "PAID");
  const totalRevenuePaise = paidOrders.reduce((sum, o) => sum + o.totalPaise, 0);
  const totalOrdersCount = orders.length;
  const aovPaise = paidOrders.length > 0 ? Math.round(totalRevenuePaise / paidOrders.length) : 0;

  const totalCustomersCount = await prisma.customer.count();

  // Low stock calculation: ready-to-ship products with available inventory <= 10
  const lowStockInventories = await prisma.inventory.findMany({
    where: {
      stockQuantity: { lte: 10 },
      product: { isMadeToOrder: false, isArchived: false },
    },
    include: { product: true },
  });

  const recentOrders = orders.slice(0, 5);

  return (
    <AdminLayout>
      <div className="space-y-8">
        {/* Title Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-brand-border gap-4">
          <div>
            <span className="text-[11px] uppercase tracking-[0.2em] font-sans text-brand-red font-medium">
              Live Atelier Analytics
            </span>
            <h1 className="font-serif text-3xl text-charcoal mt-1">Dashboard Overview</h1>
            <p className="text-xs text-charcoal-muted mt-0.5">
              Live order, inventory, and revenue analytics from your database.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <Link
              href="/admin/products"
              className="px-4 py-2 bg-charcoal hover:bg-brand-red text-cream text-xs uppercase tracking-wider font-sans rounded-md transition-colors"
            >
              Manage Pieces
            </Link>
            <Link
              href="/admin/orders"
              className="px-4 py-2 border border-brand-border hover:border-charcoal text-charcoal text-xs uppercase tracking-wider font-sans rounded-md transition-colors"
            >
              View Orders
            </Link>
          </div>
        </div>

        {/* 4 Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Revenue */}
          <div className="bg-white p-6 rounded-xl border border-brand-border shadow-xs space-y-2">
            <div className="flex items-center justify-between text-xs text-charcoal-muted uppercase tracking-wider">
              <span>Total Revenue</span>
              <TrendingUp className="w-4 h-4 text-emerald-700" />
            </div>
            <p className="font-serif text-3xl text-charcoal font-semibold">
              {formatINR(totalRevenuePaise)}
            </p>
            <p className="text-[11px] text-charcoal-light">
              From {paidOrders.length} captured transactions
            </p>
          </div>

          {/* Orders */}
          <div className="bg-white p-6 rounded-xl border border-brand-border shadow-xs space-y-2">
            <div className="flex items-center justify-between text-xs text-charcoal-muted uppercase tracking-wider">
              <span>Orders Placed</span>
              <ShoppingBag className="w-4 h-4 text-brand-red" />
            </div>
            <p className="font-serif text-3xl text-charcoal font-semibold">
              {totalOrdersCount}
            </p>
            <p className="text-[11px] text-charcoal-light">
              {paidOrders.length} confirmed &bull; {totalOrdersCount - paidOrders.length} pending/test
            </p>
          </div>

          {/* Average Order Value */}
          <div className="bg-white p-6 rounded-xl border border-brand-border shadow-xs space-y-2">
            <div className="flex items-center justify-between text-xs text-charcoal-muted uppercase tracking-wider">
              <span>Average Basket (AOV)</span>
              <Package className="w-4 h-4 text-amber-700" />
            </div>
            <p className="font-serif text-3xl text-charcoal font-semibold">
              {formatINR(aovPaise)}
            </p>
            <p className="text-[11px] text-charcoal-light">Mean transaction value</p>
          </div>

          {/* Low Stock Alerts */}
          <div className="bg-white p-6 rounded-xl border border-brand-border shadow-xs space-y-2">
            <div className="flex items-center justify-between text-xs text-charcoal-muted uppercase tracking-wider">
              <span>Low-Stock Alerts</span>
              <AlertTriangle className="w-4 h-4 text-rose-600" />
            </div>
            <p className="font-serif text-3xl text-charcoal font-semibold">
              {lowStockInventories.length}
            </p>
            <p className="text-[11px] text-rose-700">
              {lowStockInventories.length > 0 ? "Replenishment recommended" : "Healthy stock levels"}
            </p>
          </div>
        </div>

        {/* Recent Orders Section */}
        <div className="bg-white rounded-xl border border-brand-border p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-brand-border pb-4">
            <div>
              <h2 className="font-serif text-xl text-charcoal">Recent Customer Orders</h2>
              <p className="text-xs text-charcoal-muted">Latest guest checkout activity</p>
            </div>
            <Link
              href="/admin/orders"
              className="text-xs uppercase tracking-wider font-sans text-brand-red hover:underline flex items-center space-x-1"
            >
              <span>All Orders ({orders.length})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <div className="text-center py-12 text-xs text-charcoal-muted">
              No orders have been recorded in SQLite yet. Visit the boutique and place a test order to see live analytics.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="text-[11px] uppercase tracking-wider text-charcoal-muted border-b border-brand-border">
                  <tr>
                    <th className="py-3 px-2">Order #</th>
                    <th className="py-3 px-2">Customer</th>
                    <th className="py-3 px-2">Total</th>
                    <th className="py-3 px-2">Payment</th>
                    <th className="py-3 px-2">Dispatch</th>
                    <th className="py-3 px-2">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border-subtle">
                  {recentOrders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-brand-neutral/30 transition-colors">
                      <td className="py-3.5 px-2 font-mono font-medium text-charcoal">
                        <Link href="/admin/orders" className="hover:text-brand-red underline">
                          {ord.orderNumber}
                        </Link>
                      </td>
                      <td className="py-3.5 px-2 text-charcoal">
                        <span className="font-medium">{ord.customerName}</span>
                        <span className="block text-[11px] text-charcoal-muted">{ord.customerEmail}</span>
                      </td>
                      <td className="py-3.5 px-2 font-semibold text-charcoal">
                        {formatINR(ord.totalPaise)}
                      </td>
                      <td className="py-3.5 px-2">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] uppercase tracking-wider font-semibold ${
                            ord.paymentStatus === "PAID"
                              ? "bg-emerald-100 text-emerald-800"
                              : ord.paymentStatus === "FAILED"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {ord.paymentStatus}
                        </span>
                      </td>
                      <td className="py-3.5 px-2">
                        <span className="px-2 py-0.5 rounded text-[10px] uppercase tracking-wider bg-brand-neutral text-charcoal font-medium">
                          {ord.shippingStatus.replace(/_/g, " ")}
                        </span>
                      </td>
                      <td className="py-3.5 px-2 text-charcoal-muted">
                        {new Date(ord.createdAt).toLocaleDateString([], {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Low Stock Alerts and Quick Restock */}
        {lowStockInventories.length > 0 && (
          <div className="bg-white rounded-xl border border-brand-border p-6 space-y-4">
            <div className="flex items-center space-x-2 text-rose-800">
              <AlertTriangle className="w-5 h-5" />
              <h3 className="font-serif text-lg text-charcoal">Inventory Attention Required</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {lowStockInventories.map((inv) => (
                <div
                  key={inv.id}
                  className="p-4 border border-rose-200 bg-rose-50/40 rounded-lg flex items-center justify-between"
                >
                  <div>
                    <h4 className="font-serif text-sm text-charcoal font-medium">
                      {inv.product.title}
                    </h4>
                    <span className="text-[11px] text-rose-700 font-semibold block mt-0.5">
                      Only {inv.stockQuantity} units left in stock
                    </span>
                  </div>
                  <Link
                    href="/admin/inventory"
                    className="px-3 py-1.5 bg-charcoal hover:bg-brand-red text-cream text-[10px] uppercase tracking-wider rounded transition-colors"
                  >
                    Restock
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

