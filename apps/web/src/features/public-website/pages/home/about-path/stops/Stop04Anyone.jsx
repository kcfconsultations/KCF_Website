import React from "react";
import { content } from "../content.js";
import { Narrator, Chips } from "./StopParts.jsx";
import IdeaBulb from "../illustrations/idea-bulb/IdeaBulb.jsx";
export default function Stop04Anyone() {
  return (
    <div className="ap-stop ap-anyone" data-stop="s04-anyone">
      <Narrator parts={content.anyone.narrator} />
      <Chips
        items={content.anyone.tags}
        className="ap-components"
        part="components"
      />
      <div className="ap-bulb-space" data-part="bulb-slot" aria-hidden="true" />
      <div className="ap-static-bulb" aria-hidden="true">
        <IdeaBulb />
      </div>
    </div>
  );
}
