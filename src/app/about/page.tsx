import Link from "next/link";
import Image from "next/image";
import { Sparkles, Heart, Feather, Compass } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-cream py-16 sm:py-24">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-16">
        {/* Editorial Title */}
        <div className="text-center space-y-4">
          <span className="text-[11px] uppercase tracking-[0.25em] font-sans text-brand-red font-medium">
            Our Story &bull; Handmade in India
          </span>
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl text-charcoal font-normal leading-tight">
            Flowers that never wither, <br />
            <span className="font-light">memories that never fade.</span>
          </h1>
          <div className="w-12 h-px bg-brand-red mx-auto mt-6" />
        </div>

        {/* Story Prose */}
        <div className="space-y-8 font-serif text-base sm:text-lg text-charcoal leading-relaxed max-w-2xl mx-auto">
          <p>
            purl &amp; petal began with a quiet observation: the most precious moments of our lives—graduations, anniversaries, reconciliations, quiet Tuesday gestures—are celebrated with fresh cut flowers that wither within four days.
          </p>
          <p className="text-charcoal-muted font-sans text-sm leading-relaxed font-light">
            We wanted to create blooms worthy of enduring affection. Using heritage crochet hooks and double-mercerized combed cotton yarn, each petal, stamen, and leaf is patiently hand-hooked stitch by stitch. Unlike factory-pressed plastic flowers, cotton yarn possesses warmth, breathability, and a tactile richness that invites touch.
          </p>
        </div>

        {/* Vignette Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 pt-8 border-t border-brand-border text-center">
          <div className="space-y-3">
            <div className="w-12 h-12 rounded-full bg-brand-neutral flex items-center justify-center mx-auto text-brand-red">
              <Feather className="w-5 h-5 stroke-[1.5]" />
            </div>
            <h3 className="font-serif text-lg text-charcoal">Slow Craftsmanship</h3>
            <p className="text-xs text-charcoal-muted font-sans font-light leading-relaxed">
              A single bouquet requires up to eight hours of deliberate manual needlework and tension control.
            </p>
          </div>

          <div className="space-y-3">
            <div className="w-12 h-12 rounded-full bg-brand-neutral flex items-center justify-center mx-auto text-brand-red">
              <Heart className="w-5 h-5 stroke-[1.5]" />
            </div>
            <h3 className="font-serif text-lg text-charcoal">Conscious Gifting</h3>
            <p className="text-xs text-charcoal-muted font-sans font-light leading-relaxed">
              Every arrangement is nestled in biodegradable kraft paper, tied with cotton twine, and completed with handwritten cards.
            </p>
          </div>

          <div className="space-y-3">
            <div className="w-12 h-12 rounded-full bg-brand-neutral flex items-center justify-center mx-auto text-brand-red">
              <Compass className="w-5 h-5 stroke-[1.5]" />
            </div>
            <h3 className="font-serif text-lg text-charcoal">Pan-India Atelier</h3>
            <p className="text-xs text-charcoal-muted font-sans font-light leading-relaxed">
              Dispatched with delicate care from our studio to homes across every state in India.
            </p>
          </div>
        </div>

        {/* CTA */}
        <div className="text-center pt-8">
          <Link
            href="/shop"
            className="inline-block px-8 py-3.5 bg-charcoal text-cream text-xs uppercase tracking-[0.15em] font-sans hover:bg-brand-red transition-colors rounded-sm"
          >
            Explore the Collection &rarr;
          </Link>
        </div>
      </div>
    </div>
  );
}

