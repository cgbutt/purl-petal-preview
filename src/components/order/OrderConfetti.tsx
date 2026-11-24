"use client";

import { useEffect } from "react";
import confetti from "canvas-confetti";

export function OrderConfetti() {
  useEffect(() => {
    try {
      const end = Date.now() + 1.2 * 1000;
      const colors = ["#B51F2A", "#E8A598", "#D4AF37", "#252421", "#F5EFE6"];

      (function frame() {
        confetti({
          particleCount: 3,
          angle: 60,
          spread: 55,
          origin: { x: 0 },
          colors,
        });
        confetti({
          particleCount: 3,
          angle: 120,
          spread: 55,
          origin: { x: 1 },
          colors,
        });

        if (Date.now() < end) {
          requestAnimationFrame(frame);
        }
      })();
    } catch (e) {
      // Gracefully continue if confetti canvas is unavailable
    }
  }, []);

  return null;
}

