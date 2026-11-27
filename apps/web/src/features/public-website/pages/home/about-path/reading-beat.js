import { clamp, ease, lerp, smoothstep } from "./progress.js";

export const READING_BEAT = { arrive: 0.35, leave: 0.7, extraBudget: 50 };

// Shared reversible reading pause for card panels; no timers or scroll locking.
export function getReadingBeat(progress, pivot = 0.5) {
  const t = clamp(progress);
  const approach = ease(clamp(t / READING_BEAT.arrive));
  const departure = ease(
    clamp((t - READING_BEAT.leave) / (1 - READING_BEAT.leave)),
  );
  const holding = t >= READING_BEAT.arrive && t <= READING_BEAT.leave;
  return {
    phase:
      t < READING_BEAT.arrive ? "arrive" : holding ? "underline" : "depart",
    approach,
    departure,
    travelProgress:
      t < READING_BEAT.arrive
        ? lerp(0, pivot, approach)
        : lerp(pivot, 1, departure),
    underline: smoothstep(READING_BEAT.arrive, READING_BEAT.leave, t),
    contentProgress:
      t < READING_BEAT.arrive
        ? lerp(0, 0.55, clamp(t / READING_BEAT.arrive))
        : lerp(0.55, 1, departure),
  };
}

export function getCardCentre(cards, columns) {
  if (columns >= cards.length) {
    return {
      y:
        (Math.min(...cards.map((card) => card.y)) +
          Math.max(...cards.map((card) => card.y + card.height))) /
        2,
    };
  }
  const nextRow = columns === 1 ? 2 : columns;
  const previousRow = cards.slice(nextRow - columns, nextRow);
  return {
    y:
      (Math.max(...previousRow.map((card) => card.y + card.height)) +
        cards[nextRow].y) /
      2,
  };
}
