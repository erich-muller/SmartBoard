import type { InstrumentsState, Point } from '../model/types';

/**
 * Snaps a drawing point (in page coordinates) to active geometric instruments
 * (Ruler straight edges, Protractor circular arc / baseline).
 */
export function snapToInstruments(point: Point, instruments: InstrumentsState): Point {
  const { ruler, protractor } = instruments;

  // 1. Check Ruler Snap
  if (ruler.active) {
    const rx = point.x - ruler.x;
    const ry = point.y - ruler.y;
    const rad = (-ruler.rotation * Math.PI) / 180;
    // Rotate into ruler local space where top edge is y=0, bottom edge is y=70, from x=0 to x=length
    const localX = rx * Math.cos(rad) - ry * Math.sin(rad);
    const localY = rx * Math.sin(rad) + ry * Math.cos(rad);

    if (localX >= -10 && localX <= ruler.length + 10) {
      const clampedX = Math.max(0, Math.min(ruler.length, localX));
      // Snap to top edge (y = 0)
      if (Math.abs(localY) < 18) {
        const radBack = (ruler.rotation * Math.PI) / 180;
        return {
          x: +(ruler.x + clampedX * Math.cos(radBack) - 0 * Math.sin(radBack)).toFixed(2),
          y: +(ruler.y + clampedX * Math.sin(radBack) + 0 * Math.cos(radBack)).toFixed(2),
        };
      }
      // Snap to bottom edge (y = 70)
      if (Math.abs(localY - 70) < 18) {
        const radBack = (ruler.rotation * Math.PI) / 180;
        return {
          x: +(ruler.x + clampedX * Math.cos(radBack) - 70 * Math.sin(radBack)).toFixed(2),
          y: +(ruler.y + clampedX * Math.sin(radBack) + 70 * Math.cos(radBack)).toFixed(2),
        };
      }
    }
  }

  // 2. Check Protractor Snap
  if (protractor.active) {
    // Protractor center origin in page coords
    const originX = protractor.x + protractor.radius;
    const originY = protractor.y + protractor.radius;
    const px = point.x - originX;
    const py = point.y - originY;
    const rad = (-protractor.rotation * Math.PI) / 180;

    // Rotate into protractor local space (arc is y <= 0, r = radius)
    const localX = px * Math.cos(rad) - py * Math.sin(rad);
    const localY = px * Math.sin(rad) + py * Math.cos(rad);

    const dist = Math.hypot(localX, localY);
    // Baseline snap (localY ≈ 0, |localX| <= radius)
    if (Math.abs(localY) < 16 && Math.abs(localX) <= protractor.radius + 10) {
      const clampedX = Math.max(-protractor.radius, Math.min(protractor.radius, localX));
      const radBack = (protractor.rotation * Math.PI) / 180;
      return {
        x: +(originX + clampedX * Math.cos(radBack)).toFixed(2),
        y: +(originY + clampedX * Math.sin(radBack)).toFixed(2),
      };
    }

    // Arc snap (upper semicircle: localY <= 10, dist ≈ radius)
    if (localY <= 10 && Math.abs(dist - protractor.radius) < 22 && dist > 10) {
      const angle = Math.atan2(localY, localX);
      const snappedLocalX = protractor.radius * Math.cos(angle);
      const snappedLocalY = protractor.radius * Math.sin(angle);
      const radBack = (protractor.rotation * Math.PI) / 180;
      return {
        x: +(originX + snappedLocalX * Math.cos(radBack) - snappedLocalY * Math.sin(radBack)).toFixed(2),
        y: +(originY + snappedLocalX * Math.sin(radBack) + snappedLocalY * Math.cos(radBack)).toFixed(2),
      };
    }
  }

  return point;
}
