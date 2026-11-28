export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-cream py-16">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="space-y-2 pb-6 border-b border-brand-border">
          <div className="inline-block px-2.5 py-0.5 text-[10px] uppercase font-bold tracking-wider bg-amber-100 text-amber-900 border border-amber-300 rounded mb-2">
            Draft Policy &bull; Requires Legal Review Prior to Public Launch
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl text-charcoal">Privacy Policy</h1>
          <p className="text-xs text-charcoal-muted font-sans">Effective Date: November 2026</p>
        </div>

        <div className="space-y-6 text-xs sm:text-sm text-charcoal-muted font-sans font-light leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-serif text-lg text-charcoal font-medium">1. Information We Collect</h2>
            <p>
              We collect your name, shipping address, email address, and telephone number solely for the purposes of delivering your bespoke orders and generating order confirmations.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-lg text-charcoal font-medium">2. Payment Security &amp; Credentials</h2>
            <p>
              purl &amp; petal never stores sensitive financial instruments, real card numbers, or UPI PINs. In this local ₹0 infrastructure mode, all transactions are dummy simulations.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-lg text-charcoal font-medium">3. Data Retention</h2>
            <p>
              Order records are preserved in your local SQLite database for historical bookkeeping and guest tracking lookup.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

