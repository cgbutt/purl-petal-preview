"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Boxes,
  Tag,
  Truck,
  Mail,
  Settings,
  LogOut,
  ExternalLink,
} from "lucide-react";

interface AdminLayoutProps {
  children: React.ReactNode;
}

export function AdminLayout({ children }: AdminLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await fetch("/api/admin/auth/login", { method: "DELETE" });
      router.push("/admin/login");
      router.refresh();
    } catch (e) {
      console.error(e);
    }
  };

  const navItems = [
    { label: "Overview", href: "/admin", icon: LayoutDashboard },
    { label: "Products", href: "/admin/products", icon: Package },
    { label: "Orders", href: "/admin/orders", icon: ShoppingBag },
    { label: "Inventory", href: "/admin/inventory", icon: Boxes },
    { label: "Coupons", href: "/admin/coupons", icon: Tag },
    { label: "Shipping", href: "/admin/shipping", icon: Truck },
    { label: "Email Logs", href: "/admin/emails", icon: Mail },
    { label: "Settings", href: "/admin/settings", icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-cream flex flex-col font-sans">
      <div className="bg-charcoal text-cream text-[11px] px-4 sm:px-6 py-2 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          <span>Authenticated Seller Session</span>
        </div>
        <div className="flex items-center space-x-4">
          <Link
            href="/"
            prefetch={false}
            target="_blank"
            className="flex items-center space-x-1 text-cream/80 hover:text-cream transition-colors"
          >
            <span>View Storefront</span>
            <ExternalLink className="w-3 h-3" />
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center space-x-1 text-cream/70 hover:text-brand-red transition-colors"
          >
            <LogOut className="w-3 h-3" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col md:flex-row">
        <aside className="w-full md:w-64 bg-white border-r border-brand-border p-6 flex flex-col justify-between shrink-0">
          <div className="space-y-6">
            <div>
              <Link href="/admin" className="font-serif text-2xl text-[#8B1E36] tracking-tight block">
                Purl &amp; Petal
              </Link>
              <span className="text-[10px] uppercase tracking-[0.2em] font-sans text-brand-red font-medium block mt-0.5">
                Admin Console
              </span>
            </div>

            <nav className="space-y-1 text-xs">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  item.href === "/admin"
                    ? pathname === "/admin"
                    : pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch={false}
                    className={`flex items-center space-x-3 px-3.5 py-2.5 rounded-lg transition-colors ${
                      isActive
                        ? "bg-charcoal text-cream font-medium"
                        : "text-charcoal-muted hover:bg-brand-neutral/60 hover:text-charcoal"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="pt-6 border-t border-brand-border text-[11px] text-charcoal-light space-y-1">
            <Link href="/admin/settings" className="font-medium text-charcoal hover:text-brand-red block">
              Integration Status &rarr;
            </Link>
            <p>Razorpay &bull; Shipping &bull; Email</p>
          </div>
        </aside>

        <main className="flex-1 p-6 sm:p-10 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
