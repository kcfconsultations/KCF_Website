import React, { useId } from "react";
import { GLASS_PATH, POWER_PATH } from "./bulb-model.js";
import "./idea-bulb.css";

// Decorative, code-native line art matching Connect's pale desk illustration.
export default function IdeaBulb({ placement }) {
  const washId = useId();
  return (
    <svg
      className="ap-idea-bulb"
      data-part="idea-bulb"
      x={placement?.x}
      y={placement?.y}
      width={placement?.width || "100%"}
      height={placement?.height || "100%"}
      viewBox="0 0 300 400"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id={washId} cx="50%" cy="58%" r="53%">
          <stop offset="0" stopColor="var(--ap-accent)" stopOpacity="0" />
          <stop offset=".75" stopColor="var(--ap-accent)" stopOpacity=".025" />
          <stop offset="1" stopColor="var(--ap-accent)" stopOpacity=".09" />
        </radialGradient>
      </defs>
      <g className="ap-bulb-glass-glow">
        <path d={GLASS_PATH} className="ap-bulb-glass-halo" />
        <path d={GLASS_PATH} fill={`url(#${washId})`} stroke="none" />
        <path d={GLASS_PATH} className="ap-bulb-glass-edge" />
      </g>
      <g className="ap-bulb-pencil">
        <path d={GLASS_PATH} />
        <path
          d={GLASS_PATH}
          transform="translate(1.3 -.8)"
          className="ap-bulb-ghost-line"
        />
        <path d="M111 113 Q149 119 190 113 M112 119 Q150 125 189 119 M114 108 L111 63 Q150 53 188 63 L187 109" />
        <path d="M112 70 L187 63 M112 80 L188 73 M113 90 L187 83 M114 100 L187 93 M120 58 L128 48 L171 48 L181 58 M137 47 L139 34 Q150 28 161 34 L163 47" />
        <path
          d="M116 74 L180 68 M118 94 L178 88 M123 113 L177 113"
          className="ap-bulb-ghost-line"
        />
        <path
          d="M146 119 L145 190 M155 119 L157 191 M145 190 L124 239 M157 191 L176 239 M145 190 Q151 200 157 191"
          className="ap-bulb-support"
        />
        <path
          d="M88 187 C62 226 67 273 88 299 M91 180 L96 173 M205 187 C230 226 234 261 215 294 M109 324 Q142 340 173 331"
          className="ap-bulb-reflection"
        />
        <path
          d="M71 238 L75 226 M72 250 L75 241 M216 274 L221 260 M211 287 L216 276"
          className="ap-bulb-ghost-line"
        />
        <path d={POWER_PATH} className="ap-bulb-wire" />
      </g>
      <path
        d={POWER_PATH}
        pathLength="1"
        className="ap-bulb-current ap-bulb-current-halo"
      />
      <path
        d={POWER_PATH}
        pathLength="1"
        className="ap-bulb-current"
        data-part="bulb-current"
      />
      <circle
        r="2.5"
        className="ap-bulb-current-head"
        data-part="bulb-current-head"
      />
    </svg>
  );
}
