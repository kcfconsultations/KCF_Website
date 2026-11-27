import React from "react";
import {
  Stethoscope,
  ClipboardList,
  CircleCheck,
  ArrowRight,
} from "lucide-react";
import { content } from "../content.js";
import { Chips, StopHeading, Words } from "./StopParts.jsx";
const icons = [Stethoscope, ClipboardList, CircleCheck];
export default function Stop01Basics() {
  const c = content.basics;
  return (
    <div className="ap-stop ap-basics" data-stop="s01-basics">
      <Chips items={c.problems} className="ap-problems" part="problems" />
      <article className="ap-card">
        <StopHeading {...c} underline />
        <p>{c.body[0]}</p>
        <p>
          <Words parts={c.body[1]} />
        </p>
        <ul className="ap-diagnosis">
          {c.actions.map((label, i) => {
            const Icon = icons[i];
            return (
              <li key={label} style={{ "--i": i }}>
                <Icon aria-hidden="true" />
                <span>{label}</span>
                {i < 2 && (
                  <ArrowRight className="ap-next-icon" aria-hidden="true" />
                )}
              </li>
            );
          })}
        </ul>
        <p className="ap-caption ap-basics-caption">
          <span className="ap-caption-prefix">{c.caption[0]}</span>{" "}
          {c.caption[1]}
        </p>
        <p className="ap-footer-strip">
          <Words parts={c.footer} />
        </p>
      </article>
    </div>
  );
}
