export default function ReturnsPolicyPage() {
  return (
    <div className="min-h-screen bg-cream py-16">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="space-y-2 pb-6 border-b border-brand-border">
          <div className="inline-block px-2.5 py-0.5 text-[10px] uppercase font-bold tracking-wider bg-amber-100 text-amber-900 border border-amber-300 rounded mb-2">
            Draft Policy &bull; Requires Legal Review Prior to Public Launch
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl text-charcoal">Returns &amp; Refund Policy</h1>
          <p className="text-xs text-charcoal-muted font-sans">Effective Date: November 2026</p>
        </div>

        <div className="space-y-6 text-xs sm:text-sm text-charcoal-muted font-sans font-light leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-serif text-lg text-charcoal font-medium">1. Artisanal Handmade Nature</h2>
            <p>
              Because each purl &amp; petal creation is crafted by human hands with cotton yarn, minute natural variations in stitch tension and petal shape are celebratory hallmarks of handmade artistry, not defects.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-lg text-charcoal font-medium">2. Transit Damage &amp; Replacements</h2>
            <p>
              If your parcel arrives damaged or compromised during courier transit, notify our concierge at <code>concierge@purlandpetal.com</code> within 48 hours of delivery with photographic evidence. We will promptly dispatch a replacement or issue a full refund.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-lg text-charcoal font-medium">3. Order Cancellations</h2>
            <p>
              Orders may be cancelled free of charge prior to fulfillment or dispatch. Once a piece has been handed over to the courier, standard transit terms apply.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-lg text-charcoal font-medium">4. Simulated Refund Execution</h2>
            <p>
              In this local testing environment, refund requests can be tested directly from the protected Admin Dashboard, simulating immediate credit adjustments and local refund confirmation email generation.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

