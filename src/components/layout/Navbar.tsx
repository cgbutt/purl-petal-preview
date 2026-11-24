"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, ShoppingBag, Menu, X, Heart } from "lucide-react";
import { useState, useEffect } from "react";
import { useCartStore } from "@/lib/cart-store";
import { useSearchStore } from "@/lib/search-store";
import { useWishlistStore } from "@/lib/wishlist-store";

export function Navbar() {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [season, setSeason] = useState("everyday");

  const openCart = useCartStore((s) => s.openCart);
  const itemCount = useCartStore((s) => s.getItemCount());
  const openSearch = useSearchStore((s) => s.openSearch);
  const wishlistCount = useWishlistStore((s) => s.items.length);

  useEffect(() => {
    setMounted(true);
    const today = new Date();
    const day = (today.getMonth() + 1) * 100 + today.getDate();
    const events = [
      { start: 101, end: 101, theme: "new-year" },
      { start: 201, end: 214, theme: "valentine" },
      { start: 1120, end: 1225, theme: "christmas" },
      { start: 1226, end: 1231, theme: "new-year" },
    ];
    setSeason(events.find(event => day >= event.start && day <= event.end)?.theme ?? "everyday");
  }, []);

  const navLinks = [
    { href: "/shop", label: "Shop all" },
    { href: "/shop?filter=new", label: "New arrivals" },
    { href: "/about", label: "Our story" },
  ];

  return (
    <>
      {/* Announcement topbar */}
      <div className="bg-charcoal text-cream text-[11px] uppercase tracking-[0.2em] py-2 text-center font-sans font-medium px-4">
        <span>Complimentary domestic dispatch on bespoke orders above ₹999 &bull; Handcrafted in India</span>
      </div>

      <header
        data-season={season}
        className="store-nav sticky z-40"
      >
        {/* ABSOLUTE MATHEMATICALLY CENTERED WORDMARK (Dead-center across all viewports) */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-center pointer-events-auto z-20">
          <Link
            href="/"
            className="font-serif text-xl sm:text-2xl md:text-3xl lg:text-[2rem] tracking-tight text-charcoal hover:opacity-90 transition-opacity lowercase font-normal whitespace-nowrap block select-none"
          >
            purl &amp; petal
          </Link>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
          {/* Left: Primary Navigation */}
          <div className="flex items-center flex-1 z-10">
            <nav className="hidden lg:flex items-center space-x-5 text-[13px] tracking-[0.1em] uppercase font-sans text-charcoal">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`transition-colors hover:text-brand-red ${
                    pathname === link.href ? "text-brand-red font-semibold" : "text-charcoal"
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </nav>

            {/* Mobile hamburger button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 text-charcoal hover:text-brand-red -ml-2"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5 stroke-[1.5]" />
            </button>
          </div>

          {/* Right: Search, Wishlist & Bag */}
          <div className="flex items-center space-x-4 sm:space-x-6 justify-end flex-1 z-10">
            <button
              type="button"
              onClick={openSearch}
              className="flex items-center space-x-2 text-charcoal hover:text-brand-red transition-colors py-2"
              aria-label="Search catalogue"
            >
              <Search className="w-4 h-4 stroke-[1.5]" />
              <span className="hidden sm:inline text-[13px] tracking-[0.08em] uppercase font-sans">
                Search
              </span>
            </button>

            <Link
              href="/wishlist"
              className="hidden sm:flex items-center space-x-1.5 text-charcoal hover:text-brand-red transition-colors py-2"
              aria-label="View Wishlist"
            >
              <Heart className="w-4 h-4 stroke-[1.5]" />
              {mounted && wishlistCount > 0 && (
                <span className="text-[12px] font-sans font-medium text-brand-red">
                  ({wishlistCount})
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={openCart}
              className="flex items-center space-x-2 text-charcoal hover:text-brand-red transition-colors py-2 relative"
              aria-label="Shopping bag"
            >
              <ShoppingBag className="w-4 h-4 stroke-[1.5]" />
              <span className="text-[13px] tracking-[0.08em] uppercase font-sans">
                Bag {mounted ? `(${itemCount})` : "(0)"}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-charcoal/40 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-4/5 max-w-sm bg-cream h-full p-6 shadow-2xl flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-6 border-b border-brand-border">
                <span className="font-serif text-xl text-charcoal lowercase">purl &amp; petal</span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1 text-charcoal hover:text-brand-red"
                  aria-label="Close menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="py-8 flex flex-col space-y-6 text-sm tracking-[0.1em] uppercase font-sans">
                {navLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-charcoal hover:text-brand-red transition-colors"
                  >
                    {link.label}
                  </Link>
                ))}
                <Link
                  href="/wishlist"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-charcoal hover:text-brand-red transition-colors flex items-center justify-between"
                >
                  <span>Wishlist</span>
                  {mounted && wishlistCount > 0 && (
                    <span className="text-xs bg-brand-red text-cream px-2 py-0.5 rounded-full">
                      {wishlistCount}
                    </span>
                  )}
                </Link>
                <Link
                  href="/track"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-charcoal hover:text-brand-red transition-colors"
                >
                  Track Order
                </Link>
                <Link
                  href="/faq"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-charcoal hover:text-brand-red transition-colors"
                >
                  FAQ &amp; Care
                </Link>
              </div>
            </div>

            <div className="pt-6 border-t border-brand-border text-xs text-charcoal-muted">
              <p className="font-serif text-charcoal text-sm mb-1">Mindfully created by hand</p>
              <p>Pan-India Delivery &bull; Local Preview</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
