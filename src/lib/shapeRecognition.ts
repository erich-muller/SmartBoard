import type { Point, ShapeKind } from '../model/types';

export interface RecognizedShape {
  kind: 'shape' | 'polygon';
  shapeKind?: ShapeKind;
  sides?: number;
  points?: Point[];
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
}

// Distance from point p to line segment (a, b)
function distToSegment(p: Point, a: Point, b: Point): number {
  const l2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
  if (l2 === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  let t = ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p.x - (a.x + t * (b.x - a.x)), p.y - (a.y + t * (b.y - a.y)));
}

// Ramer-Douglas-Peucker line simplification
function rdp(points: Point[], epsilon: number): Point[] {
  if (points.length <= 2) return points;
  let dmax = 0;
  let index = 0;
  const last = points.length - 1;

  for (let i = 1; i < last; i++) {
    const d = distToSegment(points[i], points[0], points[last]);
    if (d > dmax) {
      index = i;
      dmax = d;
    }
  }

  if (dmax > epsilon) {
    const rec1 = rdp(points.slice(0, index + 1), epsilon);
    const rec2 = rdp(points.slice(index), epsilon);
    return rec1.slice(0, -1).concat(rec2);
  }
  return [points[0], points[last]];
}

export function recognizeShape(rawPoints: number[][]): RecognizedShape | null {
  if (rawPoints.length < 8) return null;

  const pts: Point[] = rawPoints.map(([x, y]) => ({ x, y }));
  const n = pts.length;
  const start = pts[0];
  const end = pts[n - 1];

  let totalLength = 0;
  for (let i = 1; i < n; i++) {
    totalLength += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  }
  if (totalLength < 25) return null;

  const chord = Math.hypot(end.x - start.x, end.y - start.y);

  // 1. Straight Line Check
  if (chord / totalLength > 0.91) {
    const angle = (Math.atan2(end.y - start.y, end.x - start.x) * 180) / Math.PI;
    const len = chord;
    const midX = (start.x + end.x) / 2;
    const midY = (start.y + end.y) / 2;
    const h = 28;
    return {
      kind: 'shape',
      shapeKind: 'line',
      x: midX - len / 2,
      y: midY - h / 2,
      w: len,
      h,
      rotation: angle,
    };
  }

  // Calculate bounding box
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of pts) {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  }
  const w = maxX - minX;
  const h = maxY - minY;
  const maxDim = Math.max(w, h);
  if (maxDim < 20) return null;

  const isClosed = chord < maxDim * 0.35 || chord / totalLength < 0.22;

  if (isClosed) {
    const cx = minX + w / 2;
    const cy = minY + h / 2;

    // Shoelace area calculation
    let area = 0;
    for (let i = 0; i < n; i++) {
      const p1 = pts[i];
      const p2 = pts[(i + 1) % n];
      area += p1.x * p2.y - p2.x * p1.y;
    }
    area = Math.abs(area) / 2;
    const circularity = totalLength > 0 ? (4 * Math.PI * area) / (totalLength * totalLength) : 0;

    // Polygon simplification via RDP
    const simplified = rdp(pts, maxDim * 0.075);
    const corners = simplified.length - 1;

    // 1. Triangle check (3 corners)
    if (corners === 3 && circularity < 0.72) {
      return {
        kind: 'shape',
        shapeKind: 'triangle',
        x: minX,
        y: minY,
        w,
        h,
        rotation: 0,
      };
    }

    // 2. Rectangle / Square check (4 corners or square-like circularity)
    if (corners === 4 && circularity < 0.85) {
      const isSquare = Math.abs(w - h) / maxDim < 0.22;
      const size = isSquare ? maxDim : Math.max(w, h);
      return {
        kind: 'shape',
        shapeKind: 'rect',
        x: isSquare ? cx - size / 2 : minX,
        y: isSquare ? cy - size / 2 : minY,
        w: isSquare ? size : w,
        h: isSquare ? size : h,
        rotation: 0,
      };
    }

    // 3. Regular Polygon (Pentagon, Hexagon, Octagon... 5 to 8 corners)
    if (corners >= 5 && corners <= 8 && circularity < 0.88) {
      const normPoints: Point[] = simplified.slice(0, corners).map((p) => ({
        x: +(p.x - minX).toFixed(2),
        y: +(p.y - minY).toFixed(2),
      }));
      return {
        kind: 'polygon',
        sides: corners,
        points: normPoints,
        x: minX,
        y: minY,
        w,
        h,
        rotation: 0,
      };
    }

    // 4. Circle / Ellipse check (requires high circularity and low radial variance)
    const rx = Math.max(1, w / 2);
    const ry = Math.max(1, h / 2);
    let devSum = 0;
    for (const p of pts) {
      const normD = Math.hypot((p.x - cx) / rx, (p.y - cy) / ry);
      devSum += Math.abs(normD - 1);
    }
    const avgDev = devSum / pts.length;

    if (circularity > 0.78 && avgDev < 0.13) {
      const isCircle = Math.abs(w - h) / maxDim < 0.25;
      const size = isCircle ? maxDim : Math.max(w, h);
      return {
        kind: 'shape',
        shapeKind: 'ellipse',
        x: isCircle ? cx - size / 2 : minX,
        y: isCircle ? cy - size / 2 : minY,
        w: isCircle ? size : w,
        h: isCircle ? size : h,
        rotation: 0,
      };
    }
  }

  return null;
}

