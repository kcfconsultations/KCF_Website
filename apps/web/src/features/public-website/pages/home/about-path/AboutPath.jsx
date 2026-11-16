import React, { useRef } from "react";
import SectionTitleUnderline from "../../../components/SectionTitleUnderline.jsx";
import { content } from "./content.js";
import Stop00Intro from "./stops/Stop00Intro.jsx";
import Stop01Basics from "./stops/Stop01Basics.jsx";
import Stop02Example from "./stops/Stop02Example.jsx";
import Stop03Method from "./stops/Stop03Method.jsx";
import Stop04Anyone from "./stops/Stop04Anyone.jsx";
import Stop05Kcf from "./stops/Stop05Kcf.jsx";
import Stop06Final from "./stops/Stop06Final.jsx";
import "./about-path.css";
import useScrubEngine from "./useScrubEngine.js";
import PathLayer from "./PathLayer.jsx";
import CatalystEmberCanvas from "../../../components/CatalystEmberCanvas.jsx";
export default function AboutPath() {
  const sectionRef = useRef(null);
  const { mode, layout } = useScrubEngine(sectionRef);
  const debug =
    import.meta.env.DEV &&
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("apdebug") === "1";
  return (
    <section
      ref={sectionRef}
      id="about-section"
      data-component="about-path"
      aria-labelledby="about-path-title"
      className="about-path"
      data-mode={mode}
      style={
        layout
          ? {
              "--ap-world-height": `${layout.H}px`,
              "--ap-world-width": `${layout.W}px`,
              "--ap-v": `${layout.V}px`,
            }
          : undefined
      }
    >
      <div className="ap-stage" data-part="stage">
        {mode === "scrub" && layout && (
          <>
            <CatalystEmberCanvas
              count={layout.mobile ? 16 : 28}
              interactive={false}
              intensity={0.6}
              className="ap-ambient"
            />
            <div className="ap-grid bg-grid-pattern" aria-hidden="true" />
          </>
        )}
        <div className="ap-world" data-part="world">
          {mode === "scrub" && layout && <PathLayer layout={layout} />}
          <header className="ap-header">
            <div className="ap-label public-label">{content.label}</div>
            <h2 id="about-path-title" className="public-headline">
              {content.title}
            </h2>
            <SectionTitleUnderline />
          </header>
          <Stop00Intro />
          <Stop01Basics />
          <Stop02Example />
          <Stop03Method />
          <Stop04Anyone />
          <Stop05Kcf />
          <Stop06Final />
        </div>
        {debug && (
          <output className="ap-debug" data-part="debug" aria-hidden="true" />
        )}
      </div>
    </section>
  );
}
