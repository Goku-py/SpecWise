"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "./use-reduced-motion";

/**
 * Monotonic rAF count-up from 0 -> target. Under reduced motion (in-app
 * setting or OS preference), returns the target instantly.
 */
export function useCountUp(target: number, duration = 600): number {
  const [value, setValue] = useState(0);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced || target <= 0) return;

    let raf: number;
    let start: number | null = null;

    function tick(now: number) {
      if (start === null) start = now;
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      // ease-out quad
      const eased = 1 - (1 - progress) * (1 - progress);
      setValue(Math.round(eased * target));
      if (progress < 1) raf = requestAnimationFrame(tick);
    }

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration, reduced]);

  // Reduced motion and empty targets render the final value directly.
  if (reduced || target <= 0) return target;
  return value;
}
