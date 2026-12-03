import React, { useEffect, useId, useLayoutEffect, useRef } from "react";

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

const PORTAL_WORD = "INFILTRACI\u00D3N";
const TARGET_CHAR_INDEX = 7; // "A" in INFILTRACIÓN
const PORTAL_COVER_COLOR = "#242424";
const PORTAL_FONT_FAMILY = '"Archivo Black", "Arial Black", Impact, sans-serif';
const SAMPLE_SIZE = 240;
const SAMPLE_FONT_PX = 160;
const SAMPLE_ORIGIN_X = 30;
const SAMPLE_ORIGIN_Y = 190;

let cachedDeepestGlyphPoint = null;

/**
 * Finds the deepest interior point (largest inscribed circle) inside glyph "A"
 * at SAMPLE_FONT_PX so scaling can target that coordinate at any font size.
 * Cached at module scope to avoid repeating the O(N^2) scan on remounts.
 */
function measureDeepestGlyphPoint() {
  if (cachedDeepestGlyphPoint) return cachedDeepestGlyphPoint;
  const canvas = document.createElement("canvas");
  canvas.width = SAMPLE_SIZE;
  canvas.height = SAMPLE_SIZE;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    return { dx: SAMPLE_FONT_PX * 0.35, dy: -SAMPLE_FONT_PX * 0.35, r: 8 };
  }

  ctx.font = `${SAMPLE_FONT_PX}px ${PORTAL_FONT_FAMILY}`;
  ctx.fillStyle = "#000";
  ctx.fillText("A", SAMPLE_ORIGIN_X, SAMPLE_ORIGIN_Y);

  const pixels = ctx.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE).data;
  const step = 3;
  const solid = [];
  const empty = [];

  for (let y = 0; y < SAMPLE_SIZE; y += step) {
    for (let x = 0; x < SAMPLE_SIZE; x += step) {
      const alpha = pixels[(y * SAMPLE_SIZE + x) * 4 + 3];
      (alpha > 128 ? solid : empty).push([x, y]);
    }
  }

  let best = null;
  let bestDistSq = -1;
  for (let a = 0; a < solid.length; a += 1) {
    let minSq = 1e9;
    for (let b = 0; b < empty.length; b += 1) {
      const dx = solid[a][0] - empty[b][0];
      const dy = solid[a][1] - empty[b][1];
      const distSq = dx * dx + dy * dy;
      if (distSq < minSq) minSq = distSq;
    }
    if (minSq > bestDistSq) {
      bestDistSq = minSq;
      best = solid[a];
    }
  }

  if (!best || bestDistSq <= 0) {
    cachedDeepestGlyphPoint = {
      dx: SAMPLE_FONT_PX * 0.35,
      dy: -SAMPLE_FONT_PX * 0.35,
      r: 8,
    };
    return cachedDeepestGlyphPoint;
  }

  cachedDeepestGlyphPoint = {
    dx: best[0] - SAMPLE_ORIGIN_X,
    dy: best[1] - SAMPLE_ORIGIN_Y,
    r: Math.sqrt(bestDistSq),
  };
  return cachedDeepestGlyphPoint;
}

/**
 * Scroll-driven SVG mask portal that zooms through the "A" in INFILTRACIÓN
 * to reveal the recruitment hero beneath it.
 */
export default function InfiltrationPortal({
  portalActive,
  onPortalProgress,
  onPortalComplete,
  resetScrollOnMount = false,
  children,
}) {
  const maskId = useId();
  const trackRef = useRef(null);
  const stageRef = useRef(null);
  const siteRef = useRef(null);
  const spacerRef = useRef(null);
  const overlayRef = useRef(null);
  const svgRef = useRef(null);
  const maskBgRef = useRef(null);
  const coverRef = useRef(null);
  const textRef = useRef(null);
  const transformGroupRef = useRef(null);
  const hintRef = useRef(null);
  const progressRef = useRef(portalActive ? 0 : 1);
  const hasResetScrollRef = useRef(false);
  const completedRef = useRef(!portalActive);
  const pendingScrollAdjustRef = useRef(null);

  useIsomorphicLayoutEffect(() => {
    if (!portalActive && pendingScrollAdjustRef.current) {
      const { scrollY, spacerHeight } = pendingScrollAdjustRef.current;
      pendingScrollAdjustRef.current = null;
      window.scrollTo({
        top: Math.max(0, scrollY - spacerHeight),
        behavior: "instant",
      });
    }
  }, [portalActive]);

  useEffect(() => {
    if (!hasResetScrollRef.current) {
      hasResetScrollRef.current = true;
      if (resetScrollOnMount && window.scrollY > 0) {
        window.scrollTo({ top: 0, behavior: "instant" });
      }
    }

    const site = siteRef.current;

    if (!portalActive) {
      progressRef.current = 1;
      if (site) {
        site.style.removeProperty("transform");
        site.style.removeProperty("will-change");
      }
      onPortalProgress?.(null);
      return undefined;
    }

    const track = trackRef.current;
    const stage = stageRef.current;
    const overlay = overlayRef.current;
    const svg = svgRef.current;
    const maskBg = maskBgRef.current;
    const cover = coverRef.current;
    const tx = textRef.current;
    const tg = transformGroupRef.current;
    const hint = hintRef.current;

    if (!track || !stage || !site || !overlay || !svg || !maskBg || !cover || !tx || !tg || !hint) {
      return undefined;
    }

    let width = 0;
    let height = 0;
    let target = { x: 0, y: 0 };
    let maxScale = 1;
    let cur = 0;
    let goal = 0;
    let ready = false;
    let rafId = 0;
    let disposed = false;
    let cachedFontKey = null;
    let cachedUnitPoint = null;

    function getUnitPoint() {
      const fontLoaded =
        typeof document.fonts?.check === "function"
          ? document.fonts.check('160px "Archivo Black"')
          : false;
      const fontKey = fontLoaded ? "archivo" : "fallback";
      if (!cachedUnitPoint || cachedFontKey !== fontKey) {
        cachedUnitPoint = measureDeepestGlyphPoint();
        cachedFontKey = fontKey;
      }
      return cachedUnitPoint;
    }

    function draw(p) {
      if (!ready) return;
      progressRef.current = p;

      const s = Math.exp(Math.log(Math.max(maxScale, 1.01)) * p);
      const ax = target.x + (width / 2 - target.x) * p;
      const ay = target.y + (height / 2 - target.y) * p;
      tg.setAttribute(
        "transform",
        `translate(${ax} ${ay}) scale(${s}) translate(${-target.x} ${-target.y})`,
      );

      const portalDone = p > 0.995;
      overlay.style.visibility = portalDone ? "hidden" : "visible";
      site.style.transform = portalDone
        ? "none"
        : `scale(${1.18 - 0.18 * Math.min(1, p * 1.15)})`;
      site.style.willChange = portalDone ? "auto" : "transform";
      hint.style.opacity = p > 0.02 ? "0" : "1";
      onPortalProgress?.(p);

      if (portalDone && !completedRef.current) {
        completedRef.current = true;
        pendingScrollAdjustRef.current = {
          scrollY: window.scrollY,
          spacerHeight: spacerRef.current?.offsetHeight || 0,
        };
        onPortalComplete?.();
      }
    }

    function layout() {
      width = overlay.clientWidth || window.innerWidth;
      height = overlay.clientHeight || window.innerHeight;
      if (width <= 0 || height <= 0) return;

      svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
      maskBg.setAttribute("width", String(width));
      maskBg.setAttribute("height", String(height));
      cover.setAttribute("width", String(width));
      cover.setAttribute("height", String(height));

      tx.setAttribute("font-size", "100");
      tx.setAttribute("x", "0");
      tx.setAttribute("y", "0");
      const baseBox = tx.getBBox();
      const fs = 100 * (0.9 * width) / Math.max(baseBox.width, 1);
      const y = height / 2 + fs * 0.35;

      tx.setAttribute("font-size", String(fs));
      tx.setAttribute("x", "0");
      tx.setAttribute("y", String(y));
      const measuredBox = tx.getBBox();
      tx.setAttribute("x", String((width - measuredBox.width) / 2 - measuredBox.x));

      const unit = getUnitPoint();
      const k = fs / SAMPLE_FONT_PX;
      const charCount =
        typeof tx.getNumberOfChars === "function" ? tx.getNumberOfChars() : 0;
      const ext =
        charCount > TARGET_CHAR_INDEX && typeof tx.getExtentOfChar === "function"
          ? tx.getExtentOfChar(TARGET_CHAR_INDEX)
          : {
              x:
                (width - measuredBox.width) / 2 +
                measuredBox.width * (TARGET_CHAR_INDEX / PORTAL_WORD.length),
            };

      target = { x: ext.x + unit.dx * k, y: y + unit.dy * k };
      maxScale = ((Math.hypot(width, height) / 2) / Math.max(unit.r * k, 1)) * 1.08;
      ready = true;
      draw(cur);
    }

    function readScroll() {
      const scrolled = -track.getBoundingClientRect().top;
      const max = Math.max(1, track.offsetHeight - stage.offsetHeight);
      goal = Math.min(1, Math.max(0, scrolled / max));
      if (scrolled >= max + stage.offsetHeight) {
        cur = 1;
      }
    }

    function tick() {
      rafId = 0;
      if (disposed) return;

      cur += (goal - cur) * 0.12;
      if (Math.abs(goal - cur) < 0.0002) {
        cur = goal;
      }
      draw(cur);

      if (Math.abs(goal - cur) >= 0.0002) {
        rafId = requestAnimationFrame(tick);
      }
    }

    function scheduleTick() {
      if (!rafId && !disposed) {
        rafId = requestAnimationFrame(tick);
      }
    }

    function onScroll() {
      readScroll();
      scheduleTick();
    }

    function onResize() {
      layout();
      readScroll();
      scheduleTick();
    }

    function onFontsReady() {
      if (disposed) return;
      cachedFontKey = null;
      layout();
      readScroll();
      draw(cur);
    }

    layout();
    readScroll();
    cur = goal;
    draw(cur);

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);

    let resizeObserver = null;
    if (typeof ResizeObserver === "function") {
      resizeObserver = new ResizeObserver(onResize);
      resizeObserver.observe(overlay);
    }

    const fontSet = document.fonts;
    if (fontSet?.addEventListener) {
      fontSet.addEventListener("loadingdone", onFontsReady);
    }
    if (fontSet?.load) {
      fontSet.load('100px "Archivo Black"', PORTAL_WORD).then(onFontsReady, onFontsReady);
    }

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      resizeObserver?.disconnect();
      if (fontSet?.removeEventListener) {
        fontSet.removeEventListener("loadingdone", onFontsReady);
      }
      site.style.removeProperty("transform");
      site.style.removeProperty("will-change");
      onPortalProgress?.(null);
    };
  }, [portalActive, onPortalProgress, onPortalComplete, resetScrollOnMount]);

  function handleSiteFocusCapture() {
    if (!portalActive || completedRef.current) return;
    completedRef.current = true;
    pendingScrollAdjustRef.current = {
      scrollY: window.scrollY,
      spacerHeight: spacerRef.current?.offsetHeight || 0,
    };
    onPortalComplete?.();
  }

  return (
    <div
      ref={trackRef}
      data-component="event-portal-track"
      data-portal-mode={portalActive ? "portal" : "static"}
      className="ev-portal-track"
    >
      <div ref={stageRef} className="ev-portal-stage">
        <div
          ref={siteRef}
          className="ev-portal-site"
          onFocusCapture={handleSiteFocusCapture}
        >
          {children}
        </div>

        {portalActive && (
          <div ref={overlayRef} className="ev-portal-overlay" aria-hidden="true">
            <svg
              ref={svgRef}
              className="ev-portal-svg"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <mask id={maskId} maskUnits="userSpaceOnUse">
                  <rect
                    ref={maskBgRef}
                    x="0"
                    y="0"
                    width="100%"
                    height="100%"
                    fill="#fff"
                  />
                  <g ref={transformGroupRef}>
                    <text
                      ref={textRef}
                      fill="#000"
                      fontFamily={PORTAL_FONT_FAMILY}
                    >
                      {PORTAL_WORD}
                    </text>
                  </g>
                </mask>
              </defs>
              <rect
                ref={coverRef}
                x="0"
                y="0"
                width="100%"
                height="100%"
                fill={PORTAL_COVER_COLOR}
                mask={`url(#${maskId})`}
              />
            </svg>

            <div ref={hintRef} className="ev-portal-hint">
              <span>Scroll to enter &darr;</span>
            </div>
          </div>
        )}
      </div>
      {portalActive && (
        <div ref={spacerRef} className="ev-portal-spacer" aria-hidden="true" />
      )}
    </div>
  );
}
