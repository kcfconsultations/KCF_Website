import { clamp, lerp, ease, smoothstep } from "./progress.js";
import { READING_BEAT, getReadingBeat } from "./reading-beat.js";
export { clamp, lerp, ease, smoothstep } from "./progress.js";
export const travel = (index, t) =>
  [0, 1, 2, 5, 7].includes(index) ? ease(clamp(t / 0.4)) : ease(t);
export const segments = [
  ["s00-intro", 50],
  ["s01-basics", 80],
  ["s02-example", 70],
  ["snap", 45],
  ["s03-method", 110 + READING_BEAT.extraBudget],
  ["s04-anyone", 60],
  ["s05-kcf", 100 + READING_BEAT.extraBudget],
  ["s06-final", 60],
  ["hold", 30],
].map(([id, budget]) => ({ id, budget }));
export const TOTAL_BUDGET = segments.reduce(
  (sum, item) => sum + item.budget,
  0,
);
export const scrollBudget = (height, mobile = false) =>
  ((height * TOTAL_BUDGET) / 100) * (mobile ? 0.85 : 1);
export function getFrame(progress, layout) {
  const p = clamp(progress);
  let elapsed = 0;
  let index = segments.length - 1;
  let t = 1;
  for (let i = 0; i < segments.length; i++) {
    const next = elapsed + segments[i].budget;
    if (p * TOTAL_BUDGET < next || i === segments.length - 1) {
      index = i;
      t = clamp((p * TOTAL_BUDGET - elapsed) / segments[i].budget);
      break;
    }
    elapsed = next;
  }
  const readingBeat =
    index === 4 || index === 6
      ? getReadingBeat(t, layout?.readingBeats?.[index]?.pivot)
      : null;
  const position =
    index === 8 ? 8 : index + (readingBeat?.travelProgress ?? travel(index, t));
  const points = layout?.focusY || [0, 1, 2, 3, 4, 5, 6, 7, 8];
  let focus = lerp(
    points[Math.min(index, 8)],
    points[Math.min(index + 1, 8)],
    travel(index, t),
  );
  if (readingBeat) {
    const centre =
      layout?.readingBeats?.[index]?.focusY ??
      lerp(points[index], points[index + 1], 0.5);
    focus =
      t < READING_BEAT.arrive
        ? lerp(points[index], centre, readingBeat.approach)
        : lerp(centre, points[index + 1], readingBeat.departure);
  }
  const camY = layout
    ? clamp(focus - layout.V * 0.5, 0, layout.H - layout.V)
    : focus;
  return {
    segmentId: segments[index].id,
    index,
    t,
    readingBeat,
    pathProgressA: clamp(position / 3),
    pathProgressB: clamp((position - 3) / 5),
    branchProgress:
      index === 4 || index === 6
        ? smoothstep(0.05, 0.35, t)
        : index > 6
          ? 1
          : 0,
    camY,
    focusY: focus,
    snap: clamp(position - 3),
  };
}
export const entryFrame = (entry) => ({
  opacity: smoothstep(0, 1, entry),
  rise: lerp(32, 0, clamp(entry)),
});
