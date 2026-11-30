export default function ShippingPolicyPage() {
  return (
    <div className="min-h-screen bg-cream py-16">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="space-y-2 pb-6 border-b border-brand-border">
          <div className="inline-block px-2.5 py-0.5 text-[10px] uppercase font-bold tracking-wider bg-amber-100 text-amber-900 border border-amber-300 rounded mb-2">
            Draft Policy &bull; Requires Legal Review Prior to Public Launch
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl text-charcoal">Shipping &amp; Delivery Policy</h1>
          <p className="text-xs text-charcoal-muted font-sans">Effective Date: November 2026</p>
        </div>

        <div className="space-y-6 text-xs sm:text-sm text-charcoal-muted font-sans font-light leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-serif text-lg text-charcoal font-medium">1. Pan-India Delivery Coverage</h2>
            <p>
              purl &amp; petal provides door-to-door delivery across all serviceable Indian PIN codes via trusted surface and express logistics partners.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-lg text-charcoal font-medium">2. Shipping Charges &amp; Free Shipping</h2>
            <p>
              Standard courier shipping is charged at a flat fee of ₹79.00 on orders with a bag subtotal below ₹999.00. Orders with a bag subtotal of ₹999.00 or higher (or an eligible free-shipping coupon) automatically receive complimentary domestic shipping.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-lg text-charcoal font-medium">3. Processing &amp; Turnaround Times</h2>
            <p>
              &bull; <strong>Ready to Ship:</strong> Dispatched from our studio within 24 to 48 hours.<br />
              &bull; <strong>Made to Order:</strong> Handcrafted to your specifications within 2 to 3 business days prior to dispatch.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-lg text-charcoal font-medium">4. Tracking Your Consignment</h2>
            <p>
              Once your parcel has been handed over to our courier, you will receive an automatic tracking token. You may track package progress at any time via our guest tracking page at <code>/track</code>.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

