import { useCallback, useEffect, useState } from 'react';

/**
 * Performant, SSR-safe IntersectionObserver hook for scroll-reveal animations.
 * Initializes to revealed if SSR, no IntersectionObserver, or prefers-reduced-motion.
 *
 * @param {Object} [options]
 * @param {number} [options.threshold=0.1] - Percentage of target visible before triggering
 * @param {string} [options.rootMargin='0px 0px -50px 0px'] - Viewport inset trigger boundary
 * @param {boolean} [options.once=true] - Only trigger animation once
 * @returns {[((element: HTMLElement | null) => void) & { current: HTMLElement | null }, boolean]}
 */
export function useScrollReveal(options = {}) {
  const { threshold = 0.1, rootMargin = '0px 0px -50px 0px', once = true } = options;
  const [node, setNode] = useState(null);

  const [isRevealed, setIsRevealed] = useState(() => {
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
      return true;
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const ref = useCallback((element) => {
    setNode(element);
  }, []);

  useEffect(() => {
    if (isRevealed || !node || typeof window === 'undefined' || !('IntersectionObserver' in window)) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsRevealed(true);
          if (once) {
            observer.disconnect();
          }
        }
      },
      { threshold, rootMargin }
    );

    observer.observe(node);

    return () => {
      observer.disconnect();
    };
  }, [node, threshold, rootMargin, once, isRevealed]);

  return [ref, isRevealed];
}
