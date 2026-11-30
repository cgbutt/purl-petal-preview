"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

/**
 * Lightweight vector SVG / Lottie-style scrub prototype mapped directly to scroll progress.
 * Evaluates visual fidelity (vector gradients/paths vs PBR yarn texture) alongside scroll performance.
 */
export function LottieVectorWoolBallHero() {
  const containerRef = useRef<HTMLDivElement>(null);
  const ballWrapperRef = useRef<HTMLDivElement>(null);
  const vectorCoreRef = useRef<SVGGElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const threadPathRef = useRef<SVGPathElement>(null);
  const textContentRef = useRef<HTMLDivElement>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (reducedMotion || !containerRef.current || !ballWrapperRef.current || !textContentRef.current) {
      return;
    }

    const ctx = gsap.context(() => {
      const threadPath = threadPathRef.current;
      const ball = ballWrapperRef.current!;
      const copy = textContentRef.current!;
      const core = vectorCoreRef.current;

      let pathLength = 360;
      const measureLayout = () => {
        if (threadPath) {
          pathLength = threadPath.getTotalLength();
          gsap.set(threadPath, { strokeDasharray: pathLength, strokeDashoffset: 0 });
        }
      };
      measureLayout();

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

      tl.to(
        winding,
        {
          progress: 1,
          duration: 1,
          onUpdate: () => {
            const p = winding.progress;
            if (core) {
              core.style.transform = `rotate(${(-p * 195).toFixed(2)}deg)`;
            }
            if (threadPath) {
              threadPath.style.strokeDashoffset = String(pathLength * p);
            }
          },
        },
        0
      );
      tl.to(ball, { y: () => -(copy.offsetHeight * 0.78 + 16), duration: 1 }, 0);
      tl.to(copy, { opacity: 0.85, duration: 1 }, 0);
      tl.to(shadowRef.current, { opacity: 0, duration: 0.25 }, 0);
    }, containerRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section
      ref={containerRef}
      data-hero-mode="lottie-vector"
      className="relative w-full flex flex-col items-center justify-center pt-8 sm:pt-10 lg:pt-12 pb-16 sm:pb-20 px-4 sm:px-6 overflow-x-clip bg-cream gap-5 sm:gap-6 lg:gap-7"
    >
      <div ref={textContentRef} className="relative z-10 text-center max-w-xl mx-auto space-y-2">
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
          className="relative w-52 h-52 sm:w-60 sm:h-60 md:w-68 md:h-68 flex items-center justify-center select-none cursor-pointer"
        >
          <div className="absolute top-[72%] sm:top-[74%] left-0 w-full h-28 sm:h-34 pointer-events-none z-0">
            <svg className="w-full h-full overflow-visible" viewBox="0 0 300 220" fill="none">
              <path
                ref={threadPathRef}
                d="M 190 0 C 201 35, 120 70, 140 110 C 160 150, 135 180, 150 215"
                stroke="#B51F2A"
                strokeWidth="3.5"
                strokeLinecap="round"
                fill="none"
              />
            </svg>
          </div>

          <div className="relative z-10 w-56 h-56 sm:w-64 sm:h-64 md:w-72 md:h-72 flex items-center justify-center">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" className="w-full h-full">
              <defs>
                <radialGradient id="lottieVec3d" cx="38%" cy="32%" r="65%">
                  <stop offset="0%" stopColor="#E83C49" />
                  <stop offset="35%" stopColor="#B51F2A" />
                  <stop offset="72%" stopColor="#80121B" />
                  <stop offset="100%" stopColor="#4A070D" />
                </radialGradient>
                <clipPath id="lottieVecClip">
                  <circle cx="300" cy="300" r="205" />
                </clipPath>
              </defs>
              <g clipPath="url(#lottieVecClip)">
                <circle cx="300" cy="300" r="205" fill="url(#lottieVec3d)" />
                <g ref={vectorCoreRef} style={{ transformOrigin: "300px 300px" }}>
                  <path d="M 125 235 C 170 145, 325 135, 430 200 C 485 235, 495 330, 450 395 C 405 455, 255 475, 170 415 C 115 370, 105 275, 150 210" fill="none" stroke="#D12634" strokeWidth="10" strokeLinecap="round" opacity="0.88" />
                  <path d="M 160 200 C 225 125, 390 135, 465 220 C 505 275, 485 385, 420 435 C 345 485, 205 455, 140 370 C 95 305, 115 220, 185 165" fill="none" stroke="#7A1018" strokeWidth="9" strokeLinecap="round" opacity="0.92" />
                  <path d="M 185 155 C 270 115, 420 145, 475 245 C 505 320, 460 415, 375 455 C 280 495, 160 435, 115 340 C 85 255, 140 160, 225 135" fill="none" stroke="#E63946" strokeWidth="8" strokeLinecap="round" opacity="0.78" />
                  <path d="M 105 310 C 125 190, 255 125, 375 160 C 470 190, 495 295, 460 385 C 415 460, 290 480, 195 435 C 125 400, 95 340, 115 275" fill="none" stroke="#BA222D" strokeWidth="10" strokeLinecap="round" />
                  <path d="M 235 125 C 355 130, 470 220, 470 325 C 460 420, 345 475, 235 460 C 150 435, 115 345, 135 250 C 155 165, 245 115, 345 125" fill="none" stroke="#F05D68" strokeWidth="7" strokeLinecap="round" opacity="0.72" />
                </g>
                <ellipse cx="225" cy="215" rx="80" ry="52" transform="rotate(-30 225 215)" fill="#FFFFFF" opacity="0.16" />
              </g>
            </svg>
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
