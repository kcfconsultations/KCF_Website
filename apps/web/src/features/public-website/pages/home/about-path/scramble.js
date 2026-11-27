import { clamp } from "./timeline.js";
export function random(seed) {
  const n = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return n - Math.floor(n);
}
export function scramble(text, progress, seed = 0) {
  const t = clamp(progress);
  const bucket = Math.floor(t * 24);
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  return [...text]
    .map((char, i) =>
      char === " " || i < Math.floor(t * text.length)
        ? char
        : alphabet[
            Math.floor(random(seed + i * 71 + bucket * 17) * alphabet.length)
          ],
    )
    .join("");
}

// Re-rank positions at every scroll bucket; the coloured count only increases.
export function decodeFrame(text, progress, seed = 12) {
  const t = clamp(progress);
  const bucket = Math.floor(t * 24);
  const chars = [...scramble(text, t, seed)];
  const ranked = chars
    .map((_, index) => index)
    .sort(
      (a, b) =>
        random(seed + a * 71 + bucket * 17) -
        random(seed + b * 71 + bucket * 17),
    );
  const coloured = new Set(
    ranked.slice(0, Math.round(chars.length * (0.4 + 0.6 * t))),
  );
  return chars.map((char, index) => ({ char, coloured: coloured.has(index) }));
}
