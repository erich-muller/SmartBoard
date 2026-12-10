import type { Point } from '../../../model/types';
import { RULER_H, type InstrumentsState } from './store';

export type InstrumentLockType =
  | 'ruler-top'
  | 'ruler-bottom'
  | 'protractor-arc'
  | 'protractor-baseline'
  | null;

let activeLock: InstrumentLockType = null;

export function resetInstrumentLock(): void {
  activeLock = null;
}

export function getActiveInstrumentLock(): InstrumentLockType {
  return activeLock;
}

/**
 * Snaps a drawing point (in page coordinates) to active geometric instruments
 * (Ruler straight edges, Protractor circular arc / baseline).
 * 
 * When a stroke starts snapping to a tool edge or enters a tool body, it locks onto
 * that guide and constrains the entire stroke along the tool path, preventing the pen
 * from ever penetrating under the tool body.
 */
export function snapToInstruments(point: Point, instruments: InstrumentsState): Point {
  const { ruler, protractor } = instruments;

  // If already locked to an edge, keep strictly projecting to that edge
  if (activeLock === 'ruler-top' && ruler.active) {
    const rad = (-ruler.rotation * Math.PI) / 180;
    const rx = point.x - ruler.x;
    const ry = point.y - ruler.y;
    const localX = rx * Math.cos(rad) - ry * Math.sin(rad);
    const clampedX = Math.max(0, Math.min(ruler.length, localX));
    const radBack = (ruler.rotation * Math.PI) / 180;
    return {
      x: +(ruler.x + clampedX * Math.cos(radBack)).toFixed(2),
      y: +(ruler.y + clampedX * Math.sin(radBack)).toFixed(2),
    };
  }

  if (activeLock === 'ruler-bottom' && ruler.active) {
    const rad = (-ruler.rotation * Math.PI) / 180;
    const rx = point.x - ruler.x;
    const ry = point.y - ruler.y;
    const localX = rx * Math.cos(rad) - ry * Math.sin(rad);
    const clampedX = Math.max(0, Math.min(ruler.length, localX));
    const radBack = (ruler.rotation * Math.PI) / 180;
    return {
      x: +(ruler.x + clampedX * Math.cos(radBack) - RULER_H * Math.sin(radBack)).toFixed(2),
      y: +(ruler.y + clampedX * Math.sin(radBack) + RULER_H * Math.cos(radBack)).toFixed(2),
    };
  }

  if (activeLock === 'protractor-baseline' && protractor.active) {
    const originX = protractor.x + protractor.radius;
    const originY = protractor.y + protractor.radius;
    const rad = (-protractor.rotation * Math.PI) / 180;
    const px = point.x - originX;
    const py = point.y - originY;
    const localX = px * Math.cos(rad) - py * Math.sin(rad);
    const clampedX = Math.max(-protractor.radius, Math.min(protractor.radius, localX));
    const radBack = (protractor.rotation * Math.PI) / 180;
    return {
      x: +(originX + clampedX * Math.cos(radBack)).toFixed(2),
      y: +(originY + clampedX * Math.sin(radBack)).toFixed(2),
    };
  }

  if (activeLock === 'protractor-arc' && protractor.active) {
    const originX = protractor.x + protractor.radius;
    const originY = protractor.y + protractor.radius;
    const rad = (-protractor.rotation * Math.PI) / 180;
    const px = point.x - originX;
    const py = point.y - originY;
    const localX = px * Math.cos(rad) - py * Math.sin(rad);
    const localY = px * Math.sin(rad) + py * Math.cos(rad);
    const angle = Math.atan2(localY, localX);
    // Clamp to upper semicircle [-PI, 0]
    const clampedAngle = Math.max(-Math.PI, Math.min(0, angle));
    const snappedLocalX = protractor.radius * Math.cos(clampedAngle);
    const snappedLocalY = protractor.radius * Math.sin(clampedAngle);
    const radBack = (protractor.rotation * Math.PI) / 180;
    return {
      x: +(originX + snappedLocalX * Math.cos(radBack) - snappedLocalY * Math.sin(radBack)).toFixed(2),
      y: +(originY + snappedLocalX * Math.sin(radBack) + snappedLocalY * Math.cos(radBack)).toFixed(2),
    };
  }

  // Not locked yet: check for new lock or snap
  // 1. Check Ruler
  if (ruler.active) {
    const rx = point.x - ruler.x;
    const ry = point.y - ruler.y;
    const rad = (-ruler.rotation * Math.PI) / 180;
    const localX = rx * Math.cos(rad) - ry * Math.sin(rad);
    const localY = rx * Math.sin(rad) + ry * Math.cos(rad);

    if (localX >= -20 && localX <= ruler.length + 20) {
      const clampedX = Math.max(0, Math.min(ruler.length, localX));
      const radBack = (ruler.rotation * Math.PI) / 180;

      // Close to top edge (y ≈ 0)
      if (Math.abs(localY) <= 24) {
        activeLock = 'ruler-top';
        return {
          x: +(ruler.x + clampedX * Math.cos(radBack)).toFixed(2),
          y: +(ruler.y + clampedX * Math.sin(radBack)).toFixed(2),
        };
      }

      // Close to bottom edge (y ≈ RULER_H)
      if (Math.abs(localY - RULER_H) <= 24) {
        activeLock = 'ruler-bottom';
        return {
          x: +(ruler.x + clampedX * Math.cos(radBack) - RULER_H * Math.sin(radBack)).toFixed(2),
          y: +(ruler.y + clampedX * Math.sin(radBack) + RULER_H * Math.cos(radBack)).toFixed(2),
        };
      }

      // Inside ruler body: prevent drawing underneath! Force latch to nearest edge
      if (localY > 0 && localY < RULER_H) {
        if (localY <= RULER_H / 2) {
          activeLock = 'ruler-top';
          return {
            x: +(ruler.x + clampedX * Math.cos(radBack)).toFixed(2),
            y: +(ruler.y + clampedX * Math.sin(radBack)).toFixed(2),
          };
        } else {
          activeLock = 'ruler-bottom';
          return {
            x: +(ruler.x + clampedX * Math.cos(radBack) - RULER_H * Math.sin(radBack)).toFixed(2),
            y: +(ruler.y + clampedX * Math.sin(radBack) + RULER_H * Math.cos(radBack)).toFixed(2),
          };
        }
      }
    }
  }

  // 2. Check Protractor
  if (protractor.active) {
    const originX = protractor.x + protractor.radius;
    const originY = protractor.y + protractor.radius;
    const px = point.x - originX;
    const py = point.y - originY;
    const rad = (-protractor.rotation * Math.PI) / 180;

    const localX = px * Math.cos(rad) - py * Math.sin(rad);
    const localY = px * Math.sin(rad) + py * Math.cos(rad);
    const dist = Math.hypot(localX, localY);
    const radBack = (protractor.rotation * Math.PI) / 180;

    // Baseline snap (localY ≈ 0, |localX| <= radius + 20)
    if (Math.abs(localY) <= 22 && Math.abs(localX) <= protractor.radius + 20) {
      activeLock = 'protractor-baseline';
      const clampedX = Math.max(-protractor.radius, Math.min(protractor.radius, localX));
      return {
        x: +(originX + clampedX * Math.cos(radBack)).toFixed(2),
        y: +(originY + clampedX * Math.sin(radBack)).toFixed(2),
      };
    }

    // Arc snap (upper semicircle: localY <= 15, dist ≈ radius)
    if (localY <= 15 && Math.abs(dist - protractor.radius) <= 28) {
      activeLock = 'protractor-arc';
      const angle = Math.atan2(localY, localX);
      const clampedAngle = Math.max(-Math.PI, Math.min(0, angle));
      const snappedLocalX = protractor.radius * Math.cos(clampedAngle);
      const snappedLocalY = protractor.radius * Math.sin(clampedAngle);
      return {
        x: +(originX + snappedLocalX * Math.cos(radBack) - snappedLocalY * Math.sin(radBack)).toFixed(2),
        y: +(originY + snappedLocalX * Math.sin(radBack) + snappedLocalY * Math.cos(radBack)).toFixed(2),
      };
    }

    // Inside protractor semicircular body: prevent drawing underneath!
    if (localY < 0 && dist < protractor.radius) {
      if (Math.abs(localY) < 30) {
        activeLock = 'protractor-baseline';
        const clampedX = Math.max(-protractor.radius, Math.min(protractor.radius, localX));
        return {
          x: +(originX + clampedX * Math.cos(radBack)).toFixed(2),
          y: +(originY + clampedX * Math.sin(radBack)).toFixed(2),
        };
      } else {
        activeLock = 'protractor-arc';
        const angle = Math.atan2(localY, localX);
        const clampedAngle = Math.max(-Math.PI, Math.min(0, angle));
        const snappedLocalX = protractor.radius * Math.cos(clampedAngle);
        const snappedLocalY = protractor.radius * Math.sin(clampedAngle);
        return {
          x: +(originX + snappedLocalX * Math.cos(radBack) - snappedLocalY * Math.sin(radBack)).toFixed(2),
          y: +(originY + snappedLocalX * Math.sin(radBack) + snappedLocalY * Math.cos(radBack)).toFixed(2),
        };
      }
    }
  }

  return point;
}
