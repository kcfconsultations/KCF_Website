import { clamp, lerp, travel } from "./timeline.js";
import { BULB_VIEWBOX } from "./illustrations/idea-bulb/bulb-model.js";

// Pure geometry. Optional measured heights keep real copy/font wrapping authoritative.
export function buildLayout(width, height, breakpoint, measurements = {}) {
  const W = Math.min(width, 1200);
  const V = Math.max(240, height - (measurements.nav || 80));
  const mobile = breakpoint === "mobile" || width < 768;
  const narrow = width < 1024;
  const railX = narrow ? (mobile ? 28 : W * 0.12) : W * 0.5;
  const heights =
    measurements.heights ||
    (narrow
      ? [260, 490, 540, 940, 460, mobile ? 680 : 1080, mobile ? 300 : 520]
      : [190, 440, 510, 580, 280, 450, 400]);
  const minima = [!mobile ? 0.9 : 0.65, 1.5, 2.4, 3.4, 5.35, 6, 7.3];
  const stops = [];
  for (let i = 0; i < 7; i++) {
    const y = i
      ? Math.max(
          minima[i] * V,
          stops[i - 1].y +
            stops[i - 1].height +
            V * (i === 3 ? 0.6 : mobile && i === 6 ? 0.24 : 0.42),
        )
      : minima[0] * V;
    const x =
      mobile && i === 6
        ? 24
        : narrow
          ? mobile
            ? 56
            : W * 0.2
          : i === 1
            ? W * 0.57
            : i === 0 || i === 2 || i === 4
              ? W * 0.05
              : W * 0.06;
    stops.push({
      x,
      y,
      height: heights[i],
      width:
        mobile && i === 6
          ? W - 48
          : narrow
            ? W - x - 16
            : [0, 2, 4].includes(i)
              ? W * 0.39
              : i === 1
                ? W * 0.38
                : W * 0.88,
    });
  }
  const origin = { x: railX, y: V * 0.42 };
  const nodes = [
    origin,
    { x: narrow ? railX : W * 0.5, y: stops[0].y + heights[0] * 0.5 },
    { x: narrow ? railX : W * 0.53, y: stops[1].y + heights[1] * 0.5 },
    {
      x: narrow ? railX : W * 0.47,
      y: stops[2].y + Math.min(heights[2] * 0.5, V * 0.55),
    },
    { x: railX, y: stops[3].y - V * 0.15 },
    { x: railX, y: stops[3].y + heights[3] + 20 },
    { x: railX, y: stops[4].y + heights[4] * 0.5 },
    { x: railX, y: stops[5].y + heights[5] + 20 },
    {
      x: narrow ? W * 0.5 : railX,
      y: stops[6].y + (mobile ? Math.min(115, V * 0.16) : Math.min(140, V * 0.22)),
    },
  ];
  const focusY = nodes.map((node) => node.y);
  // Stop on the complete example, rather than overshooting towards its chart.
  // Taller content starts below the fixed navbar and continues through the exit.
  focusY[3] = stops[2].y + (heights[2] <= V ? heights[2] * 0.5 : V * 0.5 - 24);
  // Final camera centres the complete composition, rather than the decorative ring.
  focusY[8] = Math.max(nodes[8].y, stops[6].y + heights[6] * 0.5);
  const H = Math.max(V * 8.35, stops[6].y + heights[6] + V * 0.25);
  const radius = mobile
    ? Math.min(V * 0.17, W * 0.34)
    : Math.min(V * (narrow ? 0.14 : 0.2), W * 0.16);
  const cardPads = (stopIndex, count) =>
    Array.from({ length: count }, (_, i) => {
      const measured = measurements.cards?.[stopIndex]?.[i];
      if (measured)
        return {
          x: stops[stopIndex].x + measured.x,
          y: stops[stopIndex].y + measured.y,
        };
      const stop = stops[stopIndex];
      const columns = narrow ? 1 : stopIndex === 5 && width >= 1200 ? 4 : 2;
      const topOffset = mobile && stopIndex === 5 ? 80 : 120;
      const rowStep = mobile && stopIndex === 5 ? 145 : narrow ? 230 : 200;
      return {
        x: stop.x + stop.width * (((i % columns) + 0.5) / columns),
        y: stop.y + topOffset + Math.floor(i / columns) * rowStep,
      };
    });
  const methodPads = cardPads(3, 4);
  const readingBeats = Object.fromEntries(
    [
      [4, 3],
      [6, 5],
    ].map(([index, stopIndex]) => {
      const methodSpan =
        measurements.cards?.[3]?.at(-1)
          ? measurements.cards[3].at(-1).y +
            measurements.cards[3].at(-1).height
          : heights[3] * 0.75;
      const span = mobile && stopIndex === 3 ? methodSpan : heights[stopIndex];
      const focusOffset = mobile
        ? Math.min(
            stopIndex === 3 ? span * 0.5 - 12 : span * 0.5,
            V * 0.5 - 16,
          )
        : Math.min(heights[stopIndex] * 0.5, V * 0.5 - 20);
      const centre = measurements.readingCentres?.[index] || {
        y: 120 + (span - 160) * 0.5,
      };
      const centreY = stops[stopIndex].y + centre.y;
      return [
        index,
        {
          focusY: stops[stopIndex].y + focusOffset,
          centreY,
          pivot: clamp(
            (centreY - nodes[index].y) / (nodes[index + 1].y - nodes[index].y),
          ),
        },
      ];
    }),
  );
  const pillarPads = cardPads(5, 4);
  const branches = methodPads.map((pad) =>
    chamfer(
      narrow
        ? [{ x: railX, y: pad.y - 12 }, { x: pad.x - 12, y: pad.y - 12 }, pad]
        : [nodes[4], { x: pad.x, y: nodes[4].y }, pad],
    ),
  );
  const merges = methodPads.map((pad) =>
    chamfer([pad, { x: pad.x, y: nodes[5].y }, nodes[5]]),
  );
  const kcfSplit = { x: railX, y: stops[5].y - 32 };
  const trackJunctions = pillarPads.map((pad) =>
    narrow ? pad.y - 12 : kcfSplit.y,
  );
  const tracks = pillarPads.map((pad) =>
    chamfer(
      narrow
        ? [{ x: railX, y: pad.y - 12 }, { x: pad.x - 12, y: pad.y - 12 }, pad]
        : [kcfSplit, { x: pad.x, y: kcfSplit.y }, pad],
    ),
  );
  const ring = { ...nodes[8], radius };
  const converges = mobile
    ? []
    : pillarPads.map((pad, i) => {
        const angle = ((225 + i * 30) * Math.PI) / 180;
        const target = {
          x: ring.x + Math.cos(angle) * radius,
          y: ring.y + Math.sin(angle) * radius,
        };
        return chamfer([
          pad,
          { x: pad.x, y: nodes[7].y },
          { x: target.x, y: nodes[7].y },
          target,
        ]);
      });
  const phaseA = `M${origin.x},${origin.y} ${nodes
    .slice(1, 4)
    .map(
      (node, i) =>
        `C${nodes[i].x + W * 0.06},${lerp(nodes[i].y, node.y, 0.4)} ${node.x - W * 0.06},${lerp(nodes[i].y, node.y, 0.65)} ${node.x},${node.y}`,
    )
    .join(" ")}`;
  const circuit = nodes
    .slice(3)
    .map((point, i, points) =>
      i
        ? chamfer([
            points[i - 1],
            { x: point.x, y: points[i - 1].y },
            point,
          ]).replace(/^M[^L]+/, "")
        : `M${point.x},${point.y}`,
    )
    .join(" ");
  const problems = Array.from({ length: 3 }, (_, i) => {
    const measured = measurements.problems?.[i];
    return measured
      ? { x: stops[1].x + measured.x, y: stops[1].y + measured.y }
      : {
          x: narrow ? stops[1].x : W * 0.05 + 220,
          y: stops[1].y + heights[1] * 0.5 + (i - 1) * 64,
        };
  });
  const slot = measurements.bulbSlot;
  const bulbHeight = narrow
    ? slot?.height || Math.min(347, (stops[4].width * 4) / 3)
    : Math.min(450, V * 0.6);
  const bulb = {
    width: (bulbHeight * BULB_VIEWBOX.width) / BULB_VIEWBOX.height,
    height: bulbHeight,
    x: narrow
      ? stops[4].x + (slot?.x ?? (stops[4].width - bulbHeight * 0.75) / 2)
      : W * 0.65,
    y: narrow
      ? stops[4].y + (slot?.y ?? heights[4] - bulbHeight)
      : stops[4].y + (heights[4] - bulbHeight) / 2,
  };
  const scale = bulbHeight / BULB_VIEWBOX.height;
  const terminal = { x: bulb.x + 150 * scale, y: bulb.y + 30 * scale };
  bulb.feed = chamfer([
    nodes[6],
    { x: railX + 24, y: nodes[6].y },
    { x: railX + 24, y: bulb.y + 18 * scale },
    { x: terminal.x, y: bulb.y + 18 * scale },
    terminal,
  ]);
  return {
    W,
    V,
    H,
    mobile,
    narrow,
    stops,
    nodes,
    focusY,
    phaseA,
    circuit,
    branches,
    merges,
    tracks,
    trackJunctions,
    converges,
    ring,
    methodPads,
    readingBeats,
    pillarPads,
    problems,
    bulb,
  };
}

// Orthogonal routes with 12px 45-degree corner chamfers, including short legs.
export function chamfer(points) {
  const clean = points.filter(
    (point, i) =>
      !i || point.x !== points[i - 1].x || point.y !== points[i - 1].y,
  );
  let d = `M${clean[0].x},${clean[0].y}`;
  for (let i = 1; i < clean.length - 1; i++) {
    const a = clean[i - 1],
      b = clean[i],
      c = clean[i + 1];
    const ab = Math.hypot(b.x - a.x, b.y - a.y),
      bc = Math.hypot(c.x - b.x, c.y - b.y);
    const cut = Math.min(12, ab / 2, bc / 2);
    d += `L${b.x + ((a.x - b.x) * cut) / ab},${b.y + ((a.y - b.y) * cut) / ab}L${b.x + ((c.x - b.x) * cut) / bc},${b.y + ((c.y - b.y) * cut) / bc}`;
  }
  const end = clean[clean.length - 1];
  return `${d}L${end.x},${end.y}`;
}

export function sparkAt(frame, layout) {
  const index = Math.min(frame.index, 7);
  const t = frame.index === 8 ? 1 : frame.index + 1 - index > 1 ? 1 : frame.t;
  const u = frame.readingBeat?.travelProgress ?? travel(index, t);
  const a = layout.nodes[index],
    b = layout.nodes[index + 1];
  return {
    x: lerp(a.x, b.x, u),
    y: lerp(a.y, b.y, u),
    screenY: clamp((lerp(a.y, b.y, u) - frame.camY) / layout.V, -10, 10),
  };
}
