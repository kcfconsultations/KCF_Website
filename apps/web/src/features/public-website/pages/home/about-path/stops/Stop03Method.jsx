import React from "react";
import { content } from "../content.js";
import { StopHeading, Chips } from "./StopParts.jsx";
export default function Stop03Method() {
  const c = content.method;
  return (
    <div className="ap-stop ap-method" data-stop="s03-method">
      <StopHeading {...c} underline />
      <ol className="ap-method-cards">
        {c.steps.map((step, i) => (
          <li
            className="ap-card ap-chip-card"
            data-card={i}
            style={{ "--i": i }}
            key={step.title}
          >
            <span className="ap-ghost" aria-hidden="true">
              0{i + 1}
            </span>
            <h4>
              <span className="ap-reading-heading">{step.title}</span>
            </h4>
            <p>{step.body}</p>
          </li>
        ))}
      </ol>
      <Chips items={c.skills} part="skills" />
      <p className="ap-caption">{c.caption}</p>
    </div>
  );
}
