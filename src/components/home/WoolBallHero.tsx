"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowDown } from "lucide-react";
import { ThreeWoolBall } from "./ThreeWoolBall";
import type * as THREE from "three";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

interface WoolBallHeroProps {
  onScrollToCatalogue?: () => void;
}

export function WoolBallHero({ onScrollToCatalogue }: WoolBallHeroProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const ballWrapperRef = useRef<HTMLDivElement>(null);
  const ballCanvasContainerRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const threadPathRef = useRef<SVGPathElement>(null);
  const textContentRef = useRef<HTMLDivElement>(null);
  const scrollCueRef = useRef<HTMLDivElement>(null);

  const scrollGroupRef = useRef<THREE.Group | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(motionQuery.matches);

    const handleMotionChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    motionQuery.addEventListener("change", handleMotionChange);

    return () => motionQuery.removeEventListener("change", handleMotionChange);
  }, []);

  const angleRef = useRef(0);
  const handleCanvasReady = useCallback((scrollGroup: THREE.Group) => {
    scrollGroup.rotation.z = angleRef.current;
    scrollGroupRef.current = scrollGroup;
  }, []);

  useEffect(() => {
    if (reducedMotion || !containerRef.current || !ballWrapperRef.current || !textContentRef.current) return;

    const ctx = gsap.context(() => {
      const threadPath = threadPathRef.current;
      const ball = ballWrapperRef.current!;
      const copy = textContentRef.current!;
      const canvasContainer = ballCanvasContainerRef.current;

      // Pre-compute path measurements ONCE during layout refresh to completely ELIMINATE layout thrashing
      let pathLength = 360;
      let cachedTailPixels = 360;
      let cachedBallRadius = 100;

      const measureLayout = () => {
        if (threadPath) {
          pathLength = threadPath.getTotalLength();
          const ctm = threadPath.getScreenCTM();
          const scaleFactor = ctm ? Math.hypot(ctm.a, ctm.b) : 1;
          cachedTailPixels = pathLength * scaleFactor;
          gsap.set(threadPath, {
            strokeDasharray: pathLength,
            strokeDashoffset: 0,
          });
        }
        cachedBallRadius = (ball.offsetWidth || 260) * 0.35;
      };

      measureLayout();

      const winding = { progress: 0 };

      // Motion blur state variables — capped low so CSS blur doesn't tank GPU compositing
      let targetBlur = 0;
      let currentBlur = 0;
      let lastAppliedBlur = -1; // Track last written value to skip redundant style writes

      // Scroll timeline: ball starts below headline, then visibly rises in front of the words
      // with buttery smooth 0.6s scrub interpolation (eliminates discrete wheel stutter)
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: containerRef.current,
          start: "top top",
          end: () => "+=" + (ball.offsetHeight * 0.85 + 30),
          scrub: 0.6, // Slightly longer scrub = smoother feel with less jitter
          invalidateOnRefresh: true,
          onRefresh: measureLayout,
          onUpdate: (self) => {
            // Reduced blur ceiling (1.2px max) — enough to feel cinematic, cheap to composite
            const velocity = Math.abs(self.getVelocity());
            targetBlur = Math.min(velocity / 700, 1.2);
          },
        },
      });

      // 1. Thread winds onto the ball; ball rotation matches yarn uptake (pure math, 0 layout queries)
      tl.to(
        winding,
        {
          progress: 1,
          duration: 1,
          onUpdate: () => {
            const p = winding.progress;
            // Pure arithmetic calculation (no DOM read/write thrashing)
            angleRef.current = -(p * cachedTailPixels) / cachedBallRadius;
            if (scrollGroupRef.current) {
              scrollGroupRef.current.rotation.z = angleRef.current;
            }
            if (threadPath) {
              threadPath.style.strokeDashoffset = String(pathLength * p);
            }
          },
        },
        0
      );

      // 2. Ball visibly rises IN FRONT of the words while they remain on screen
      tl.to(
        ball,
        {
          y: () => -(copy.offsetHeight * 0.78 + 16),
          duration: 1,
        },
        0
      );

      // 3. Headline words remain on screen with subtle depth fade
      tl.to(copy, { opacity: 0.85, duration: 1 }, 0);

      // 4. Contact shadow fades as ball lifts
      tl.to(shadowRef.current, { opacity: 0, duration: 0.25 }, 0);

      // 5. Scroll cue hides promptly upon scrolling
      tl.to(scrollCueRef.current, { autoAlpha: 0, duration: 0.15 }, 0);

      // Ticker for smooth motion blur — only writes style when value meaningfully changes
      // Skipping redundant writes is the #1 FPS fix: style.filter on a canvas forces compositing
      const tickerCallback = () => {
        if (!canvasContainer) return;

        // Gentle lerp — lower factor = silkier ease-in/ease-out
        currentBlur += (targetBlur - currentBlur) * 0.08;
        // Fast natural decay so blur clears quickly when scroll stops
        targetBlur *= 0.80;

        // Round to 1 decimal to skip micro-updates that don't visually change anything
        const rounded = Math.round(currentBlur * 10) / 10;

        // Guard: skip the style write entirely if nothing changed — saves a compositing pass
        if (Math.abs(rounded - lastAppliedBlur) < 0.05) return;
        lastAppliedBlur = rounded;

        if (rounded > 0.1) {
          canvasContainer.style.filter = `blur(${rounded}px)`;
        } else {
          canvasContainer.style.filter = "none";
        }
      };

      gsap.ticker.add(tickerCallback);

      return () => {
        gsap.ticker.remove(tickerCallback);
      };
    }, containerRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  const scrollToCatalog = () => {
    if (onScrollToCatalogue) {
      onScrollToCatalogue();
      return;
    }

    const win = window as any;
    if (win.__lenis) {
      win.__lenis.scrollTo("#catalogue-section", { offset: -20, duration: 1.0 });
    } else {
      const el = document.getElementById("catalogue-section");
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
      }
    }
  };

  return (
    <section
      ref={containerRef}
      className="relative w-full min-h-[44vh] sm:min-h-[48vh] flex flex-col items-center justify-center pt-2 pb-2 px-4 sm:px-6 overflow-x-clip bg-cream gap-1 sm:gap-2"
    >
      {/* Top Editorial Headline */}
      <div
        ref={textContentRef}
        className="relative z-10 text-center max-w-xl mx-auto space-y-1.5 pt-1 sm:pt-2"
      >
        <span className="text-[10px] sm:text-[11px] font-sans tracking-[0.25em] uppercase text-brand-red font-medium block">
          Artisanal Crochet &bull; Conscious Gifting
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-charcoal tracking-tight leading-[1.12]">
          <span className="font-semibold block">Made Slowly.</span>
          <span className="font-light block">Loved Forever.</span>
        </h1>
        <p className="text-xs sm:text-sm text-charcoal-muted font-sans font-light max-w-md mx-auto leading-relaxed">
          Every petal, leaf, and heirloom companion is patiently hand-stitched with pure combed cotton in India.
        </p>
      </div>

      {/* Center Signature 3D Wool Ball (Starts below headline, rises in front on scroll, z-20) */}
      <div className="relative w-full max-w-md flex flex-col items-center justify-center my-0.5 z-20">
        <div
          ref={ballWrapperRef}
          className="relative w-52 h-52 sm:w-60 sm:h-60 md:w-68 md:h-68 flex items-center justify-center select-none group cursor-pointer"
          onClick={scrollToCatalog}
          title="Scroll down to unravel the catalogue"
        >
          {/* Loose Yarn Thread (Anchored to ball surface at 190,0, z-0 underneath ball) */}
          <div className="absolute top-[72%] sm:top-[74%] left-0 w-full h-28 sm:h-34 pointer-events-none z-0">
            <svg
              className="w-full h-full overflow-visible"
              viewBox="0 0 300 220"
              fill="none"
            >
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

          {/* Interactive 3D WebGL Wool Ball with Motion Blur on Scroll */}
          <div
            ref={ballCanvasContainerRef}
            className="relative z-10 w-full h-full flex items-center justify-center will-change-transform"
          >
            <ThreeWoolBall onCanvasReady={handleCanvasReady} />
          </div>

          {/* Soft Contact Shadow Under Ball */}
          <div
            ref={shadowRef}
            className="absolute bottom-2 w-32 sm:w-40 h-4 bg-charcoal/15 rounded-full blur-md z-0"
          />
        </div>
      </div>

      {/* Bottom Scroll Cue */}
      <div
        ref={scrollCueRef}
        className="relative z-20 flex flex-col items-center space-y-1 cursor-pointer hover:text-brand-red transition-colors pt-0.5"
        onClick={scrollToCatalog}
      >
        <span className="text-[10px] sm:text-[11px] font-sans uppercase tracking-[0.2em] text-charcoal-muted bg-cream/80 backdrop-blur-xs px-3 py-0.5 rounded-full border border-brand-border/60 shadow-xs font-medium">
          Scroll to wind the yarn
        </span>
        <ArrowDown className="w-3.5 h-3.5 text-brand-red animate-bounce" />
      </div>
    </section>
  );
}
