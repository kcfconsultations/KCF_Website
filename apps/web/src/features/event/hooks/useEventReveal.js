import { useCallback, useEffect, useState } from "react";

/**
 * Isolated, SSR-safe IntersectionObserver hook for event scroll-reveal & pop animations.
 * Defaults to revealed during SSR, without IntersectionObserver, or when reduced motion is preferred.
 */
export function useEventReveal(options = {}) {
  const {
    threshold = 0.12,
    rootMargin = "0px 0px -48px 0px",
    once = true,
  } = options;
  const [node, setNode] = useState(null);

  const [isRevealed, setIsRevealed] = useState(() => {
    if (typeof window === "undefined" || !("IntersectionObserver" in window)) {
      return true;
    }
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  const ref = useCallback((element) => {
    setNode(element);
  }, []);

  useEffect(() => {
    if (
      isRevealed ||
      !node ||
      typeof window === "undefined" ||
      !("IntersectionObserver" in window)
    ) {
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsRevealed(true);
          if (once) observer.disconnect();
        }
      },
      { threshold, rootMargin },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [node, threshold, rootMargin, once, isRevealed]);

  return [ref, isRevealed];
}
