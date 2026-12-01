import React from "react";
import { MARQUEE_ITEMS } from "../data/recruitment.data.js";

/**
 * Diagonally slanted Cardinal Red ticker ribbon.
 */
export default function EventMarquee() {
  return (
    <section
      aria-label="Recruitment ethos banner"
      data-component="event-marquee"
      className="ev-marquee-stage"
    >
      <div className="ev-marquee-ribbon">
        <div className="overflow-hidden py-3.5">
          <div className="ev-marquee-track">
            <ul className="flex shrink-0 items-center gap-8 pr-8">
              {MARQUEE_ITEMS.map((item) => (
                <li
                  key={item}
                  className="ev-heading-font inline-flex shrink-0 items-center gap-8 text-sm font-semibold tracking-[0.06em] text-white uppercase sm:text-[15px]"
                >
                  <span>{item}</span>
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 shrink-0 rounded-full bg-white/85"
                  />
                </li>
              ))}
            </ul>

            <ul
              aria-hidden="true"
              className="flex shrink-0 items-center gap-8 pr-8"
            >
              {MARQUEE_ITEMS.map((item) => (
                <li
                  key={`dup-${item}`}
                  className="ev-heading-font inline-flex shrink-0 items-center gap-8 text-sm font-semibold tracking-[0.06em] text-white uppercase sm:text-[15px]"
                >
                  <span>{item}</span>
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-white/85" />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
