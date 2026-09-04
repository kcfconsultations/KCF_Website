// Coordinates measured on public/globe-stand.png (1254 × 1254).
// Keep the image, bearing contacts, camera framing and axis in one coordinate system.
export const GLOBE_STAND = {
  imageSize: 1254,
  crop: { x: 170, y: 8, width: 880, height: 1150 },
  // Outer edge of the main C band, excluding the knob, bracket and bottom axle.
  bandBounds: { top: 190, bottom: 1110 },
  upperBearing: { x: 678, y: 401 },
  lowerBearing: { x: 720, y: 925 },
  bearingOverlap: 3,
  sphereRadius: 0.9,
  cameraHalfSpan: 1.04,
};

export function getGlobeStandGeometry() {
  const { upperBearing, lowerBearing, bearingOverlap, sphereRadius, cameraHalfSpan, crop, imageSize } = GLOBE_STAND;
  const dx = lowerBearing.x - upperBearing.x;
  const dy = lowerBearing.y - upperBearing.y;
  const center = { x: (upperBearing.x + lowerBearing.x) / 2, y: (upperBearing.y + lowerBearing.y) / 2 };
  const radius = Math.hypot(dx, dy) / 2 + bearingOverlap;
  const canvasSize = radius * 2 * cameraHalfSpan / sphereRadius;

  return {
    center,
    radius,
    axisTilt: Math.atan2(dx, dy),
    imageStyle: {
      width: `${imageSize / crop.width * 100}%`,
      height: `${imageSize / crop.height * 100}%`,
      left: `${-crop.x / crop.width * 100}%`,
      top: `${-crop.y / crop.height * 100}%`,
      maxWidth: 'none',
    },
    canvasStyle: {
      width: `${canvasSize / crop.width * 100}%`,
      height: `${canvasSize / crop.height * 100}%`,
      left: `${(center.x - canvasSize / 2 - crop.x) / crop.width * 100}%`,
      top: `${(center.y - canvasSize / 2 - crop.y) / crop.height * 100}%`,
    },
  };
}
