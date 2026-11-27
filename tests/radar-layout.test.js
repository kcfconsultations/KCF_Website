import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getRadarLayout } from '../apps/web/src/features/public-website/lib/radarLayout.js';
import { GLOBE_STAND, getGlobeStandGeometry } from '../apps/web/src/features/public-website/lib/globeStandGeometry.js';

test('the complete letter row stays inside ring B at every breakpoint', () => {
  for (const diameter of [280, 340, 370]) {
    const layout = getRadarLayout(diameter);
    for (const x of [layout.rowLeft, layout.rowLeft + layout.rowWidth]) {
      for (const y of [layout.rowTop, layout.rowTop + layout.letterHeight]) {
        assert.ok(Math.hypot(x - diameter / 2, y - diameter / 2) < layout.ringBDiameter / 2);
      }
    }
  }
});

test('isolated globe ends exactly on the third background circle', () => {
  for (const diameter of [280, 340, 370]) {
    const layout = getRadarLayout(diameter);
    assert.equal(layout.expandedDiameter, layout.thirdRingDiameter);
    assert.equal(layout.expandedDiameter, diameter - 80);
    const projectedDiameter = layout.expandedCanvasSize * GLOBE_STAND.sphereRadius / GLOBE_STAND.cameraHalfSpan;
    assert.ok(Math.abs(projectedDiameter - layout.expandedDiameter) < 0.000001);
  }
});

test('collapsed globe remains registered to its stand when lifted into the shared ring layer', () => {
  const geometry = getGlobeStandGeometry();
  for (const diameter of [280, 340, 370]) {
    const layout = getRadarLayout(diameter);
    const scale = layout.standHeight / GLOBE_STAND.crop.height;
    const standLeft = layout.rowLeft + layout.letterWidth + layout.gap;
    assert.equal(layout.globeCenter.x, standLeft + (geometry.center.x - GLOBE_STAND.crop.x) * scale);
    assert.ok(Math.abs(layout.globeCenter.y - (layout.rowTop + layout.standOffsetY + (geometry.center.y - GLOBE_STAND.crop.y) * scale)) < 0.000001);
    assert.ok(Math.abs(layout.collapsedCanvasSize * GLOBE_STAND.sphereRadius / GLOBE_STAND.cameraHalfSpan - 2 * geometry.radius * scale) < 0.000001);
  }
});

test('main C band aligns with K/F at both edges while hardware protrudes naturally', () => {
  for (const diameter of [280, 340, 370]) {
    const layout = getRadarLayout(diameter);
    const scale = layout.standHeight / GLOBE_STAND.crop.height;
    const imageTop = layout.rowTop + layout.standOffsetY - GLOBE_STAND.crop.y * scale;
    assert.ok(Math.abs(imageTop + GLOBE_STAND.bandBounds.top * scale - layout.rowTop) < 0.000001);
    assert.ok(Math.abs(imageTop + GLOBE_STAND.bandBounds.bottom * scale - (layout.rowTop + layout.letterHeight)) < 0.000001);
    assert.ok(layout.standOffsetY < 0);
    assert.ok(layout.standHeight > layout.letterHeight);
  }
});
