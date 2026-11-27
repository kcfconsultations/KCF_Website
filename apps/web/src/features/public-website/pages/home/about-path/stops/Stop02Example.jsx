import React from "react";
import { content } from "../content.js";
import { Words, Chips } from "./StopParts.jsx";
export default function Stop02Example() {
  const c = content.example;
  return (
    <div className="ap-stop ap-example" data-stop="s02-example">
      <p className="ap-narrator">
        <Words parts={c.narrator.slice(0, -1)} />
        <strong className="ap-colour-sweep">{c.narrator.at(-1)[0]}</strong>
      </p>
      <figure className="ap-chart">
        <figcaption>{c.title}</figcaption>
        <svg viewBox="0 0 400 145" role="img" aria-label={c.chartLabel}>
          <path d="M15 10V115H390" className="ap-chart-axis" />
          {c.values.map((value, i) => (
            <g key={c.times[i]}>
              <rect
                data-bar={i}
                x={32 + i * 74}
                y={115 - value}
                width="35"
                height={value}
                className={i > 2 ? "ap-bar ap-bar-late" : "ap-bar"}
              />
              <text x={49 + i * 74} y="137" textAnchor="middle">
                {c.times[i]}
              </text>
            </g>
          ))}
        </svg>
      </figure>
      <Chips items={c.questions} className="ap-questions" part="questions" />
    </div>
  );
}
