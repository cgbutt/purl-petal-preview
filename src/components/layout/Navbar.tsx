"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, ShoppingBag, Menu, X } from "lucide-react";
import { useState, useEffect } from "react";
import { useCartStore } from "@/lib/cart-store";
import { useSearchStore } from "@/lib/search-store";

export function Navbar() {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const openCart = useCartStore((s) => s.openCart);
  const itemCount = useCartStore((s) => s.getItemCount());
  const openSearch = useSearchStore((s) => s.openSearch);

  useEffect(() => {
    setMounted(true);
  }, []);

  const navLinks = [
    { href: "/shop?category=bouquets", label: "Bouquets" },
    { href: "/shop?category=plushies", label: "Dolls & plushies" },
    { href: "/about", label: "Our story" },
    { href: "/track", label: "Track order" },
  ];

  return (
    <>
      <header className="nav store-nav fixed top-0 inset-x-0 z-40 h-[64px] sm:h-[72px] select-none">
        <div className="wrap h-full flex items-center justify-between gap-4">
          <a href="#main-content" className="skip-link">
            Skip to content
          </a>

          {/* Left: Brand Wordmark with subtle embroidery sprig */}
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/"
              className="font-serif text-[20px] sm:text-[22px] leading-none tracking-tight text-[#281C17] hover:text-[#752A23] transition-colors font-normal whitespace-nowrap inline-flex items-center min-h-[44px]"
              aria-label="Nani Ki Dukaan homepage"
            >
              <img className="nani-nav-logo" src="/assets/nani-ki-dukaan.webp" alt="Nani Ki Dukaan" />
            </Link>
          </div>

          {/* Center: Desktop Navigation Links (15px uniform) */}
          <nav
            aria-label="Primary"
            className="hidden lg:flex items-center gap-7 text-[15px] font-sans font-medium"
          >
            {navLinks.map((link) => {
              const isCurrent = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={isCurrent ? "page" : undefined}
                  className={`inline-flex items-center min-h-[44px] whitespace-nowrap transition-colors ${isCurrent
                      ? "text-[#752A23] border-b-2 border-[#281C17]"
                      : "text-[#281C17] hover:text-[#752A23]"
                    }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Right: Search, Bag, Primary Action & Mobile Menu */}
          <div className="flex items-center gap-1 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={openSearch}
              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] px-2 text-[15px] font-sans font-medium text-[#281C17] hover:text-[#752A23] rounded-none transition-colors"
              aria-label="Search catalogue"
            >
              <Search className="w-4 h-4 stroke-[1.75]" aria-hidden="true" />
              <span className="hidden xl:inline ml-1.5">Search</span>
            </button>

            <button
              type="button"
              onClick={openCart}
              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] px-2 text-[15px] font-sans font-medium text-[#281C17] hover:text-[#752A23] rounded-none transition-colors"
              aria-label={`Shopping bag with ${mounted ? itemCount : 0} items`}
            >
              <ShoppingBag className="w-4 h-4 stroke-[1.75]" aria-hidden="true" />
              <span className="ml-1 text-[14px] sm:text-[15px] font-medium">
                ({mounted ? itemCount : 0})
              </span>
            </button>

            <Link
              href="/shop"
              className="hidden sm:inline-flex items-center justify-center h-[44px] px-6 rounded-none bg-brand-red hover:bg-brand-red-hover !text-cream text-[15px] font-sans font-medium whitespace-nowrap transition-colors"
            >
              Shop all
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              className="lg:hidden inline-flex items-center justify-center min-w-[44px] min-h-[44px] text-[#281C17] hover:text-[#752A23] rounded-none border border-brand-border transition-colors"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5 stroke-[1.75]" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5 stroke-[1.75]" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-charcoal/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-full max-w-sm bg-cream h-full p-6 shadow-2xl flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-brand-border">
                <Link
                  href="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className="font-serif text-xl text-[#281C17] font-medium inline-flex items-center min-h-[44px]"
                >
                  <img className="nani-nav-logo" src="/assets/nani-ki-dukaan.webp" alt="Nani Ki Dukaan" />
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] text-[#281C17] hover:text-[#752A23]"
                  aria-label="Close menu"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              <div className="py-6 flex flex-col gap-2 text-[16px] font-sans">
                <Link
                  href="/shop"
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-h-[48px] inline-flex items-center justify-center rounded-none bg-brand-red text-cream font-medium mb-3"
                >
                  Shop all
                </Link>
                {navLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="min-h-[56px] inline-flex items-center text-[#281C17] hover:text-[#752A23] border-b border-brand-border-subtle font-medium"
                  >
                    {link.label}
                  </Link>
                ))}
                <Link
                  href="/wishlist"
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-h-[56px] inline-flex items-center text-[#281C17] hover:text-[#752A23] border-b border-brand-border-subtle font-medium"
                >
                  Wishlist
                </Link>
                <Link
                  href="/faq"
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-h-[56px] inline-flex items-center text-[#281C17] hover:text-[#752A23] font-medium"
                >
                  Yarn Care &amp; FAQ
                </Link>
              </div>
            </div>

            <div className="pt-4 border-t border-brand-border text-[14px] text-charcoal-muted">
              <p>Handcrafted in India · Free shipping at ₹999+</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
