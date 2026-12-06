import React, { useEffect, useId, useRef } from "react";
import heistMaskImg from "../assets/heist-mask.jpg";

const PORTAL_WORD = "INFILTRACI\u00D3N";
const MOBILE_PORTAL_LINES = ["INFIL", "TRACI\u00D3N"];
const TARGET_CHAR_INDEX = 7; // "A" in INFILTRACIÓN (3rd char of "TRACIÓN")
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
 * Scroll-locked SVG mask portal that zooms through the "A" in INFILTRACIÓN
 * while keeping the page behind it stationary at scrollY = 0 (no scrollbar jump).
 * On mobile (< 768px), renders a 2-line poster stack (INFIL / TRACIÓN) over
 * a Dalí mask backdrop that crossfades into the Hero as the "A" opens.
 */
export default function InfiltrationPortal({
  portalActive,
  onPortalProgress,
  onPortalComplete,
  resetScrollOnMount = false,
  children,
}) {
  const maskId = useId();
  const siteRef = useRef(null);
  const overlayRef = useRef(null);
  const backdropRef = useRef(null);
  const svgRef = useRef(null);
  const maskBgRef = useRef(null);
  const coverRef = useRef(null);
  const textRef = useRef(null);
  const line0Ref = useRef(null);
  const line1Ref = useRef(null);
  const transformGroupRef = useRef(null);
  const hintRef = useRef(null);
  const hasResetScrollRef = useRef(false);
  const completedRef = useRef(!portalActive);

  useEffect(() => {
    if (!hasResetScrollRef.current) {
      hasResetScrollRef.current = true;
      if (resetScrollOnMount && window.scrollY > 0) {
        window.scrollTo({ top: 0, behavior: "instant" });
      }
    }

    const site = siteRef.current;

    if (!portalActive) {
      if (site) {
        site.style.removeProperty("transform");
        site.style.removeProperty("will-change");
      }
      onPortalProgress?.(null);
      return undefined;
    }

    const overlay = overlayRef.current;
    const backdrop = backdropRef.current;
    const svg = svgRef.current;
    const maskBg = maskBgRef.current;
    const cover = coverRef.current;
    const tx = textRef.current;
    const l0 = line0Ref.current;
    const l1 = line1Ref.current;
    const tg = transformGroupRef.current;
    const hint = hintRef.current;

    if (
      !site ||
      !overlay ||
      !svg ||
      !maskBg ||
      !cover ||
      !tx ||
      !l0 ||
      !l1 ||
      !tg ||
      !hint
    ) {
      return undefined;
    }

    // Lock page scroll at the top while the portal curtain is active
    if (window.scrollY > 0) {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
    const html = document.documentElement;
    const prevOverflow = html.style.overflow;
    const prevOverscroll = html.style.overscrollBehavior;
    html.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";

    let width = 0;
    let height = 0;
    let target = { x: 0, y: 0 };
    let maxScale = 1;
    let virtualScroll = 0;
    let cur = 0;
    let goal = 0;
    let ready = false;
    let rafId = 0;
    let disposed = false;
    let cachedFontKey = null;
    let cachedUnitPoint = null;
    let lastTouchY = null;

    function getPortalDistance() {
      return width < 768 ? 900 : 1400;
    }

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

      const s = Math.exp(Math.log(Math.max(maxScale, 1.01)) * p);
      const ax = target.x + (width / 2 - target.x) * p;
      const ay = target.y + (height / 2 - target.y) * p;
      tg.setAttribute(
        "transform",
        `translate(${ax} ${ay}) scale(${s}) translate(${-target.x} ${-target.y})`,
      );

      const portalDone = p > 0.995;
      overlay.style.visibility = portalDone ? "hidden" : "visible";
      if (backdrop) {
        // Crossfade the mobile Dalí mask backdrop out as the "A" zooms into the Hero
        const backdropOpacity =
          p <= 0.3 ? 1 : Math.max(0, 1 - (p - 0.3) / 0.42);
        backdrop.style.opacity = String(backdropOpacity);
      }
      site.style.transform = portalDone
        ? "none"
        : `scale(${1.18 - 0.18 * Math.min(1, p * 1.15)})`;
      site.style.willChange = portalDone ? "auto" : "transform";
      hint.style.opacity = p > 0.02 ? "0" : "1";
      onPortalProgress?.(p);

      if (portalDone && !completedRef.current) {
        completedRef.current = true;
        onPortalComplete?.();
      }
    }

    function layout() {
      width = overlay.clientWidth || window.innerWidth;
      height = overlay.clientHeight || window.innerHeight;
      if (width <= 0 || height <= 0) return;

      const bleed = 180;
      svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
      maskBg.setAttribute("x", String(-bleed));
      maskBg.setAttribute("y", String(-bleed));
      maskBg.setAttribute("width", String(width + bleed * 2));
      maskBg.setAttribute("height", String(height + bleed * 2));
      cover.setAttribute("x", String(-bleed));
      cover.setAttribute("y", String(-bleed));
      cover.setAttribute("width", String(width + bleed * 2));
      cover.setAttribute("height", String(height + bleed * 2));

      const isMobile = width < 768;
      const unit = getUnitPoint();
      let fs = 100;
      let targetBaselineY = height / 2;

      if (isMobile) {
        // 2-line stacked poster typography: INFIL / TRACIÓN
        l0.textContent = MOBILE_PORTAL_LINES[0];
        l1.textContent = MOBILE_PORTAL_LINES[1];

        tx.setAttribute("text-anchor", "middle");
        tx.setAttribute("font-size", "100");
        tx.removeAttribute("x");
        tx.removeAttribute("y");

        l0.setAttribute("x", "0");
        l0.setAttribute("y", "0");
        l1.setAttribute("x", "0");
        l1.setAttribute("y", "92");

        const baseBox = tx.getBBox();
        const fsByWidth = (100 * (0.88 * width)) / Math.max(baseBox.width, 1);
        const fsByHeight =
          (100 * (0.42 * height)) / Math.max(baseBox.height, 1);
        fs = Math.min(fsByWidth, fsByHeight);

        const lineStep = fs * 0.92;
        const centerX = width / 2;
        tx.setAttribute("font-size", String(fs));
        l0.setAttribute("x", String(centerX));
        l0.setAttribute("y", "0");
        l1.setAttribute("x", String(centerX));
        l1.setAttribute("y", String(lineStep));

        const measuredBox = tx.getBBox();
        const desiredCenterY = height * 0.44;
        const offsetY =
          desiredCenterY - (measuredBox.y + measuredBox.height / 2);

        l0.setAttribute("y", String(offsetY));
        l1.setAttribute("y", String(offsetY + lineStep));
        targetBaselineY = offsetY + lineStep;
      } else {
        // Desktop: classic single-line INFILTRACIÓN
        l0.textContent = PORTAL_WORD;
        l1.textContent = "";

        tx.setAttribute("text-anchor", "start");
        tx.setAttribute("font-size", "100");
        l0.setAttribute("x", "0");
        l0.setAttribute("y", "0");
        l1.setAttribute("x", "0");
        l1.setAttribute("y", "0");

        const baseBox = tx.getBBox();
        fs = (100 * (0.9 * width)) / Math.max(baseBox.width, 1);
        targetBaselineY = height / 2 + fs * 0.35;

        tx.setAttribute("font-size", String(fs));
        l0.setAttribute("x", "0");
        l0.setAttribute("y", String(targetBaselineY));
        const measuredBox = tx.getBBox();
        l0.setAttribute(
          "x",
          String((width - measuredBox.width) / 2 - measuredBox.x),
        );
      }

      const k = fs / SAMPLE_FONT_PX;
      const charCount =
        typeof tx.getNumberOfChars === "function" ? tx.getNumberOfChars() : 0;
      const ext =
        charCount > TARGET_CHAR_INDEX && typeof tx.getExtentOfChar === "function"
          ? tx.getExtentOfChar(TARGET_CHAR_INDEX)
          : { x: width / 2 };

      target = { x: ext.x + unit.dx * k, y: targetBaselineY + unit.dy * k };
      maxScale =
        (Math.hypot(width, height) / 2 / Math.max(unit.r * k, 1)) * 1.08;
      ready = true;
      draw(cur);
    }

    function tick() {
      rafId = 0;
      if (disposed) return;

      cur += (goal - cur) * 0.14;
      if (Math.abs(goal - cur) < 0.0005) {
        cur = goal;
      }
      draw(cur);

      if (Math.abs(goal - cur) >= 0.0005 && !completedRef.current) {
        rafId = requestAnimationFrame(tick);
      }
    }

    function scheduleTick() {
      if (!rafId && !disposed && !completedRef.current) {
        rafId = requestAnimationFrame(tick);
      }
    }

    function advanceVirtualScroll(deltaPx) {
      if (completedRef.current) return;
      const distance = getPortalDistance();
      virtualScroll = Math.min(distance, Math.max(0, virtualScroll + deltaPx));
      goal = virtualScroll / distance;
      scheduleTick();
    }

    function onWheel(e) {
      if (completedRef.current) return;
      e.preventDefault();
      let dy = e.deltaY;
      if (e.deltaMode === 1) dy *= 32;
      else if (e.deltaMode === 2) dy *= window.innerHeight;
      advanceVirtualScroll(dy);
    }

    function onTouchStart(e) {
      if (completedRef.current || e.touches.length === 0) return;
      lastTouchY = e.touches[0].clientY;
    }

    function onTouchMove(e) {
      if (completedRef.current || e.touches.length === 0) return;
      e.preventDefault();
      const yNow = e.touches[0].clientY;
      if (lastTouchY !== null) {
        const delta = (lastTouchY - yNow) * 1.6;
        advanceVirtualScroll(delta);
      }
      lastTouchY = yNow;
    }

    function onTouchEnd() {
      lastTouchY = null;
    }

    function onKeyDown(e) {
      if (completedRef.current) return;
      if (e.key === "ArrowDown" || e.key === " ") {
        e.preventDefault();
        advanceVirtualScroll(240);
      } else if (e.key === "PageDown") {
        e.preventDefault();
        advanceVirtualScroll(480);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        advanceVirtualScroll(-240);
      } else if (e.key === "PageUp") {
        e.preventDefault();
        advanceVirtualScroll(-480);
      } else if (e.key === "End") {
        e.preventDefault();
        advanceVirtualScroll(getPortalDistance());
      } else if (e.key === "Home") {
        e.preventDefault();
        advanceVirtualScroll(-getPortalDistance());
      }
    }

    function onResize() {
      layout();
      scheduleTick();
    }

    function onFontsReady() {
      if (disposed) return;
      cachedFontKey = null;
      layout();
      draw(cur);
    }

    layout();
    draw(0);

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);
    window.visualViewport?.addEventListener("resize", onResize);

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
      fontSet
        .load('100px "Archivo Black"', PORTAL_WORD)
        .then(onFontsReady, onFontsReady);
    }

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
      window.visualViewport?.removeEventListener("resize", onResize);
      resizeObserver?.disconnect();
      if (fontSet?.removeEventListener) {
        fontSet.removeEventListener("loadingdone", onFontsReady);
      }
      html.style.overflow = prevOverflow;
      html.style.overscrollBehavior = prevOverscroll;
      site.style.removeProperty("transform");
      site.style.removeProperty("will-change");
      onPortalProgress?.(null);
    };
  }, [portalActive, onPortalProgress, onPortalComplete, resetScrollOnMount]);

  function handleSiteFocusCapture() {
    if (!portalActive || completedRef.current) return;
    completedRef.current = true;
    onPortalComplete?.();
  }

  return (
    <div
      data-component="event-portal-track"
      data-portal-mode={portalActive ? "portal" : "static"}
      className="ev-portal-track"
    >
      <div className="ev-portal-stage">
        <div
          ref={siteRef}
          className="ev-portal-site"
          onFocusCapture={handleSiteFocusCapture}
        >
          {children}
        </div>

        {portalActive && (
          <div ref={overlayRef} className="ev-portal-overlay" aria-hidden="true">
            {/* Mobile-only Dalí mask backdrop behind the stacked cutout letters */}
            <div ref={backdropRef} className="ev-portal-mobile-backdrop">
              <img
                src={heistMaskImg}
                alt=""
                draggable={false}
                className="ev-portal-mobile-mask"
              />
            </div>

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
                      <tspan ref={line0Ref}>{PORTAL_WORD}</tspan>
                      <tspan ref={line1Ref} />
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
    </div>
  );
}
