import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import {
  EventAction,
  useEntries,
  useEventEnabled,
} from "../../../../content/ContentProvider.jsx";
import { content } from "../content.js";
import { Narrator } from "./StopParts.jsx";
export default function Stop06Final() {
  const c = content.final;
  const enabled = useEventEnabled();
  const pages = useEntries("page").filter((page) => page.enabled);
  return (
    <div className="ap-stop ap-final" data-stop="s06-final">
      <h3 className="ap-final-title">
        <span className="ap-real-final">{c.title}</span>
        <span className="ap-flaps" aria-hidden="true">
          {c.title.split("").map((char, i) => (
            <span
              className={char === " " ? "ap-flap-space" : "ap-flap"}
              data-flap={i}
              key={i}
            >
              {char}
            </span>
          ))}
        </span>
      </h3>
      <Narrator parts={c.narrator} />
      <div className="ap-actions" data-part="final-actions">
        {enabled ? (
          <EventAction className="ap-button ap-primary">
            {c.join}
            <ArrowRight aria-hidden="true" />
          </EventAction>
        ) : (
          <Link className="ap-button ap-primary" to="/connect">
            {c.connect}
            <ArrowRight aria-hidden="true" />
          </Link>
        )}
        {pages.some((page) => page.path === "/cases") && (
          <Link className="ap-button ap-secondary" to="/cases">
            {c.cases}
          </Link>
        )}
        {pages.some((page) => page.path === "/members") && (
          <Link className="ap-tertiary" to="/members">
            {c.members}
            <ArrowRight aria-hidden="true" />
          </Link>
        )}
      </div>
    </div>
  );
}
