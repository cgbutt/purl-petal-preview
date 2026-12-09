"use client";

import { useState } from "react";
import Link from "next/link";

const CHAPTERS = [
  {
    id: "yarn",
    title: "Crochet Bouquets & Stems",
    body: "Double-mercerized 4-ply combed cotton chosen for crisp stitch definition and colour that does not fade.",
    image: "/products/individually-wrapped-flower.svg",
    alt: "Single hand-crocheted cotton stem wrapped for gifting",
  },
  {
    id: "stitch",
    title: "Hand-Hooked Crochet Plushies",
    body: "Every petal, leaf, and plushie seam is crocheted by hand—up to eight hours of needlework per bouquet.",
    image: "/products/mini-animal-plushie.svg",
    alt: "Hand-crocheted cotton animal plushie companion",
  },
  {
    id: "parcel",
    title: "Crochet Gift Boxes",
    body: "Each gift box ships in biodegradable kraft paper with free domestic dispatch on orders of ₹999 or more.",
    image: "/products/crochet-bag-charm.svg",
    alt: "Crocheted floral bag charm crafted from combed cotton",
  },
];

export function HomeCraftSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const active = CHAPTERS[activeIndex];

  return (
    <section
      id="craft-section"
      className="bg-brand-neutral/60 min-h-[100svh] lg:h-[100svh] pt-[96px] sm:pt-[120px] pb-[48px] sm:pb-[72px] flex items-start"
    >
      <div className="wrap w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 space-y-6">
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-[42px] text-charcoal tracking-tight leading-tight">
            Crochet Yarn &amp; Craft
          </h2>

          <ol className="divide-y divide-brand-border border-y border-brand-border">
            {CHAPTERS.map((chapter, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <li key={chapter.id} className="py-4">
                  <button
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-expanded={isSelected}
                    className={`w-full text-left min-h-[44px] flex items-center justify-between gap-4 font-serif text-[22px] sm:text-[24px] transition-colors ${
                      isSelected ? "text-brand-red font-semibold" : "text-charcoal hover:text-brand-red"
                    }`}
                  >
                    <span>{chapter.title}</span>
                    <span className="font-sans text-[13px] font-medium text-charcoal-muted">
                      0{idx + 1}
                    </span>
                  </button>
                  {isSelected && (
                    <p className="mt-2 text-[16px] leading-[1.6] text-charcoal max-w-[46ch]">
                      {chapter.body}
                    </p>
                  )}
                </li>
              );
            })}
          </ol>

          <div>
            <Link
              href="/about"
              className="btn btn--secondary inline-flex items-center justify-center w-full sm:w-auto h-[44px] px-6 rounded-full border border-charcoal text-charcoal hover:bg-charcoal hover:text-cream text-[15px] font-sans font-medium transition-colors"
            >
              Read our story
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="aspect-square max-h-[480px] w-full rounded-[16px] overflow-hidden border border-brand-border bg-cream">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={active.image}
              alt={active.alt}
              width={800}
              height={800}
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
