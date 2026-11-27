import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { GLOBE_STAND, getGlobeStandGeometry } from '../apps/web/src/features/public-website/lib/globeStandGeometry.js';

test('stand calibration matches the shipped PNG dimensions', () => {
  const png = readFileSync(new URL('../apps/web/public/globe-stand.png', import.meta.url));
  assert.equal(png.readUInt32BE(16), GLOBE_STAND.imageSize);
  assert.equal(png.readUInt32BE(20), GLOBE_STAND.imageSize);
});

test('both fixed-axis poles contact the stand bearings with only intentional overlap', () => {
  const { center, radius, axisTilt } = getGlobeStandGeometry();
  const radiusToContact = radius - GLOBE_STAND.bearingOverlap;
  for (const [sign, bearing] of [[-1, GLOBE_STAND.upperBearing], [1, GLOBE_STAND.lowerBearing]]) {
    const pole = {
      x: center.x + sign * Math.sin(axisTilt) * radiusToContact,
      y: center.y + sign * Math.cos(axisTilt) * radiusToContact,
    };
    assert.ok(Math.hypot(pole.x - bearing.x, pole.y - bearing.y) < 0.000001);
  }
});

test('orthographic sphere and artwork stay aligned at responsive and expanded scales', () => {
  const { canvasStyle, radius } = getGlobeStandGeometry();
  for (const height of [152, 180, 200, 200 * 1.12]) {
    const scale = height / GLOBE_STAND.crop.height;
    const width = GLOBE_STAND.crop.width * scale;
    const canvasWidth = parseFloat(canvasStyle.width) / 100 * width;
    const canvasHeight = parseFloat(canvasStyle.height) / 100 * height;
    assert.ok(Math.abs(canvasWidth - canvasHeight) < 0.000001);
    const renderedDiameter = canvasWidth * GLOBE_STAND.sphereRadius / GLOBE_STAND.cameraHalfSpan;
    assert.ok(Math.abs(renderedDiameter - radius * 2 * scale) < 0.000001);
  }
});
