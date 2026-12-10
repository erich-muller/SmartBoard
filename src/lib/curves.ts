import type { Box, Point } from '../model/types';

export interface BezierNode {
  x: number;
  y: number;
  cpIn?: Point;
  cpOut?: Point;
}

export function scalePoint(p: Point, sx: number, sy: number): Point {
  return { x: +(p.x * sx).toFixed(2), y: +(p.y * sy).toFixed(2) };
}

export function scaleNodes(nodes: BezierNode[], sx: number, sy: number): BezierNode[] {
  return nodes.map((n) => ({
    ...scalePoint(n, sx, sy),
    cpIn: n.cpIn ? scalePoint(n.cpIn, sx, sy) : undefined,
    cpOut: n.cpOut ? scalePoint(n.cpOut, sx, sy) : undefined,
  }));
}

/** Converts an array of BezierNodes to a smooth SVG path string. */
export function bezierNodesToPath(nodes: BezierNode[], closed: boolean): string {
  if (nodes.length === 0) return '';
  if (nodes.length === 1) return `M${nodes[0].x},${nodes[0].y}`;

  let d = `M${nodes[0].x.toFixed(2)},${nodes[0].y.toFixed(2)}`;

  for (let i = 1; i < nodes.length; i++) {
    const prev = nodes[i - 1];
    const curr = nodes[i];
    const cp1x = prev.cpOut ? prev.x + prev.cpOut.x : prev.x;
    const cp1y = prev.cpOut ? prev.y + prev.cpOut.y : prev.y;
    const cp2x = curr.cpIn ? curr.x + curr.cpIn.x : curr.x;
    const cp2y = curr.cpIn ? curr.y + curr.cpIn.y : curr.y;

    if (prev.cpOut || curr.cpIn) {
      d += ` C${cp1x.toFixed(2)},${cp1y.toFixed(2)} ${cp2x.toFixed(2)},${cp2y.toFixed(2)} ${curr.x.toFixed(2)},${curr.y.toFixed(2)}`;
    } else {
      d += ` L${curr.x.toFixed(2)},${curr.y.toFixed(2)}`;
    }
  }

  if (closed && nodes.length > 2) {
    const last = nodes[nodes.length - 1];
    const first = nodes[0];
    const cp1x = last.cpOut ? last.x + last.cpOut.x : last.x;
    const cp1y = last.cpOut ? last.y + last.cpOut.y : last.y;
    const cp2x = first.cpIn ? first.x + first.cpIn.x : first.x;
    const cp2y = first.cpIn ? first.y + first.cpIn.y : first.y;

    if (last.cpOut || first.cpIn) {
      d += ` C${cp1x.toFixed(2)},${cp1y.toFixed(2)} ${cp2x.toFixed(2)},${cp2y.toFixed(2)} ${first.x.toFixed(2)},${first.y.toFixed(2)}`;
    }
    d += ' Z';
  }

  return d;
}

/** Generates vertices for a regular polygon with N sides centered in w x h. */
export function generateRegularPolygon(sides: number, w: number, h: number): Point[] {
  const n = Math.max(3, sides);
  const rx = w / 2;
  const ry = h / 2;
  const cx = rx;
  const cy = ry;
  const pts: Point[] = [];

  for (let i = 0; i < n; i++) {
    const a = (i * 2 * Math.PI) / n - Math.PI / 2;
    pts.push({
      x: +(cx + rx * Math.cos(a)).toFixed(2),
      y: +(cy + ry * Math.sin(a)).toFixed(2),
    });
  }
  return pts;
}

/** Converts polygon points array into SVG path. */
export function polygonPointsToPath(points: Point[]): string {
  if (points.length < 2) return '';
  return `M${points.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' L')} Z`;
}

/**
 * Re-fits an element box around its local points (after vertex editing),
 * keeping the points visually in place even when the element is rotated.
 * Returns the new box and the offset to subtract from every local point.
 */
export function refitBox(
  el: Box & { rotation: number },
  pts: Point[],
): { box: Box; dx: number; dy: number } | null {
  if (!pts.length) return null;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of pts) {
    minX = Math.min(minX, p.x);
    maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y);
    maxY = Math.max(maxY, p.y);
  }
  const w = Math.max(10, +(maxX - minX).toFixed(2));
  const h = Math.max(10, +(maxY - minY).toFixed(2));
  if (Math.abs(minX) < 0.2 && Math.abs(minY) < 0.2 && Math.abs(el.w - w) < 0.2 && Math.abs(el.h - h) < 0.2) return null;

  const oldCenter = { x: el.x + el.w / 2, y: el.y + el.h / 2 };
  const off = { x: (minX + maxX) / 2 - el.w / 2, y: (minY + maxY) / 2 - el.h / 2 };
  const rad = ((el.rotation || 0) * Math.PI) / 180;
  const c = {
    x: oldCenter.x + off.x * Math.cos(rad) - off.y * Math.sin(rad),
    y: oldCenter.y + off.x * Math.sin(rad) + off.y * Math.cos(rad),
  };
  return { box: { x: +(c.x - w / 2).toFixed(2), y: +(c.y - h / 2).toFixed(2), w, h }, dx: minX, dy: minY };
}

/** Bounding box (page coordinates) of absolute bezier nodes including their control points. */
export function nodesBounds(nodes: BezierNode[], pad = 12): Box {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const add = (x: number, y: number) => {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  };
  for (const n of nodes) {
    add(n.x, n.y);
    if (n.cpIn) add(n.x + n.cpIn.x, n.y + n.cpIn.y);
    if (n.cpOut) add(n.x + n.cpOut.x, n.y + n.cpOut.y);
  }
  return { x: minX - pad, y: minY - pad, w: Math.max(20, maxX - minX + pad * 2), h: Math.max(20, maxY - minY + pad * 2) };
}
