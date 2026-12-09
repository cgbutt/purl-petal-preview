"use client";

import Link from "next/link";

export function PreRenderedWoolBallHero() {
  return (
    <section
      data-hero-mode="prerendered"
      data-enter=""
      className="hero bg-cream min-h-[100svh] lg:h-[100svh] pt-[96px] sm:pt-[120px] pb-[24px] sm:pb-[64px] flex flex-col justify-between overflow-x-clip"
    >
      <div className="wrap">
        <div className="hero-text space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 space-y-3">
              <p className="text-[14px] font-sans font-medium text-brand-red">
                Handcrafted in India · Free shipping at ₹999+
              </p>
              <h1 className="font-serif text-[36px] sm:text-[48px] lg:text-[54px] text-charcoal tracking-tight leading-[1.06] font-semibold">
                Hand-crocheted botanical bouquets &amp; plushies
              </h1>
            </div>

            <div className="lg:col-span-6 space-y-4">
              <p className="text-[16px] leading-[1.6] text-charcoal">
                Everlasting combed-cotton roses, desk companions, and hand-wrapped gift boxes crocheted to order. Pieces start at ₹249 with pan-India delivery.
              </p>
              <div className="flex flex-col sm:flex-row gap-3">
                <Link
                  href="/shop"
                  className="btn btn--primary inline-flex items-center justify-center w-full sm:w-auto h-[44px] px-7 rounded-full bg-brand-red hover:bg-brand-red-hover text-cream text-[16px] font-sans font-medium transition-colors"
                >
                  Shop all
                </Link>
                <Link
                  href="/shop?category=bouquets"
                  className="btn btn--secondary inline-flex items-center justify-center w-full sm:w-auto h-[44px] px-7 rounded-full border border-charcoal text-charcoal hover:bg-charcoal hover:text-cream text-[16px] font-sans font-medium transition-colors"
                >
                  View bouquets
                </Link>
              </div>
            </div>
          </div>

          {/* Full-width Product Stage (1280px wide at 1440px, zero upscaling) */}
          <div className="w-full overflow-hidden rounded-[16px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/hero-wool-stage.svg"
              alt="Hand-wound crimson combed-cotton yarn ball with crocheted botanical stems"
              width={1280}
              height={380}
              decoding="sync"
              className="w-full h-[210px] sm:h-[300px] lg:h-[360px] object-cover object-center select-none pointer-events-none"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
