import assert from "node:assert/strict";
import { test } from "node:test";
import {
  getFrame,
  segments,
  TOTAL_BUDGET,
  scrollBudget,
} from "../apps/web/src/features/public-website/pages/home/about-path/timeline.js";
import {
  buildLayout,
  sparkAt,
} from "../apps/web/src/features/public-website/pages/home/about-path/geometry.js";
import {
  scramble,
  decodeFrame,
} from "../apps/web/src/features/public-website/pages/home/about-path/scramble.js";
import { READING_BEAT } from "../apps/web/src/features/public-website/pages/home/about-path/reading-beat.js";
import { getTrackProgress } from "../apps/web/src/features/public-website/pages/home/about-path/branch-progress.js";

test("KCF branches cannot light before the central signal reaches their junction", () => {
  for (const [width, height] of [
    [1440, 900],
    [1024, 768],
    [390, 844],
  ]) {
    const layout = buildLayout(width, height);
    for (let index = 0; index < 4; index++) {
      const junction = layout.trackJunctions[index];
      const frame = { index: 6 };
      assert.equal(getTrackProgress(frame, layout, index, junction - 1), 0);
      assert.equal(getTrackProgress(frame, layout, index, junction), 0);
      assert.ok(getTrackProgress(frame, layout, index, junction + 1) > 0);
    }
    const start = segments
      .slice(0, 6)
      .reduce((sum, segment) => sum + segment.budget, 0);
    const frames = Array.from({ length: 101 }, (_, i) =>
      getFrame((start + (segments[6].budget * i) / 100) / TOTAL_BUDGET, layout),
    );
    for (const frame of frames) {
      const y = sparkAt(frame, layout).y;
      for (let index = 0; index < 4; index++)
        if (getTrackProgress(frame, layout, index, y) > 0)
          assert.ok(y >= layout.trackJunctions[index]);
    }
    for (const frame of frames.reverse()) {
      const y = sparkAt(frame, layout).y;
      for (let index = 0; index < 4; index++)
        if (y <= layout.trackJunctions[index])
          assert.equal(getTrackProgress(frame, layout, index, y), 0);
    }
  }
});
import {
  getBulbFrame,
  POWER_PATH,
} from "../apps/web/src/features/public-website/pages/home/about-path/illustrations/idea-bulb/bulb-model.js";

test("idea bulb receives power before its coil lights and glass glows, with reversible frames", () => {
  assert.equal(
    (POWER_PATH.match(/M/g) || []).length,
    1,
    "Current follows one continuous wire through the coil",
  );
  assert.deepEqual(getBulbFrame(0), { feed: 0, current: 0, glow: 0 });
  assert.deepEqual(getBulbFrame(0.5), { feed: 1, current: 0, glow: 0 });
  assert.deepEqual(getBulbFrame(1), { feed: 1, current: 1, glow: 1 });
  const frames = Array.from({ length: 101 }, (_, i) => getBulbFrame(i / 100));
  for (let i = 1; i < frames.length; i++) {
    for (const key of ["feed", "current", "glow"])
      assert.ok(frames[i][key] >= frames[i - 1][key]);
    if (frames[i].current > 0) assert.equal(frames[i].feed, 1);
    if (frames[i].glow > 0) assert.ok(frames[i].current > 0);
  }
  for (let i = 100; i >= 0; i--)
    assert.deepEqual(getBulbFrame(i / 100), frames[i]);
});

test("both card panels hold the camera and pulse until all headings finish underlining", () => {
  for (const index of [4, 6]) {
    const start = segments
      .slice(0, index)
      .reduce((sum, segment) => sum + segment.budget, 0);
    const budget = segments[index].budget;
    for (const [width, height] of [
      [1440, 900],
      [1280, 720],
      [1024, 768],
      [390, 844],
    ]) {
      const layout = buildLayout(width, height);
      const frames = [0.36, 0.45, 0.6, 0.69].map((t) =>
        getFrame((start + budget * t) / TOTAL_BUDGET, layout),
      );
      const anchor = frames[0];
      for (const frame of frames) {
        assert.equal(frame.readingBeat.phase, "underline");
        assert.ok(Math.abs(frame.camY - anchor.camY) < 1e-7);
        assert.ok(
          Math.abs(
            sparkAt(frame, layout).y - layout.readingBeats[index].centreY,
          ) < 1e-7,
        );
        assert.equal(frame.readingBeat.contentProgress, 0.55);
      }
      assert.ok(
        frames[0].readingBeat.underline < frames.at(-1).readingBeat.underline,
      );
      const after = getFrame(
        (start + budget * (READING_BEAT.leave + 0.05)) / TOTAL_BUDGET,
        layout,
      );
      assert.equal(after.readingBeat.underline, 1);
      assert.ok(after.camY > anchor.camY);
    }
  }
});

test("About timeline clamps, uses exact budgets and settles in hold", () => {
  assert.equal(TOTAL_BUDGET, 705);
  assert.equal(
    segments.reduce((sum, segment) => sum + segment.budget, 0),
    TOTAL_BUDGET,
  );
  assert.equal(scrollBudget(900, true), scrollBudget(900) * 0.85);
  assert.equal(getFrame(-1).segmentId, "s00-intro");
  assert.equal(getFrame(0).t, 0);
  assert.equal(getFrame(2).segmentId, "hold");
  assert.equal(getFrame(1).camY, 8);
});

test("About timeline path and camera are continuous, monotonic and reversible", () => {
  // Cubic easing has maximum slope 3; the shortest arrival uses 40% of stop 0.
  // Scale the sampled-frame bound with scroll budget rather than assuming a fixed total.
  const maxDelta =
    (3 * TOTAL_BUDGET) / (1000 * segments[0].budget * 0.4) + 1e-8;
  let previous = getFrame(0);
  const frames = [];
  for (let i = 0; i <= 1000; i++) {
    const frame = getFrame(i / 1000);
    for (const key of ["camY", "pathProgressA", "pathProgressB", "snap"]) {
      assert.ok(frame[key] >= previous[key], `${key} reversed at ${i}`);
      assert.ok(frame[key] - previous[key] < maxDelta, `${key} jumped at ${i}`);
    }
    previous = frame;
    frames.push(frame);
  }
  for (let i = 1000; i >= 0; i--)
    assert.deepEqual(getFrame(i / 1000), frames[i]);
  let elapsed = 0;
  for (const segment of segments) {
    elapsed += segment.budget;
    const p = elapsed / TOTAL_BUDGET;
    const before = getFrame(p - 1e-8),
      after = getFrame(p + 1e-8);
    for (const key of ["camY", "pathProgressA", "pathProgressB", "snap"])
      assert.ok(
        Math.abs(after[key] - before[key]) < 1e-4,
        `${key} discontinuous at ${segment.id}`,
      );
  }
});

test("About geometry stays finite and keeps its spark within the camera at each breakpoint", () => {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
    [1280, 720],
    [1920, 1080],
    [768, 1024],
    [360, 640],
  ]) {
    const layout = buildLayout(width, height);
    assert.equal(layout.branches.length, 4);
    assert.equal(layout.tracks.length, 4);
    assert.ok(layout.ring.radius > 0);
    assert.ok(!JSON.stringify(layout).includes("NaN"));
    const exampleFrame = getFrame((130 + 70 * 0.8) / TOTAL_BUDGET, layout);
    assert.ok(
      layout.stops[2].y - exampleFrame.camY >= 0,
      `Example heading overshot its navbar margin at ${width}×${height}`,
    );
    let last = 0;
    for (let i = 0; i <= 1000; i++) {
      const frame = getFrame(i / 1000, layout);
      assert.ok(Number.isFinite(frame.camY));
      assert.ok(frame.camY >= last);
      if (i % 20 === 0) {
        const spark = sparkAt(frame, layout);
        assert.ok(
          spark.screenY >= 0.2 && spark.screenY <= 0.8,
          `${width} p=${i / 1000}: ${spark.screenY}`,
        );
      }
      last = frame.camY;
    }
  }
});

test("scramble resolves deterministically, including reverse playback", () => {
  for (const text of ["consulting", "Start of yours"]) {
    for (const t of [0, 0.2, 0.5, 0.9, 1])
      assert.equal(scramble(text, t, 42), scramble(text, t, 42));
    assert.equal(scramble(text, 1), text);
    assert.notEqual(scramble(text, 0), text);
  }
});

test("intro decode increases red coverage with deterministic shifting positions", () => {
  const word = "consulting";
  let count = 0;
  for (let i = 0; i <= 100; i++) {
    const frame = decodeFrame(word, i / 100);
    assert.deepEqual(frame, decodeFrame(word, i / 100));
    const next = frame.filter((letter) => letter.coloured).length;
    assert.ok(next >= count);
    count = next;
  }
  assert.equal(
    decodeFrame(word, 0).filter((letter) => letter.coloured).length,
    4,
  );
  assert.notDeepEqual(
    decodeFrame(word, 0.05).map((letter) => letter.coloured),
    decodeFrame(word, 0.1).map((letter) => letter.coloured),
  );
  assert.equal(
    decodeFrame(word, 1)
      .map((letter) => letter.char)
      .join(""),
    word,
  );
  assert.equal(count, word.length);
});
