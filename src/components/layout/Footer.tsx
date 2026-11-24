import Link from "next/link";

export function Footer() {
  return (
    <footer className="bg-cream border-t border-brand-border mt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 lg:gap-16">
          {/* Brand Column */}
          <div className="md:col-span-1 space-y-4">
            <span className="font-serif text-2xl text-charcoal lowercase tracking-tight block">
              purl &amp; petal
            </span>
            <p className="text-xs leading-relaxed text-charcoal-muted font-sans font-light">
              A thoughtful studio crafting everlasting botanical blooms, companions, and bespoke gift boxes with pure cotton yarn.
            </p>
            <div className="pt-2">
              <span className="inline-block px-2.5 py-1 text-[10px] tracking-wider uppercase font-sans border border-brand-border text-charcoal-muted rounded">
                Test Mode &bull; ₹0 Budget Run
              </span>
            </div>
          </div>

          {/* Shop Column */}
          <div className="space-y-3">
            <h4 className="text-[11px] font-sans uppercase tracking-[0.2em] font-semibold text-charcoal">
              Collection
            </h4>
            <ul className="space-y-2 text-xs text-charcoal-muted font-sans font-light">
              <li>
                <Link href="/shop" className="hover:text-brand-red transition-colors">
                  All Creations
                </Link>
              </li>
              <li>
                <Link href="/shop?category=bouquets" className="hover:text-brand-red transition-colors">
                  Crochet Bouquets
                </Link>
              </li>
              <li>
                <Link href="/shop?category=flowers" className="hover:text-brand-red transition-colors">
                  Single Stems
                </Link>
              </li>
              <li>
                <Link href="/shop?category=plushies" className="hover:text-brand-red transition-colors">
                  Soft Companions
                </Link>
              </li>
              <li>
                <Link href="/shop?category=seasonal" className="hover:text-brand-red transition-colors">
                  Festive &amp; Seasonal
                </Link>
              </li>
            </ul>
          </div>

          {/* Boutique Services */}
          <div className="space-y-3">
            <h4 className="text-[11px] font-sans uppercase tracking-[0.2em] font-semibold text-charcoal">
              Boutique
            </h4>
            <ul className="space-y-2 text-xs text-charcoal-muted font-sans font-light">
              <li>
                <Link href="/about" className="hover:text-brand-red transition-colors">
                  Our Story &amp; Philosophy
                </Link>
              </li>
              <li>
                <Link href="/track" className="hover:text-brand-red transition-colors">
                  Track Your Package
                </Link>
              </li>
              <li>
                <Link href="/faq" className="hover:text-brand-red transition-colors">
                  Yarn Care &amp; Longevity
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-brand-red transition-colors">
                  Custom Orders &amp; Studio
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-brand-red transition-colors font-medium text-brand-red">
                  Admin Dashboard &rarr;
                </Link>
              </li>
            </ul>
          </div>

          {/* Editorial & Policies */}
          <div className="space-y-3">
            <h4 className="text-[11px] font-sans uppercase tracking-[0.2em] font-semibold text-charcoal">
              Policies <span className="text-[9px] uppercase tracking-wider text-charcoal-light font-normal">(Drafts)</span>
            </h4>
            <ul className="space-y-2 text-xs text-charcoal-muted font-sans font-light">
              <li>
                <Link href="/shipping-policy" className="hover:text-brand-red transition-colors">
                  Shipping &amp; Dispatch
                </Link>
              </li>
              <li>
                <Link href="/returns-policy" className="hover:text-brand-red transition-colors">
                  Returns &amp; Cancellations
                </Link>
              </li>
              <li>
                <Link href="/privacy-policy" className="hover:text-brand-red transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-brand-red transition-colors">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-16 pt-8 border-t border-brand-border flex flex-col sm:flex-row items-center justify-between text-[11px] text-charcoal-light font-sans space-y-4 sm:space-y-0">
          <p>&copy; {new Date().getFullYear()} purl &amp; petal. All rights reserved. Locally hosted test environment.</p>
          <p className="font-serif text-charcoal-muted">Crafted with care, yarn and love.</p>
        </div>
      </div>
    </footer>
  );
}

