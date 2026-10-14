import type { BaseElement, Box, Point } from './types';

export const DEG = Math.PI / 180;

export function rotatePoint(p: Point, c: Point, deg: number): Point {
  const a = deg * DEG;
  const cos = Math.cos(a), sin = Math.sin(a);
  const dx = p.x - c.x, dy = p.y - c.y;
  return { x: c.x + dx * cos - dy * sin, y: c.y + dx * sin + dy * cos };
}

export function center(b: Box): Point {
  return { x: b.x + b.w / 2, y: b.y + b.h / 2 };
}

export function corners(el: Pick<BaseElement, 'x' | 'y' | 'w' | 'h' | 'rotation'>): Point[] {
  const c = center(el);
  const pts = [
    { x: el.x, y: el.y },
    { x: el.x + el.w, y: el.y },
    { x: el.x + el.w, y: el.y + el.h },
    { x: el.x, y: el.y + el.h },
  ];
  return el.rotation ? pts.map((p) => rotatePoint(p, c, el.rotation)) : pts;
}

/** Axis-aligned bounds of a (possibly rotated) element. */
export function aabb(el: Pick<BaseElement, 'x' | 'y' | 'w' | 'h' | 'rotation'>): Box {
  if (!el.rotation) return { x: el.x, y: el.y, w: el.w, h: el.h };
  return boundsOfPoints(corners(el));
}

export function boundsOfPoints(pts: Point[]): Box {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
}

export function unionBoxes(boxes: Box[]): Box | null {
  if (!boxes.length) return null;
  return boundsOfPoints(boxes.flatMap((b) => [{ x: b.x, y: b.y }, { x: b.x + b.w, y: b.y + b.h }]));
}

export function boxesIntersect(a: Box, b: Box): boolean {
  return a.x <= b.x + b.w && a.x + a.w >= b.x && a.y <= b.y + b.h && a.y + a.h >= b.y;
}

export function pointInElement(p: Point, el: BaseElement): boolean {
  const local = el.rotation ? rotatePoint(p, center(el), -el.rotation) : p;
  return local.x >= el.x && local.x <= el.x + el.w && local.y >= el.y && local.y <= el.y + el.h;
}

export function normalizeAngle(deg: number): number {
  let a = deg % 360;
  if (a > 180) a -= 360;
  if (a <= -180) a += 360;
  return a;
}

export function snapAngle(deg: number, step = 15): number {
  return Math.round(deg / step) * step;
}

export interface SnapGuide {
  axis: 'x' | 'y';
  /** Position of the guide line on its axis. */
  pos: number;
  from: number;
  to: number;
}

export interface SnapResult {
  dx: number;
  dy: number;
  guides: SnapGuide[];
}

/**
 * Snaps a moving box to the edges/centers of target boxes.
 * Returns the correction to add to the movement plus guides to display.
 */
export function snapBox(moving: Box, targets: Box[], threshold: number): SnapResult {
  const mx = [moving.x, moving.x + moving.w / 2, moving.x + moving.w];
  const my = [moving.y, moving.y + moving.h / 2, moving.y + moving.h];
  let bestX: { d: number; pos: number; t: Box } | null = null;
  let bestY: { d: number; pos: number; t: Box } | null = null;

  for (const t of targets) {
    const tx = [t.x, t.x + t.w / 2, t.x + t.w];
    const ty = [t.y, t.y + t.h / 2, t.y + t.h];
    for (const a of mx) for (const b of tx) {
      const d = b - a;
      if (Math.abs(d) <= threshold && (!bestX || Math.abs(d) < Math.abs(bestX.d))) bestX = { d, pos: b, t };
    }
    for (const a of my) for (const b of ty) {
      const d = b - a;
      if (Math.abs(d) <= threshold && (!bestY || Math.abs(d) < Math.abs(bestY.d))) bestY = { d, pos: b, t };
    }
  }

  const guides: SnapGuide[] = [];
  const dx = bestX?.d ?? 0;
  const dy = bestY?.d ?? 0;
  if (bestX) {
    const top = Math.min(moving.y + dy, bestX.t.y);
    const bottom = Math.max(moving.y + dy + moving.h, bestX.t.y + bestX.t.h);
    guides.push({ axis: 'x', pos: bestX.pos, from: top, to: bottom });
  }
  if (bestY) {
    const left = Math.min(moving.x + dx, bestY.t.x);
    const right = Math.max(moving.x + dx + moving.w, bestY.t.x + bestY.t.w);
    guides.push({ axis: 'y', pos: bestY.pos, from: left, to: right });
  }
  return { dx, dy, guides };
}

