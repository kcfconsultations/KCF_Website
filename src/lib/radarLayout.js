import { GLOBE_STAND, getGlobeStandGeometry } from './globeStandGeometry.js';

export const RADAR_LAYOUT = {
  ringBInset: 16,
  thirdRingInset: 40,
  letterHeightRatio: 0.27,
  letterWidthRatio: 0.20,
  letterGapRatio: 0.015,
  rowTopRatio: 0.24,
  centerDuration: 560,
  expandDuration: 1100,
  motionEasing: 'cubic-bezier(0.42, 0, 0.58, 1)',
};

/** All positions share ring A's coordinate space; B and the third ring are inset by 16px and 40px. */
export function getRadarLayout(diameter) {
  const geometry = getGlobeStandGeometry();
  const letterHeight = diameter * RADAR_LAYOUT.letterHeightRatio;
  const letterWidth = diameter * RADAR_LAYOUT.letterWidthRatio;
  const gap = diameter * RADAR_LAYOUT.letterGapRatio;
  // Match the visible C band to K/F, not the padded artwork or its hardware.
  const artScale = letterHeight / (GLOBE_STAND.bandBounds.bottom - GLOBE_STAND.bandBounds.top);
  const standWidth = GLOBE_STAND.crop.width * artScale;
  const standHeight = GLOBE_STAND.crop.height * artScale;
  const standOffsetY = (GLOBE_STAND.crop.y - GLOBE_STAND.bandBounds.top) * artScale;
  const rowWidth = 2 * letterWidth + standWidth + 2 * gap;
  const rowLeft = (diameter - rowWidth) / 2;
  const rowTop = diameter * RADAR_LAYOUT.rowTopRatio;
  const standLeft = rowLeft + letterWidth + gap;
  const globeCenter = {
    x: standLeft + (geometry.center.x - GLOBE_STAND.crop.x) * artScale,
    y: rowTop + (geometry.center.y - GLOBE_STAND.bandBounds.top) * artScale,
  };
  const globeDiameter = geometry.radius * 2 * artScale;
  const cameraRatio = GLOBE_STAND.cameraHalfSpan / GLOBE_STAND.sphereRadius;
  // The third circle is inset 40px on both sides of ring A.
  const expandedDiameter = diameter - 2 * RADAR_LAYOUT.thirdRingInset;
  const collapsedCanvasSize = globeDiameter * cameraRatio;
  const expandedCanvasSize = expandedDiameter * cameraRatio;

  return {
    letterHeight, letterWidth, gap, standWidth, standHeight, standOffsetY, rowWidth, rowLeft, rowTop,
    globeCenter,
    collapsedCanvasSize,
    expandedCanvasSize,
    expansionScale: expandedCanvasSize / collapsedCanvasSize,
    expandedDiameter,
    ringADiameter: diameter,
    ringBDiameter: diameter - 2 * RADAR_LAYOUT.ringBInset,
    thirdRingDiameter: diameter - 2 * RADAR_LAYOUT.thirdRingInset,
  };
}
