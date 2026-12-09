export default function FAQPage() {
  const faqs = [
    {
      q: "How do I clean and care for my crochet flowers and plushies?",
      a: "Because our pieces are hand-crocheted from 100% double-mercerized combed cotton yarn, they naturally resist dust. If dusting is required, use a soft makeup brush, clean dry paintbrush, or hairdryer on a cool low setting. For small stains, dab gently with a damp cotton cloth and mild wool wash. Never submerge in water or place in a washing machine.",
    },
    {
      q: "Will the colors fade over time?",
      a: "Our combed cotton is dyed with reactive textile pigments that maintain vibrancy for years when kept indoors away from direct, harsh ultraviolet sun rays. They will remain vibrant indefinitely in standard interior ambient lighting.",
    },
    {
      q: "How are bouquets packaged so they do not crush during delivery?",
      a: "Each bouquet is wrapped in heavy-gauge kraft paper, stabilized with internal support sleeves, nested in archival tissue cushion, and sealed in high-burst corrugated shipping cartons. If petals shift during courier transit, gently cup them with your fingertips to restore their blooming shape.",
    },
    {
      q: "What is the dispatch turnaround for Made-to-Order items?",
      a: "Ready-to-ship items depart our studio within 24 hours. Custom and Made-to-Order pieces require 2 to 3 business days of dedicated handcrafting before handoff to express logistics.",
    },
    {
      q: "Can I add a custom handwritten message for a gift?",
      a: "Yes! Every order includes complimentary personalized gift message card service. Enter your note during product selection or guest checkout, and our team will pen it by hand on our textured botanical cardstock.",
    },
    {
      q: "What payment methods are supported?",
      a: "We support all major Indian payment gateways including Instant UPI (Google Pay, PhonePe, Paytm), Credit Cards, Debit Cards, Net Banking, and Cash on Delivery (COD). In this local test environment, all transactions run in simulated TEST MODE without real monetary charges.",
    },
  ];

  return (
    <div className="min-h-screen bg-cream pt-[96px] sm:pt-[120px] pb-20">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-12">
        <div className="text-center space-y-3">
          <span className="text-[11px] uppercase tracking-[0.2em] font-sans text-brand-red font-medium">
            Guidance &amp; Care
          </span>
          <h1 className="font-serif text-3xl sm:text-5xl text-charcoal">
            Frequently Asked Questions
          </h1>
          <p className="text-xs sm:text-sm text-charcoal-muted font-sans font-light">
            Everything you need to know about yarn care, packaging, turnaround, and mindful gifting.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-brand-border p-6 sm:p-10 divide-y divide-brand-border shadow-xs">
          {faqs.map((faq, i) => (
            <div key={i} className="py-6 first:pt-0 last:pb-0 space-y-2">
              <h3 className="font-serif text-lg text-charcoal leading-snug">{faq.q}</h3>
              <p className="text-xs sm:text-sm text-charcoal-muted font-sans font-light leading-relaxed">
                {faq.a}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

