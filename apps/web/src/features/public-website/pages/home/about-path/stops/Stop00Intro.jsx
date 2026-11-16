import React from "react";
import { content } from "../content.js";
import { Words } from "./StopParts.jsx";
export default function Stop00Intro() {
  return (
    <div className="ap-stop ap-intro" data-stop="s00-intro">
      <p className="ap-narrator">
        <Words parts={[content.intro[0]]} />
        <strong className="ap-decode">
          <span data-decode-real>{content.intro[1][0]}</span>
          <span aria-hidden="true" data-decode-overlay>
            {[...content.intro[1][0]].map((letter, index) => (
              <span data-decode-letter key={index}>
                {letter}
              </span>
            ))}
          </span>
        </strong>
        <Words parts={content.intro.slice(2)} />
      </p>
    </div>
  );
}
