import { useEffect, useRef, useState } from "react";
import { clamp, getFrame, scrollBudget, smoothstep } from "./timeline.js";
import { buildLayout } from "./geometry.js";
import { createScene, paintScene } from "./paintScene.js";
import { getCardCentre } from "./reading-beat.js";

export default function useScrubEngine(sectionRef) {
  // SSR and the first hydrated render must agree. Enhancement starts after mount.
  const [mode, setMode] = useState("static");
  const [layout, setLayout] = useState(null);
  const lastSize = useRef(null);
  const repaintRef = useRef(null);
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setMode(preference.matches ? "static" : "scrub");
    update();
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (mode !== "scrub") return;
    const section = sectionRef.current;
    const stage = section.querySelector('[data-part="stage"]');
    const world = section.querySelector('[data-part="world"]');
    const navbar = document.querySelector('[data-component="site-header"]');
    const stops = [...section.querySelectorAll("[data-stop]")];
    let raf = 0;
    let disposed = false;
    let currentLayout;
    let scene;
    let previousPaused;
    const actions = section.querySelector('[data-part="final-actions"]');
    const measure = () => {
      const width = section.clientWidth;
      const height = stage.clientHeight;
      const previous = lastSize.current;
      if (
        currentLayout &&
        previous &&
        previous.width === width &&
        Math.abs(previous.height - height) < 120
      )
        return;
      lastSize.current = { width, height };
      const nav = navbar?.getBoundingClientRect().height || 80;
      section.style.setProperty("--ap-nav-offset", `${nav}px`);
      const initial = buildLayout(width, height, undefined, { nav });
      section.style.setProperty("--ap-world-width", `${initial.W}px`);
      section
        .querySelector("[data-decode-overlay]")
        ?.style.setProperty("--ap-decode", 0);
      stops.forEach((stop, i) => {
        stop.style.left = `${initial.stops[i].x}px`;
        stop.style.width = `${initial.stops[i].width}px`;
        stop.style.setProperty("--t", 1);
      });
      const heights = stops.map((stop) => stop.offsetHeight);
      const basicsRect = stops[1].getBoundingClientRect();
      const problems = [
        ...stops[1].querySelectorAll(".ap-problems .ap-chip"),
      ].map((chip) => {
        const rect = chip.getBoundingClientRect();
        return {
          x: (initial.narrow ? rect.left : rect.right) - basicsRect.left,
          y: rect.top + rect.height / 2 - basicsRect.top,
        };
      });
      const cards = Object.fromEntries(
        stops.map((stop, i) => {
          const origin = stop.getBoundingClientRect();
          return [
            i,
            [...stop.querySelectorAll("[data-card]")].map((card) => {
              const rect = card.getBoundingClientRect();
              return {
                x: rect.left + rect.width / 2 - origin.left,
                y: rect.top - origin.top,
                height: rect.height,
              };
            }),
          ];
        }),
      );
      const readingCentres = {
        4: getCardCentre(cards[3], initial.narrow ? 1 : 2),
        6: getCardCentre(cards[5], initial.narrow ? 1 : width >= 1200 ? 4 : 2),
      };
      const bulbRect = stops[4]
        .querySelector('[data-part="bulb-slot"]')
        .getBoundingClientRect();
      const anyoneRect = stops[4].getBoundingClientRect();
      const bulbSlot = {
        x: bulbRect.left - anyoneRect.left,
        y: bulbRect.top - anyoneRect.top,
        width: bulbRect.width,
        height: bulbRect.height,
      };
      currentLayout = buildLayout(width, height, undefined, {
        nav,
        heights,
        cards,
        problems,
        readingCentres,
        bulbSlot,
      });
      stops.forEach((stop, i) => {
        stop.style.top = `${currentLayout.stops[i].y}px`;
      });
      scene = null;
      previousPaused = undefined;
      setLayout(currentLayout);
      section.style.setProperty(
        "--ap-budget",
        `${scrollBudget(height, width < 768)}px`,
      );
    };
    const paint = () => {
      raf = 0;
      if (!currentLayout || disposed) return;
      const top = section.getBoundingClientRect().top;
      const p = clamp(-top / (section.offsetHeight - stage.clientHeight));
      const frame = getFrame(p, currentLayout);
      const entry = clamp(1 - top / stage.clientHeight);
      stage.style.setProperty("--ap-cam", frame.camY);
      stage.style.setProperty("--ap-entry", entry);
      stage.style.setProperty("--ap-snap", frame.snap);
      const svg = section.querySelector('[data-part="path-layer"]');
      const circuitD = svg
        ?.querySelector('[data-part="circuit-sampling"]')
        ?.getAttribute("d");
      if (
        !scene ||
        scene.svg !== svg ||
        (circuitD && scene.circuitD !== circuitD)
      )
        scene = createScene(section);
      const started = performance.now();
      const spark = paintScene(scene, frame, currentLayout, entry);
      const paintMs = performance.now() - started;
      if (scene && paintMs > 8) scene.fallback = true;
      const ambientPaused =
        top >= stage.clientHeight ||
        top + section.offsetHeight <= 0 ||
        frame.snap >= 1;
      if (ambientPaused !== previousPaused) {
        previousPaused = ambientPaused;
        stage.dataset.emberActive = ambientPaused ? "false" : "true";
        stage.dispatchEvent(
          new CustomEvent("ember-visibility", { detail: !ambientPaused }),
        );
      }
      world.style.willChange = top <= 0 && p < 1 ? "transform" : "auto";
      stops.forEach((stop) => {
        const index = [
          "s00-intro",
          "s01-basics",
          "s02-example",
          "snap",
          "s03-method",
          "s04-anyone",
          "s05-kcf",
          "s06-final",
        ].indexOf(stop.dataset.stop);
        const t =
          frame.index > index
            ? 1
            : frame.index === index
              ? (frame.readingBeat?.contentProgress ?? frame.t)
              : 0;
        stop.style.setProperty("--t", t);
        stop.style.setProperty("--ap-reveal", smoothstep(0.12, 0.45, t));
        if (index === 4 || index === 6) {
          stop.style.setProperty(
            "--ap-heading-underline",
            frame.index > index
              ? 1
              : frame.index === index
                ? (frame.readingBeat?.underline ?? 0)
                : 0,
          );
          stop.dataset.readingPhase =
            frame.index > index
              ? "past"
              : frame.index === index
                ? (frame.readingBeat?.phase ?? "upcoming")
                : "upcoming";
        }
        stop.dataset.state =
          frame.index === index ||
          (frame.index === index + 1 && frame.t <= 0.25) ||
          (index === 7 && frame.index === 8)
            ? "active"
            : frame.index > index
              ? "past"
              : "upcoming";
      });
      if (actions) {
        const t = frame.index > 7 ? 1 : frame.index === 7 ? frame.t : 0;
        actions.style.setProperty("--ap-actions", smoothstep(0.55, 0.85, t));
      }
      const hud = section.querySelector('[data-part="debug"]');
      if (hud) {
        hud.textContent = `p ${p.toFixed(3)} · ${frame.segmentId} · t ${frame.t.toFixed(2)} · cam ${frame.camY.toFixed(0)} · spark ${(spark.screenY * 100).toFixed(1)}% · ${paintMs.toFixed(1)}ms${spark.screenY < 0.2 || spark.screenY > 0.8 ? " ⚠ OUT OF RANGE" : ""}`;
      }
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };
    repaintRef.current = () => {
      scene = null;
      schedule();
    };
    const resize = () => {
      measure();
      schedule();
    };
    const focusAction = () => {
      const rect = actions.getBoundingClientRect();
      const nav = navbar?.getBoundingClientRect().height || 80;
      if (
        rect.top < nav ||
        rect.bottom > stage.clientHeight ||
        Number(getComputedStyle(actions).opacity) < 0.99
      ) {
        window.scrollTo({
          top:
            window.scrollY +
            section.getBoundingClientRect().top +
            (section.offsetHeight - stage.clientHeight) * 0.97,
          behavior: "instant",
        });
        paint();
      }
    };
    actions?.addEventListener("focusin", focusAction);
    measure();
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", resize);
    const observer = new ResizeObserver(resize);
    observer.observe(section);
    if (navbar) observer.observe(navbar);
    document.fonts.ready.then(() => {
      if (!disposed) {
        currentLayout = null;
        resize();
      }
    });
    return () => {
      disposed = true;
      repaintRef.current = null;
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", resize);
      actions?.removeEventListener("focusin", focusAction);
      stops.forEach((stop) => {
        [
          "left",
          "width",
          "top",
          "--t",
          "--ap-reveal",
          "--ap-heading-underline",
        ].forEach((key) => stop.style.removeProperty(key));
        delete stop.dataset.state;
        delete stop.dataset.readingPhase;
      });
      section.querySelectorAll("[data-bar]").forEach((bar, i) => {
        const value = [60, 85, 70, 25, 15][i];
        bar.setAttribute("height", value);
        bar.setAttribute("y", 115 - value);
        bar.style.removeProperty("fill");
      });
      actions?.style.removeProperty("--ap-actions");
    };
  }, [mode, sectionRef]);
  useEffect(() => {
    if (mode === "scrub" && layout) repaintRef.current?.();
  }, [mode, layout]);
  return { mode, layout };
}
