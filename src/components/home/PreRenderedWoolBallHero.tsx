"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { WOOL_BALL_POSTER_DATA_URI } from "@/lib/wool-ball-poster-data";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const FRAME_COUNT = 36;
const COLS = 6;
const ROWS = 6;

interface PreRenderedWoolBallHeroProps {
  onScrollToCatalogue?: () => void;
}

export function PreRenderedWoolBallHero({ onScrollToCatalogue }: PreRenderedWoolBallHeroProps = {}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const ballWrapperRef = useRef<HTMLDivElement>(null);
  const spriteTrackRef = useRef<HTMLDivElement>(null);
  const spriteImgRef = useRef<HTMLImageElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const threadPathRef = useRef<SVGPathElement>(null);
  const textContentRef = useRef<HTMLDivElement>(null);

  const [reducedMotion, setReducedMotion] = useState(false);
  const [spriteReady, setSpriteReady] = useState(false);
  const [spriteFailed, setSpriteFailed] = useState(false);

  useEffect(() => {
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(motionQuery.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    motionQuery.addEventListener("change", onChange);
    return () => motionQuery.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const img = spriteImgRef.current;
    if (img && img.complete) {
      if (img.naturalWidth > 0 && !spriteFailed) {
        setSpriteReady(true);
      } else if (img.naturalWidth === 0) {
        setSpriteFailed(true);
      }
    }
  }, [spriteFailed]);

  useEffect(() => {
    if (reducedMotion || !containerRef.current || !ballWrapperRef.current || !textContentRef.current) {
      return;
    }

    const ctx = gsap.context(() => {
      const threadPath = threadPathRef.current;
      const ball = ballWrapperRef.current!;
      const copy = textContentRef.current!;
      const track = spriteTrackRef.current;

      let pathLength = 360;
      const measureLayout = () => {
        if (threadPath) {
          pathLength = threadPath.getTotalLength();
          gsap.set(threadPath, {
            strokeDasharray: pathLength,
            strokeDashoffset: 0,
          });
        }
      };
      measureLayout();

      let lastFrameIdx = -1;
      const winding = { progress: 0 };

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: containerRef.current,
          start: "top top",
          end: () => "+=" + (ball.offsetHeight * 0.85 + 30),
          scrub: 0.25,
          invalidateOnRefresh: true,
          onRefresh: measureLayout,
        },
      });

      // Map scroll progress (0..1) cleanly to pre-rendered sprite frame (0..35)
      // Advances cleanly, holds at 35 past trigger end, and reverses frame-by-frame cleanly on scroll up.
      tl.to(
        winding,
        {
          progress: 1,
          duration: 1,
          onUpdate: () => {
            const p = winding.progress;
            const frameIdx = Math.min(FRAME_COUNT - 1, Math.max(0, Math.round(p * (FRAME_COUNT - 1))));
            if (track && frameIdx !== lastFrameIdx) {
              lastFrameIdx = frameIdx;
              const col = frameIdx % COLS;
              const row = Math.floor(frameIdx / COLS);
              track.style.transform = `translate3d(${-(col * (100 / COLS))}%, ${-(row * (100 / ROWS))}%, 0)`;
            }
            if (threadPath) {
              threadPath.style.strokeDashoffset = String(pathLength * p);
            }
          },
        },
        0
      );

      tl.to(
        ball,
        {
          y: () => -(copy.offsetHeight * 0.78 + 16),
          duration: 1,
        },
        0
      );
      tl.to(copy, { opacity: 0.85, duration: 1 }, 0);
      tl.to(shadowRef.current, { opacity: 0, duration: 0.25 }, 0);
    }, containerRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  const scrollToCatalog = () => {
    if (onScrollToCatalogue) {
      onScrollToCatalogue();
      return;
    }

    const win = window as unknown as {
      __lenis?: { scrollTo: (target: string, opts: { offset: number; duration: number }) => void };
    };
    if (win.__lenis) {
      win.__lenis.scrollTo("#catalogue-section", { offset: -20, duration: 1.0 });
    } else {
      const el = document.getElementById("catalogue-section");
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
      }
    }
  };

  const showPoster = reducedMotion || spriteFailed || !spriteReady;

  return (
    <section
      ref={containerRef}
      data-hero-mode="prerendered"
      className="relative w-full flex flex-col items-center justify-center pt-8 sm:pt-10 lg:pt-12 pb-16 sm:pb-20 px-4 sm:px-6 overflow-x-clip bg-cream gap-5 sm:gap-6 lg:gap-7"
    >
      <div
        ref={textContentRef}
        className="relative z-10 text-center max-w-xl mx-auto space-y-2"
      >
        <span className="text-[10px] sm:text-[11px] font-sans tracking-[0.25em] uppercase text-brand-red font-medium block">
          Artisanal Crochet &bull; Conscious Gifting
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-charcoal tracking-tight leading-[1.12]">
          <span className="font-semibold block">Made Slowly.</span>
          <span className="font-light block">Loved Forever.</span>
        </h1>
      </div>

      <div className="relative w-full max-w-md flex flex-col items-center justify-center z-20">
        <div
          ref={ballWrapperRef}
          onClick={scrollToCatalog}
          title="Scroll down to unravel the catalogue"
          className="relative w-52 h-52 sm:w-60 sm:h-60 md:w-68 md:h-68 flex items-center justify-center select-none cursor-pointer"
        >
          {/* Hanging Yarn Thread */}
          <div className="absolute top-[72%] sm:top-[74%] left-0 w-full h-28 sm:h-34 pointer-events-none z-0">
            <svg className="w-full h-full overflow-visible" viewBox="0 0 300 220" fill="none">
              <path
                ref={threadPathRef}
                d="M 190 0 C 201 35, 120 70, 140 110 C 160 150, 135 180, 150 215"
                stroke="#B51F2A"
                strokeWidth="3.5"
                strokeLinecap="round"
                fill="none"
                className="drop-shadow-xs"
              />
            </svg>
          </div>

          {/* Pre-rendered 3D WebP Frame Sprite Sheet + Immediate Opaque Frame-0 Inline Poster */}
          <div className="relative z-10 w-full h-full flex items-center justify-center overflow-hidden">
            {showPoster && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={WOOL_BALL_POSTER_DATA_URI}
                alt="Artisanal Wool Ball"
                width={280}
                height={280}
                decoding="sync"
                className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none z-10"
              />
            )}

            {!reducedMotion && !spriteFailed && (
              <div
                ref={spriteTrackRef}
                style={{
                  width: `${COLS * 100}%`,
                  height: `${ROWS * 100}%`,
                  transform: "translate3d(0%, 0%, 0)",
                }}
                className={`absolute top-0 left-0 will-change-transform ${
                  spriteReady ? "opacity-100" : "opacity-0"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  ref={spriteImgRef}
                  src="/assets/wool-ball-sprite.webp"
                  alt="Pre-rendered Artisanal Wool Ball Sequence"
                  decoding="async"
                  onLoad={() => setSpriteReady(true)}
                  onError={() => setSpriteFailed(true)}
                  className="w-full h-full object-fill pointer-events-none select-none"
                />
              </div>
            )}
          </div>

          <div
            ref={shadowRef}
            className="absolute bottom-2 w-32 sm:w-40 h-4 bg-charcoal/15 rounded-full blur-md z-0"
          />
        </div>
      </div>
    </section>
  );
}
