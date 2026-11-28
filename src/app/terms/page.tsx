export default function TermsPage() {
  return (
    <div className="min-h-screen bg-cream py-16">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="space-y-2 pb-6 border-b border-brand-border">
          <div className="inline-block px-2.5 py-0.5 text-[10px] uppercase font-bold tracking-wider bg-amber-100 text-amber-900 border border-amber-300 rounded mb-2">
            Draft Policy &bull; Requires Legal Review Prior to Public Launch
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl text-charcoal">Terms &amp; Conditions</h1>
          <p className="text-xs text-charcoal-muted font-sans">Effective Date: November 2026</p>
        </div>

        <div className="space-y-6 text-xs sm:text-sm text-charcoal-muted font-sans font-light leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-serif text-lg text-charcoal font-medium">1. Agreement to Terms</h2>
            <p>
              By accessing the purl &amp; petal boutique and placing guest orders, you agree to these operational terms and guidelines.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-lg text-charcoal font-medium">2. Product Descriptions &amp; Pricing</h2>
            <p>
              All prices are stated in Indian Rupees (INR) and are inclusive of applicable domestic taxes. We reserve the right to modify prices and introduce limited seasonal collections.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-lg text-charcoal font-medium">3. Local Test Run Notice</h2>
            <p>
              This website is functioning in business test run mode with persistent local data and zero external cloud costs.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

