import { useEffect, useRef, useState } from "react";

export const prefersReducedMotion = (): boolean =>
  typeof window !== "undefined" &&
  Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

/**
 * Observes when an element enters the viewport once, with failure-safe fallback
 * so content is never permanently hidden.
 */
export function useInViewOnce<T extends HTMLElement>(threshold = 0.14) {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setSeen(true);
      return;
    }
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setSeen(true);
      return;
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold, rootMargin: "0px 0px -4% 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);

  return [ref, seen] as const;
}

/**
 * Computes normalized 0..1 scroll progress for an element as it moves through
 * the viewport. Supports forward and reverse scrolling without hijacking scroll.
 */
export function useScrollScrub<T extends HTMLElement>(
  startViewportRatio = 0.82,
  endViewportRatio = 0.32
) {
  const ref = useRef<T>(null);
  const [progress, setProgress] = useState(() => (prefersReducedMotion() ? 1 : 0));

  useEffect(() => {
    if (prefersReducedMotion()) {
      setProgress(1);
      return;
    }

    let rafId = 0;
    const measure = () => {
      rafId = 0;
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      const startY = vh * startViewportRatio;
      const endY = vh * endViewportRatio;
      const span = Math.max(1, startY - endY);
      const raw = (startY - rect.top) / span;
      const clamped = Math.min(1, Math.max(0, raw));
      setProgress((prev) => (Math.abs(prev - clamped) > 0.002 ? clamped : prev));
    };

    const onScrollOrResize = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(measure);
      }
    };

    measure();
    window.addEventListener("scroll", onScrollOrResize, { passive: true });
    window.addEventListener("resize", onScrollOrResize, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScrollOrResize);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, [startViewportRatio, endViewportRatio]);

  return [ref, progress] as const;
}

/**
 * Smooth ease-out-cubic numeric counter that triggers when `active` becomes true.
 */
export function useCountUp(target: number, active: boolean, duration = 1400): number {
  const [val, setVal] = useState(() => (prefersReducedMotion() ? target : 0));

  useEffect(() => {
    if (!active) return;
    if (prefersReducedMotion() || target === 0) {
      setVal(target);
      return;
    }

    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(target * eased));
      if (p < 1) {
        raf = window.requestAnimationFrame(tick);
      }
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [active, target, duration]);

  return val;
}
