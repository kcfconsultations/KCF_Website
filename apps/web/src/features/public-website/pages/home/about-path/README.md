# About Path

Modular home About journey. Local copy lives in `content.js`; `stops/` owns
semantic markup, using shared `TitleUnderline` under `"Consulting, decoded."`,
`"So… what is consulting?"`, and `"How a consultant thinks"`. The section retains
`#about-section` for Meet KCF.

SSR, initial hydration and reduced motion render the full document in static mode. The
final stop renders only the Meet the team link using Navbar's enabled-page filter.

## Rollback

In `../HomePage.jsx`, restore the AboutSection import and replace AboutPath with
`<AboutSection onOpenJoin={onOpenJoin} />`, restoring `onOpenJoin` to HomePage's
props destructuring. AboutSection, AboutCharterWindow and
AboutMachineWindow remain intact and unmounted for this purpose.

Consult copy requires club confirmation before launch (see VERIFY in content.js).

## Implementation and tuning

- `timeline.js`: pure nine-segment timeline, 705vh desktop scroll budget (×0.85
  below 768px), entry helpers and arrival/reading holds. No timers drive content.
- `geometry.js`: pure responsive world/rail coordinates, 45° chamfers, four
  branches/merges, four pillar tracks and a final ring. Actual copy heights and
  card pads are measured at layout changes to avoid overlap with wrapped text.
  Problem-box lines connect to the measured centre of the box edge, without
  separate source dots. Problem labels keep their capsule shape at 17px with
  10×17px padding. In the basics caption, "Basically," stays muted and
  "doctors for businesses." uses cardinal red.
- `PathLayer.jsx`: decorative SVG only; unpowered/powered traces, dotted
  constellation, pads, vias, stars, synapses, bulb feed, pulses and ring.
- `illustrations/idea-bulb/`: inverted sketch bulb in the Who it's for stop,
  matching Connect's pale desk-outline style. `bulb-model.js` supplies the
  continuous tungsten-coil path and pure feed/current/glow timing; `IdeaBulb.jsx`
  renders the screw cap, glass sketch/reflections and winding; its CSS gives the
  glass edge a prominent cardinal-red halo and drop-shadow glow when powered.
  The old nine input traces/J1–J9 label are removed.
  Desktop places it to the right, narrow screens reserve a measured slot below
  copy/tags, and static mode displays the completed illustration. The current
  follows cached path samples, reversing with scroll; no timer or dependency.
- `useScrubEngine.js`: passive scroll, one animation frame, layout measurement,
  live motion preference handling, focus navigation and complete cleanup.
- `paintScene.js`: cached SVG samples plus imperative DOM/SVG writes. No SVG
  geometry reads or React state updates in the scroll painting pass.
- `scramble.js`: deterministic seeded character resolution, shared by intro
  decoding and final split-flap tiles.
- `reading-beat.js`: shared arrive/underline/depart phases for Method and How we
  do it. Camera/pulse hold between 35–70% of each segment while all four headings
  underline. Each card panel adds 50vh to its original budget. Actual card-row
  measurements support four-column, 2×2 and stacked layouts; `progress.js` owns
  the shared interpolation helpers.
- `branch-progress.js`: Step 03 track power starts only when the central signal
  reaches the actual split/tap Y. Strokes and branch pulses share this progress;
  desktop branches fire together, while stacked taps wait for their own junction.
- The intro decode reserves wide, in-flow glyph cells and contracts them to
  cached real-letter widths with progress, moving the following text without
  overlap. Red coverage rises from 40% to 100%, with seeded positions changing
  each bucket. Only this word replaces its underline with accent-coloured text.
  This requested contraction is an exception to transform-only frame styling.
- `about-path.css`: scoped ap- styling and the static dotted/solid rail.

On desktop the narrative alternates around the path; method cards use 2×2 and
pillars use four columns above 1200px. At 1024–1199px pillars use 2×2; tablet and
mobile use stacked cards with short taps from the left rail. Small height-only
resize events (<120px) do not rebuild the world. The engine measures the fixed
navbar, with an 80px fallback.
The canteen example settles on the complete block's centre; if it exceeds the
available height, its heading retains a 24px margin below the navbar instead of
the camera overshooting towards the chart.
Its chart is titled "Campus canteen" without a visible hypothetical caption.
"They find out." uses a cardinal-red text sweep driven by the same local `--t`
that previously drew its underline. In Who it's for, `"Every branch fits"` renders
in solid cardinal red without an underline (`ap-accent-text`), followed by plain
`" on this path."`. Other narrator underlines stay unchanged.
The shared reading beat centres each complete Method / How we do it panel when it
fits the stage, and anchors the pulse in the measured gap between the card rows.
On mobile (`< 768px`), Method centres on its heading and four cards (excluding
the trailing skills chips/caption) with a minimum 16px navbar margin so the
heading stays visible, and How we do it scales card spacing with `svh` so its
heading and four cards fill the mobile viewport cleanly without affecting
tablet or laptop layouts.
Only after the four underlines finish does the camera/pulse depart and the merge
or convergence traces continue. The beat reverses exactly with scroll. Narrow screens keep the
readable stacked layout and pan through it before/after the centre hold. On mobile
(`< 768px`), the final segment routes the single main trace from the left rail across
to the centred final ring (omitting stacked card convergence bars), tracks the spark and
its tail along that circuit path via arc-length interpolation, and centres the final
split-flap heading, copy, and link inside the larger ring.

Focus entering the final links reveals the completed final frame, keeping links
visible while tabbing. Static mode exposes all copy in DOM order, with no canvas,
path, scrambling or pinning. Changing reduced-motion preference cleans up
imperative positions and restores the static chart/text immediately.

The shared ember canvas keeps its original 65/interactive/full-intensity defaults;
this section uses 28 noninteractive embers (16 on mobile), intensity 0.6. Canvas
work pauses offscreen and after the snap. If scene painting exceeds 8ms, the SVG
switches from individual constellation dots to the cheaper dotted-mask fallback.

## Debugging

Run the dev site at `/?apdebug=1`. The HUD reports progress, segment, local t,
camera, signal screen-Y and scene painting cost. It warns outside 20–80% screen-Y.
`import.meta.env.DEV` gates the HUD; production does not render it.

Pure timeline/geometry/scramble tests: `node --import tsx --test tests/about-path.test.js`.
SSR/content/CTA contracts: `tests/dom-contract.test.js`.
