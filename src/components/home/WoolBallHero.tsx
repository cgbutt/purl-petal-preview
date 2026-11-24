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
    if (reducedMotion || !containerRef.current || !ballWrapperRef.current) return;

    const ctx = gsap.context(() => {
      const threadPath = threadPathRef.current;
      let pathLength = 550;
      if (threadPath) {
        pathLength = threadPath.getTotalLength();
        gsap.set(threadPath, {
          strokeDasharray: pathLength,
          strokeDashoffset: 0,
        });
      }

      const ball = ballWrapperRef.current!;
      const copy = textContentRef.current!;
      const winding = { progress: 0 };
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: containerRef.current, start: "top 15%",
          end: () => "+=" + ball.offsetHeight * 0.8,
          scrub: true, invalidateOnRefresh: true,
        },
      });
      tl.to(winding, {
        progress: 1, duration: 1,
        onUpdate: () => {
          const p = winding.progress;
          const tailPixels = pathLength * (threadPath?.getScreenCTM()?.a ?? 1);
          angleRef.current = -p * tailPixels / (ball.offsetWidth * 0.35);
          if (scrollGroupRef.current) scrollGroupRef.current.rotation.z = angleRef.current;
          if (threadPath) threadPath.style.strokeDashoffset = String(pathLength * p);
        },
      }, 0);
      tl.to(ball, { y: () => -(copy.offsetHeight + ball.offsetHeight * 0.46), duration: 1 }, 0);
      tl.to(copy, { opacity: 0.72, duration: 1 }, 0);
      tl.to(shadowRef.current, { opacity: 0, duration: 0.25 }, 0);
      tl.to(scrollCueRef.current, { autoAlpha: 0, duration: 0.2 }, 0);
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
      win.__lenis.scrollTo("#catalogue-section", { offset: -20, duration: 1.2 });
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
      className="relative w-full min-h-[58vh] sm:min-h-[64vh] flex flex-col items-center justify-center pt-4 pb-6 px-4 sm:px-6 overflow-hidden bg-cream gap-2 sm:gap-3"
    >
      {/* Background Subtle Editorial Grid Accents */}
      <div className="absolute inset-0 pointer-events-none opacity-40">
        <div className="max-w-7xl mx-auto h-full grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-4 border-x border-brand-border-subtle">
          <div className="col-span-1 border-r border-brand-border-subtle h-full" />
          <div className="hidden sm:block sm:col-span-1 border-r border-brand-border-subtle h-full" />
        </div>
      </div>

      {/* Top Editorial Headline (Refined, compact vertical margins) */}
      <div
        ref={textContentRef}
        className="relative z-10 text-center max-w-xl mx-auto space-y-2 pt-2 sm:pt-4"
      >
        <span className="text-[10px] sm:text-[11px] font-sans tracking-[0.25em] uppercase text-brand-red font-medium block">
          Artisanal Crochet &bull; Conscious Gifting
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-charcoal font-semibold tracking-tight leading-[1.12]">
          Spun from stillness, <br />
          <span className="font-light">crafted to bloom forever.</span>
        </h1>
        <p className="text-xs sm:text-sm text-charcoal-muted font-sans font-light max-w-md mx-auto leading-relaxed">
          Every petal, leaf, and heirloom companion is patiently hand-stitched with pure combed cotton in India.
        </p>
      </div>

      {/* Center Signature 3D Wool Ball Composition (Compact & Intentional) */}
      <div className="relative w-full max-w-md flex flex-col items-center justify-center my-1 z-20">
        <div
          ref={ballWrapperRef}
          className="relative w-56 h-56 sm:w-64 sm:h-64 md:w-72 md:h-72 flex items-center justify-center select-none group cursor-pointer"
          onClick={scrollToCatalog}
          title="Scroll down to unravel the catalogue"
        >
          {/* Loose Yarn Thread (STRICTLY UNDERNEATH the wool ball, z-0) */}
          <div className="absolute top-[74%] left-0 w-full h-36 sm:h-44 pointer-events-none z-0">
            <svg
              className="w-full h-full overflow-visible"
              viewBox="0 0 300 270"
              fill="none"
            >
              <path
                ref={threadPathRef}
                d="M 190 0 C 201 45, 120 90, 140 140 C 160 190, 135 225, 150 265"
                stroke="#B51F2A"
                strokeWidth="3.5"
                strokeLinecap="round"
                fill="none"
                className="drop-shadow-xs"
              />
            </svg>
          </div>

          {/* Interactive 3D WebGL Wool Ball (Rendered in front, z-10) */}
          <div className="relative z-10 w-full h-full flex items-center justify-center">
            <ThreeWoolBall onCanvasReady={handleCanvasReady} />
          </div>

          {/* Soft Contact Shadow Under Ball (z-0) */}
          <div
            ref={shadowRef}
            className="absolute bottom-3 w-36 sm:w-44 h-5 bg-charcoal/15 rounded-full blur-md z-0"
          />
        </div>
      </div>

      {/* Bottom Scroll Cue (Compact, sits cleanly below the thread) */}
      <div
        ref={scrollCueRef}
        className="relative z-20 flex flex-col items-center space-y-1.5 cursor-pointer hover:text-brand-red transition-colors pt-1"
        onClick={scrollToCatalog}
      >
        <span className="text-[10px] sm:text-[11px] font-sans uppercase tracking-[0.2em] text-charcoal-muted bg-cream/80 backdrop-blur-xs px-3 py-1 rounded-full border border-brand-border/60 shadow-xs">
          Scroll to wind the yarn
        </span>
        <ArrowDown className="w-3.5 h-3.5 text-brand-red animate-bounce" />
      </div>
    </section>
  );
}
