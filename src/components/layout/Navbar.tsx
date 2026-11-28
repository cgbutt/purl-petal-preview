"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, ShoppingBag, Menu, X, Heart } from "lucide-react";
import { useState, useEffect } from "react";
import { useCartStore } from "@/lib/cart-store";
import { useSearchStore } from "@/lib/search-store";
import { useWishlistStore } from "@/lib/wishlist-store";
import { PineSprigLeft, PineSprigRight } from "./EmbroiderySprigs";

export function Navbar() {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const openCart = useCartStore((s) => s.openCart);
  const itemCount = useCartStore((s) => s.getItemCount());
  const openSearch = useSearchStore((s) => s.openSearch);
  const wishlistCount = useWishlistStore((s) => s.items.length);

  useEffect(() => {
    setMounted(true);
  }, []);

  const navLinks = [
    { href: "/shop", label: "Shop All" },
    { href: "/shop?filter=new", label: "New Arrivals" },
  ];

  return (
    <>
      {/* Dark announcement strip at the top */}
      <div className="bg-charcoal text-cream text-[10.5px] sm:text-[11px] uppercase tracking-[0.2em] py-2 text-center font-sans font-medium px-4">
        <span>COMPLIMENTARY DOMESTIC DISPATCH ON BESPOKE ORDERS ABOVE ₹999 &bull; HANDCRAFTED IN INDIA</span>
      </div>

      {/* Floating White Pill with outside crescent embroidery sprigs */}
      <div className="sticky top-2 sm:top-3 z-40 w-full px-7 xs:px-8 sm:px-10 md:px-12 max-w-7xl mx-auto flex items-center justify-center select-none">
        <div className="relative w-full max-w-5xl flex items-center justify-center">

          {/* Left Crescent Sprig `(`: Sits outside the pill's rounded end with 8-12px clear space */}
          <div
            className="absolute right-full mr-2 sm:mr-2.5 top-1/2 -translate-y-1/2 flex items-center justify-center select-none pointer-events-none"
            aria-hidden="true"
          >
            <PineSprigLeft className="w-3.5 h-7 xs:w-4 xs:h-9 sm:w-5 sm:h-11 md:w-6 md:h-12 object-contain" />
          </div>

          {/* Floating White Pill Container with Fine Warm-Gray Border & Soft Shadow */}
          <header className="store-nav w-full relative">
            {/* EXACTLY CENTERED WORDMARK (Desktop lg+) */}
            <div className="hidden lg:block absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-center pointer-events-auto z-20">
              <Link
                href="/"
                className="font-serif text-2xl lg:text-[1.85rem] tracking-tight text-[#8B1E36] hover:text-[#631224] transition-colors font-normal whitespace-nowrap block"
                aria-label="Purl & Petal homepage"
              >
                Purl &amp; Petal
              </Link>
            </div>

            {/* Pill Inner Content */}
            <div className="w-full h-13 sm:h-14 flex items-center justify-between px-3 sm:px-6 lg:px-8 relative z-10">
              
              {/* Left Side: Desktop Links (Shop All, New Arrivals) OR Mobile Logo */}
              <div className="flex items-center min-w-0 flex-1">
                {/* Mobile Left Logo */}
                <Link
                  href="/"
                  className="lg:hidden font-serif text-[1.15rem] xs:text-[1.28rem] sm:text-2xl tracking-tight text-[#8B1E36] hover:text-[#631224] transition-colors font-normal whitespace-nowrap"
                  aria-label="Purl & Petal homepage"
                >
                  Purl &amp; Petal
                </Link>

                {/* Desktop Links: Shop All & New Arrivals in Cranberry #8B1E36 */}
                <nav className="hidden lg:flex items-center space-x-7 text-[12.5px] tracking-[0.12em] uppercase font-sans text-[#8B1E36] font-semibold">
                  {navLinks.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      className={`transition-colors hover:text-[#631224] ${
                        pathname === link.href ? "text-[#631224] underline underline-offset-4 decoration-1" : "text-[#8B1E36]"
                      }`}
                    >
                      {link.label}
                    </Link>
                  ))}
                </nav>
              </div>

              {/* Right Side: Search, Wishlist Heart, Bag (and Mobile Menu) */}
              <div className="flex items-center space-x-1 sm:space-x-4 lg:space-x-6 justify-end shrink-0">
                {/* Search Button */}
                <button
                  type="button"
                  onClick={openSearch}
                  className="flex items-center justify-center p-2 text-[#8B1E36] hover:text-[#631224] transition-colors min-w-[36px] min-h-[36px] rounded-full active:scale-95"
                  aria-label="Search catalogue"
                >
                  <Search className="w-4 h-4 stroke-[1.75]" />
                  <span className="hidden sm:inline ml-1.5 text-[12.5px] tracking-[0.1em] uppercase font-sans font-semibold">
                    SEARCH
                  </span>
                </button>

                {/* Wishlist Heart Icon (Tablet & Desktop) */}
                <Link
                  href="/wishlist"
                  className="hidden sm:flex items-center justify-center p-2 text-[#8B1E36] hover:text-[#631224] transition-colors min-w-[36px] min-h-[36px] rounded-full"
                  aria-label="View Wishlist"
                >
                  <Heart className="w-4 h-4 stroke-[1.75]" />
                  {mounted && wishlistCount > 0 && (
                    <span className="ml-1 text-[11px] font-sans font-semibold text-[#8B1E36]">
                      ({wishlistCount})
                    </span>
                  )}
                </Link>

                {/* Bag Button */}
                <button
                  type="button"
                  onClick={openCart}
                  className="flex items-center justify-center p-2 text-[#8B1E36] hover:text-[#631224] transition-colors min-w-[36px] min-h-[36px] rounded-full active:scale-95"
                  aria-label={`Shopping bag with ${mounted ? itemCount : 0} items`}
                >
                  <ShoppingBag className="w-4 h-4 stroke-[1.75]" />
                  <span className="hidden sm:inline ml-1.5 text-[12.5px] tracking-[0.1em] uppercase font-sans font-semibold">
                    BAG ({mounted ? itemCount : 0})
                  </span>
                  <span className="sm:hidden text-xs font-sans font-semibold text-[#8B1E36] ml-1">
                    ({mounted ? itemCount : 0})
                  </span>
                </button>

                {/* Mobile Hamburger Menu (Right Group, lg:hidden) */}
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  className="lg:hidden flex items-center justify-center p-2 text-[#8B1E36] hover:text-[#631224] transition-colors min-w-[36px] min-h-[36px] rounded-full active:scale-95"
                  aria-label="Open navigation menu"
                >
                  <Menu className="w-5 h-5 stroke-[1.75]" />
                </button>
              </div>

            </div>
          </header>

          {/* Right Crescent Sprig `)`: Sits outside the pill's rounded end with 8-12px clear space */}
          <div
            className="absolute left-full ml-2 sm:ml-2.5 top-1/2 -translate-y-1/2 flex items-center justify-center select-none pointer-events-none"
            aria-hidden="true"
          >
            <PineSprigRight className="w-3.5 h-7 xs:w-4 xs:h-9 sm:w-5 sm:h-11 md:w-6 md:h-12 object-contain" />
          </div>

        </div>
      </div>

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
                <Link
                  href="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className="font-serif text-xl text-[#8B1E36] font-medium"
                >
                  Purl &amp; Petal
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1 text-[#8B1E36] hover:text-[#631224]"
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
                    className="text-[#8B1E36] hover:text-[#631224] transition-colors font-medium"
                  >
                    {link.label}
                  </Link>
                ))}
                <Link
                  href="/wishlist"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-[#8B1E36] hover:text-[#631224] transition-colors flex items-center justify-between font-medium"
                >
                  <span>Wishlist</span>
                  {mounted && wishlistCount > 0 && (
                    <span className="text-xs bg-[#8B1E36] text-cream px-2 py-0.5 rounded-full">
                      {wishlistCount}
                    </span>
                  )}
                </Link>
                <Link
                  href="/track"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-[#8B1E36] hover:text-[#631224] transition-colors font-medium"
                >
                  Track Order
                </Link>
                <Link
                  href="/faq"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-[#8B1E36] hover:text-[#631224] transition-colors font-medium"
                >
                  FAQ &amp; Care
                </Link>
              </div>
            </div>

            <div className="pt-6 border-t border-brand-border text-xs text-charcoal-muted">
              <p className="font-serif text-[#8B1E36] text-sm mb-1 font-medium">Mindfully created by hand</p>
              <p>Pan-India Delivery &bull; Local Preview</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
