import type { BezierElement, BezierNode, Point, PolygonElement } from '../model/types';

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
 * Normalizes the bounding box (x, y, w, h) of a polygon or bezier element
 * based on its actual vertices, accounting for rotation around center.
 */
export function normalizeElementBounds(el: PolygonElement | BezierElement): {
  x: number;
  y: number;
  w: number;
  h: number;
  points?: Point[];
  nodes?: BezierNode[];
} | null {
  const pts: Point[] =
    el.type === 'polygon'
      ? (el as PolygonElement).points
      : (el as BezierElement).nodes;

  if (!pts || pts.length === 0) return null;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }

  const newW = Math.max(10, +(maxX - minX).toFixed(2));
  const newH = Math.max(10, +(maxY - minY).toFixed(2));

  // If already origin-aligned at (0,0) and w/h match within 0.2px, skip
  if (
    Math.abs(minX) < 0.2 &&
    Math.abs(minY) < 0.2 &&
    Math.abs(el.w - newW) < 0.2 &&
    Math.abs(el.h - newH) < 0.2
  ) {
    return null;
  }

  const oldCenter = { x: el.x + el.w / 2, y: el.y + el.h / 2 };
  const newCenterLocal = { x: (minX + maxX) / 2, y: (minY + maxY) / 2 };
  const offsetLocal = { x: newCenterLocal.x - el.w / 2, y: newCenterLocal.y - el.h / 2 };

  const rad = ((el.rotation || 0) * Math.PI) / 180;
  const offsetPage = {
    x: offsetLocal.x * Math.cos(rad) - offsetLocal.y * Math.sin(rad),
    y: offsetLocal.x * Math.sin(rad) + offsetLocal.y * Math.cos(rad),
  };

  const newCenterPage = {
    x: oldCenter.x + offsetPage.x,
    y: oldCenter.y + offsetPage.y,
  };

  const newX = +(newCenterPage.x - newW / 2).toFixed(2);
  const newY = +(newCenterPage.y - newH / 2).toFixed(2);

  if (el.type === 'polygon') {
    const newPoints = pts.map((p) => ({
      x: +(p.x - minX).toFixed(2),
      y: +(p.y - minY).toFixed(2),
    }));
    return {
      x: newX,
      y: newY,
      w: newW,
      h: newH,
      points: newPoints,
    };
  } else {
    const bez = el as BezierElement;
    const newNodes = bez.nodes.map((n) => ({
      ...n,
      x: +(n.x - minX).toFixed(2),
      y: +(n.y - minY).toFixed(2),
    }));
    return {
      x: newX,
      y: newY,
      w: newW,
      h: newH,
      nodes: newNodes,
    };
  }
}

