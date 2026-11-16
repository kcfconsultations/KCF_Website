import { smoothstep } from "./progress.js";

// Branches receive power from the signal's position, never from an unrelated reveal timer.
export function getTrackProgress(frame, layout, index, signalY) {
  if (frame.index < 6) return 0;
  if (frame.index > 6) return 1;
  const junctionY = layout.trackJunctions[index];
  const settledY = Math.max(junctionY + 48, layout.readingBeats[6].centreY);
  return smoothstep(junctionY, settledY, signalY);
}
