import { clamp, smoothstep, lerp, travel } from "./timeline.js";
import { sparkAt } from "./geometry.js";
import { random, scramble, decodeFrame } from "./scramble.js";
import { content } from "./content.js";
import { getBulbFrame } from "./illustrations/idea-bulb/bulb-model.js";
import { getTrackProgress } from "./branch-progress.js";

function samplePath(path, length) {
  const count = Math.max(2, Math.ceil(length / 10));
  return Array.from({ length: count + 1 }, (_, i) => {
    const distance = (length * i) / count;
    const point = path.getPointAtLength(distance);
    return { x: point.x, y: point.y, length: distance };
  });
}
function pointAtDistance(samples, distance) {
  const scaled = clamp(distance / samples.at(-1).length) * (samples.length - 1);
  const i = Math.min(samples.length - 2, Math.floor(scaled)),
    t = scaled - i;
  return {
    x: lerp(samples[i].x, samples[i + 1].x, t),
    y: lerp(samples[i].y, samples[i + 1].y, t),
    length: distance,
  };
}

// Cache measured SVG lengths/positions once per layout; frame work only writes small elements.
export function createScene(section) {
  const svg = section.querySelector('[data-part="path-layer"]');
  if (!svg) return null;
  const a = svg.querySelector('[data-part="sampling-path"]');
  const b = svg.querySelector('[data-part="circuit-sampling"]');
  const aLength = a.getTotalLength(),
    bLength = b.getTotalLength();
  const decode = section.querySelector("[data-decode-overlay]");
  const decodeLetters = [...decode.querySelectorAll("[data-decode-letter]")];
  const style = getComputedStyle(decode);
  const metrics = document.createElement("canvas").getContext("2d");
  if (metrics) {
    metrics.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const size = parseFloat(style.fontSize);
    const max =
      Math.max(
        ...[..."ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"].map(
          (char) => metrics.measureText(char).width,
        ),
      ) / size;
    decode.style.setProperty("--ap-glyph-max", `${max}em`);
    decodeLetters.forEach((letter, i) =>
      letter.style.setProperty(
        "--ap-glyph-width",
        `${metrics.measureText(content.intro[1][0][i]).width / size}em`,
      ),
    );
  }
  const dots = [...svg.querySelectorAll("[data-dot]")].map((el, i, all) => {
    const length = (aLength * i) / (all.length - 1);
    return {
      el,
      length,
      target: a.getPointAtLength(length),
      dx: (random(i + 9) - 0.5) * 120,
      dy: (random(i + 73) - 0.5) * 120,
    };
  });
  const bulb = svg.querySelector('[data-part="bulb-circuit"]');
  const current = bulb.querySelector('[data-part="bulb-current"]');
  const currentLength = current.getTotalLength();
  return {
    svg,
    circuitD: b.getAttribute("d"),
    aLength,
    bLength,
    aSamples: samplePath(a, aLength),
    bSamples: samplePath(b, bLength),
    dots,
    spark: svg.querySelector('[data-part="spark"]'),
    fallbackPath: svg.querySelector('[data-part="dotted-fallback"]'),
    mask: svg.querySelector('[data-part="dotted-mask"]'),
    traces: [...svg.querySelectorAll("[data-trace]")],
    pads: [...svg.querySelectorAll("[data-pad-y]")],
    nodes: [...svg.querySelectorAll("[data-ember-node]")],
    ring: svg.querySelector('[data-part="ring"]'),
    bars: [...section.querySelectorAll("[data-bar]")],
    decode,
    decodeLetters,
    flaps: [...section.querySelectorAll("[data-flap]")],
    branches: [...svg.querySelectorAll("[data-branch-spark]")].map((el) => {
      const path = svg.querySelector(
        `[data-trace="${el.dataset.branchSpark}"][data-index="${el.dataset.index}"]`,
      );
      const length = path.getTotalLength();
      return { el, samples: samplePath(path, length), length };
    }),
    bulb: {
      el: bulb,
      feed: bulb.querySelector('[data-part="bulb-feed"]'),
      head: bulb.querySelector('[data-part="bulb-current-head"]'),
      length: currentLength,
      samples: samplePath(current, currentLength),
    },
    synapses: svg.querySelector('[data-part="problem-synapses"]'),
  };
}

function pointAtY(samples, y) {
  let lo = 0,
    hi = samples.length - 1;
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (samples[mid].y < y) lo = mid;
    else hi = mid;
  }
  const t = clamp((y - samples[lo].y) / (samples[hi].y - samples[lo].y || 1));
  return {
    x: lerp(samples[lo].x, samples[hi].x, t),
    y: lerp(samples[lo].y, samples[hi].y, t),
    length: lerp(samples[lo].length, samples[hi].length, t),
  };
}

export function paintScene(scene, frame, layout, entry) {
  const spark = sparkAt(frame, layout);
  if (!scene) return spark;
  let point = pointAtY(
    frame.index < 3 ? scene.aSamples : scene.bSamples,
    spark.y,
  );
  if (layout.mobile && frame.index >= 7) {
    const u = frame.index > 7 ? 1 : travel(7, frame.t);
    const startLength = pointAtY(scene.bSamples, layout.nodes[7].y).length;
    point = pointAtDistance(
      scene.bSamples,
      lerp(startLength, scene.bLength, u),
    );
  }
  const head = frame.index < 3 ? point.length : scene.aLength;
  const quantise = smoothstep(0, 0.4, frame.snap);
  const fuse = smoothstep(0.4, 0.7, frame.snap);
  const entryHead = entry * 120;
  scene.svg.dataset.dotted = scene.fallback ? "true" : "false";
  scene.fallbackPath.style.opacity = scene.fallback ? 1 - fuse : 0;
  scene.mask.style.strokeDashoffset = 1 - head / scene.aLength;
  if (!scene.fallback)
    scene.dots.forEach(({ el, length, target, dx, dy }) => {
      const formation = smoothstep(
        0,
        1,
        (Math.max(head, entryHead) - length) / 120,
      );
      const x = lerp(target.x, Math.round(target.x / 48) * 48, quantise);
      const y = lerp(target.y, Math.round(target.y / 48) * 48, quantise);
      el.setAttribute("cx", x + dx * (1 - formation));
      el.setAttribute("cy", y + dy * (1 - formation));
      el.style.opacity = formation * (1 - fuse);
    });
  scene.nodes.forEach((node, i) => {
    const index = i;
    const t = frame.index > index ? 1 : frame.index === index ? frame.t : 0;
    node.style.opacity = smoothstep(0, 0.15, t) * (1 - fuse);
    node.style.setProperty(
      "--ap-pulse",
      1 + 0.6 * Math.sin(clamp(t / 0.25) * Math.PI),
    );
  });
  // During the final hold, the pulse sits exactly at the centre of the ring.
  if (frame.index >= (layout.mobile ? 8 : 7)) {
    point.x = spark.x;
    point.y = spark.y;
  }
  scene.spark.setAttribute("transform", `translate(${point.x} ${point.y})`);
  scene.spark.style.setProperty("--ap-signal", frame.snap);
  scene.spark.querySelectorAll("[data-tail]").forEach((tail, i) => {
    const pos = pointAtDistance(
      scene.bSamples,
      Math.max(0, point.length - (i + 1) * 10),
    );
    tail.setAttribute("cx", pos.x - point.x);
    tail.setAttribute("cy", pos.y - point.y);
    tail.style.opacity = frame.snap * [0.6, 0.4, 0.25, 0.1][i];
  });
  scene.traces.forEach((path) => {
    const kind = path.dataset.trace;
    let progress = frame.pathProgressB;
    const segment = kind === "branch" || kind === "merge" ? 4 : 6;
    const sceneT = frame.readingBeat?.contentProgress ?? frame.t;
    if (kind !== "main")
      progress =
        frame.index > segment
          ? 1
          : frame.index < segment
            ? 0
            : smoothstep(
                kind === "merge" || kind === "converge" ? 0.55 : 0.05,
                kind === "merge" || kind === "converge" ? 1 : 0.35,
                sceneT,
              );
    // The first circuit section fuses at the snap; the main trace then tracks signal Y.
    if (kind === "track")
      progress = getTrackProgress(
        frame,
        layout,
        Number(path.dataset.index),
        spark.y,
      );
    if (kind === "main")
      progress =
        frame.index < 3
          ? 0
          : frame.index === 3
            ? smoothstep(0.4, 0.7, frame.snap) * 0.02
            : point.length / scene.bLength;
    path.style.strokeDashoffset = 1 - progress;
  });
  scene.branches.forEach(({ el: pulse, samples, length }) => {
    const kind = pulse.dataset.branchSpark;
    const segment = kind === "branch" ? 4 : 6;
    const sceneT = frame.readingBeat?.contentProgress ?? frame.t;
    const t =
      kind === "track"
        ? getTrackProgress(frame, layout, Number(pulse.dataset.index), spark.y)
        : smoothstep(0.05, 0.35, sceneT);
    const pos = pointAtDistance(samples, length * t);
    pulse.setAttribute("cx", pos.x);
    pulse.setAttribute("cy", pos.y);
    pulse.style.opacity =
      kind === "track"
        ? frame.index === segment && t > 0 && t < 1
          ? 1
          : 0
        : frame.index === segment && sceneT > 0.05 && sceneT < 0.55
          ? 1
          : 0;
  });
  scene.pads.forEach((pad) => {
    pad.dataset.lit = Number(pad.dataset.padY) <= spark.y ? "true" : "false";
  });
  scene.ring.style.setProperty(
    "--ap-ring",
    frame.index < 7 ? 0 : frame.index > 7 ? 1 : smoothstep(0, 0.35, frame.t),
  );
  const local = (index) =>
    frame.index > index ? 1 : frame.index === index ? frame.t : 0;
  scene.synapses.style.setProperty(
    "--ap-inbound",
    smoothstep(0.1, 0.45, local(1)),
  );
  scene.synapses.style.opacity = (1 - fuse) * smoothstep(0, 0.1, local(1));
  const bulbFrame = getBulbFrame(local(5));
  scene.bulb.feed.style.strokeDashoffset = 1 - bulbFrame.feed;
  scene.bulb.el.style.setProperty("--ap-bulb-current", bulbFrame.current);
  scene.bulb.el.style.setProperty("--ap-bulb-glow", bulbFrame.glow);
  scene.bulb.el.style.setProperty(
    "--ap-bulb-head",
    bulbFrame.current > 0 && bulbFrame.current < 1 ? 1 : 0,
  );
  const currentPoint = pointAtDistance(
    scene.bulb.samples,
    scene.bulb.length * bulbFrame.current,
  );
  scene.bulb.head.setAttribute("cx", currentPoint.x);
  scene.bulb.head.setAttribute("cy", currentPoint.y);
  const decode = smoothstep(0.25, 0.7, local(0));
  scene.decode.style.setProperty("--ap-decode", decode);
  decodeFrame(content.intro[1][0], decode).forEach(({ char, coloured }, i) => {
    scene.decodeLetters[i].textContent = char;
    scene.decodeLetters[i].dataset.coloured = String(coloured);
  });
  const chartT = local(2);
  scene.bars.forEach((bar, i) => {
    const value =
      i < 3
        ? content.example.values[i]
        : lerp(
            i === 3 ? 65 : 55,
            content.example.values[i],
            smoothstep(0.55, 0.8, chartT),
          );
    const h = value * smoothstep(0.25, 0.5, chartT);
    bar.setAttribute("height", h);
    bar.setAttribute("y", 115 - h);
    bar.style.fill =
      i > 2 && chartT > 0.55 ? "var(--ap-accent)" : "var(--ap-line-strong)";
  });
  const flapText = scramble(
    content.final.title,
    smoothstep(0.2, 0.6, local(7)),
    42,
  );
  scene.flaps.forEach((flap, i) => {
    flap.textContent = flapText[i];
  });
  return {
    ...spark,
    x: point.x,
    y: point.y,
    screenY: (point.y - frame.camY) / layout.V,
  };
}
