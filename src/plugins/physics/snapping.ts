import type { BoardElement, Point } from '../../model/types';
import { center, rotatePoint } from '../../model/geometry';
import type { ShapeElement } from '../basic/types';
import type { CircuitElement, MechanicsElement } from './types';

export interface SnapTargetPoint {
  point: Point;
  kind: 'terminal' | 'ground' | 'cord' | 'spring' | 'block';
  elementId: string;
}

/**
 * Returns snap connection points for electrical circuit elements.
 */
export function getCircuitSnapPoints(elements: BoardElement[], excludeIds?: Set<string>): SnapTargetPoint[] {
  const result: SnapTargetPoint[] = [];

  for (const el of elements) {
    if (excludeIds?.has(el.id)) continue;
    if (el.type !== 'circuit') continue;

    const c = center(el);
    const circ = el as CircuitElement;

    if (circ.circuitKind === 'wire' && circ.nodes && circ.nodes.length >= 2) {
      // First and last nodes of the wire
      const first = circ.nodes[0];
      const last = circ.nodes[circ.nodes.length - 1];
      result.push({
        point: rotatePoint({ x: el.x + first.x, y: el.y + first.y }, c, el.rotation),
        kind: 'terminal',
        elementId: el.id,
      });
      result.push({
        point: rotatePoint({ x: el.x + last.x, y: el.y + last.y }, c, el.rotation),
        kind: 'terminal',
        elementId: el.id,
      });
      // Intermediate nodes are also snapable
      for (let i = 1; i < circ.nodes.length - 1; i++) {
        const mid = circ.nodes[i];
        result.push({
          point: rotatePoint({ x: el.x + mid.x, y: el.y + mid.y }, c, el.rotation),
          kind: 'terminal',
          elementId: el.id,
        });
      }
    } else {
      // Standard linear circuit component (terminals at left and right edges at cy)
      const cy = el.h / 2;
      result.push({
        point: rotatePoint({ x: el.x, y: el.y + cy }, c, el.rotation),
        kind: 'terminal',
        elementId: el.id,
      });
      result.push({
        point: rotatePoint({ x: el.x + el.w, y: el.y + cy }, c, el.rotation),
        kind: 'terminal',
        elementId: el.id,
      });
    }
  }

  return result;
}

/**
 * Returns snap connection points for kinematics and mechanics elements.
 */
export function getMechanicsSnapPoints(elements: BoardElement[], excludeIds?: Set<string>): SnapTargetPoint[] {
  const result: SnapTargetPoint[] = [];

  for (const el of elements) {
    if (excludeIds?.has(el.id)) continue;

    const c = center(el);

    if (el.type === 'mechanics') {
      const mech = el as MechanicsElement;
      const cy = el.h / 2;

      if (mech.mechanicsKind === 'ground') {
        result.push({
          point: rotatePoint({ x: el.x, y: el.y + cy }, c, el.rotation),
          kind: 'ground',
          elementId: el.id,
        });
        result.push({
          point: rotatePoint({ x: el.x + el.w, y: el.y + cy }, c, el.rotation),
          kind: 'ground',
          elementId: el.id,
        });
        result.push({
          point: rotatePoint({ x: el.x + el.w / 2, y: el.y + cy }, c, el.rotation),
          kind: 'ground',
          elementId: el.id,
        });
      } else if (mech.mechanicsKind === 'spring') {
        result.push({
          point: rotatePoint({ x: el.x, y: el.y + cy }, c, el.rotation),
          kind: 'spring',
          elementId: el.id,
        });
        result.push({
          point: rotatePoint({ x: el.x + el.w, y: el.y + cy }, c, el.rotation),
          kind: 'spring',
          elementId: el.id,
        });
      } else if (mech.mechanicsKind === 'pulley') {
        const r = mech.pulleyRadius || Math.min(el.w * 0.28, 28);
        const wheelCenter = mech.wheelPos ?? { x: el.w / 2, y: Math.max(r + 6, cy - 20) };
        const pWheel = rotatePoint({ x: el.x + wheelCenter.x, y: el.y + wheelCenter.y }, c, el.rotation);
        const pMount = rotatePoint({ x: el.x + wheelCenter.x, y: el.y + wheelCenter.y - r }, c, el.rotation);
        const pCord1 = rotatePoint({ x: el.x + (mech.cord1?.x ?? el.w * 0.25), y: el.y + (mech.cord1?.y ?? el.h) }, c, el.rotation);
        const pCord2 = rotatePoint({ x: el.x + (mech.cord2?.x ?? el.w * 0.75), y: el.y + (mech.cord2?.y ?? el.h) }, c, el.rotation);

        result.push({ point: pWheel, kind: 'cord', elementId: el.id });
        result.push({ point: pMount, kind: 'cord', elementId: el.id });
        result.push({ point: pCord1, kind: 'cord', elementId: el.id });
        result.push({ point: pCord2, kind: 'cord', elementId: el.id });
      }
    } else if (el.type === 'shape') {
      const sh = el as ShapeElement;
      if (sh.shape === 'rect') {
        // Corners and edge centers of blocks
        result.push({ point: rotatePoint({ x: el.x + el.w / 2, y: el.y }, c, el.rotation), kind: 'block', elementId: el.id });
        result.push({ point: rotatePoint({ x: el.x + el.w / 2, y: el.y + el.h }, c, el.rotation), kind: 'block', elementId: el.id });
        result.push({ point: rotatePoint({ x: el.x, y: el.y + el.h / 2 }, c, el.rotation), kind: 'block', elementId: el.id });
        result.push({ point: rotatePoint({ x: el.x + el.w, y: el.y + el.h / 2 }, c, el.rotation), kind: 'block', elementId: el.id });
      }
    }
  }

  return result;
}

/**
 * Searches for the nearest snap point within threshold.
 */
export function findSnapPoint(
  p: Point,
  targets: SnapTargetPoint[],
  threshold = 16
): { point: Point; target: SnapTargetPoint } | null {
  let bestDist = threshold;
  let best: { point: Point; target: SnapTargetPoint } | null = null;

  for (const t of targets) {
    const d = Math.hypot(p.x - t.point.x, p.y - t.point.y);
    if (d < bestDist) {
      bestDist = d;
      best = { point: { x: t.point.x, y: t.point.y }, target: t };
    }
  }

  return best;
}
