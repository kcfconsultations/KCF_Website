import { smoothstep } from "../../progress.js";

export const BULB_VIEWBOX = { width: 300, height: 400 };
export const GLASS_PATH =
  "M114 114 C114 144 96 157 79 182 C41 236 57 302 107 332 C132 348 166 349 193 334 C245 306 262 243 228 190 C211 163 187 148 187 115";

// A continuous, slightly elliptical coil: the current really follows the winding.
const turns = 8;
const coil = Array.from({ length: 129 }, (_, i) => {
  const t = i / 128;
  const angle = t * Math.PI * 2 * turns;
  return `${(108 + 84 * t + 3 * Math.sin(angle)).toFixed(3)},${(240 + 8 * Math.cos(angle)).toFixed(3)}`;
});
export const POWER_PATH = `M150 30 L150 52 L136 72 L136 140 C136 168 120 185 118 208 L${coil[0]} ${coil
  .slice(1)
  .map((point) => `L${point}`)
  .join(" ")} L183 208 C169 181 164 160 164 140 L164 73 L154 54`;

export function getBulbFrame(t) {
  return {
    feed: smoothstep(0.35, 0.5, t),
    current: smoothstep(0.5, 0.86, t),
    glow: smoothstep(0.65, 0.95, t),
  };
}
