import type { Point } from '../../model/types';
import type { ShapeKind } from './types';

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
      const p0 = simplified[0];
      const p1 = simplified[1];
      const p2 = simplified[2];

      const d01 = Math.hypot(p1.x - p0.x, p1.y - p0.y);
      const d12 = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      const d20 = Math.hypot(p0.x - p2.x, p0.y - p2.y);

      // Angles at each vertex in degrees
      const getAngle = (a: Point, b: Point, c: Point) => {
        const v1 = { x: a.x - b.x, y: a.y - b.y };
        const v2 = { x: c.x - b.x, y: c.y - b.y };
        const l1 = Math.hypot(v1.x, v1.y);
        const l2 = Math.hypot(v2.x, v2.y);
        if (l1 === 0 || l2 === 0) return 60;
        const cos = Math.max(-1, Math.min(1, (v1.x * v2.x + v1.y * v2.y) / (l1 * l2)));
        return (Math.acos(cos) * 180) / Math.PI;
      };

      const ang0 = getAngle(p2, p0, p1);
      const ang1 = getAngle(p0, p1, p2);
      const ang2 = getAngle(p1, p2, p0);

      const angles = [ang0, ang1, ang2];
      const ptsArr = [{ ...p0 }, { ...p1 }, { ...p2 }];

      // Check if Right Triangle (one angle close to 90°: 75° to 105°)
      let rightAngleIdx = -1;
      for (let i = 0; i < 3; i++) {
        if (Math.abs(angles[i] - 90) < 15) {
          rightAngleIdx = i;
          break;
        }
      }

      if (rightAngleIdx !== -1) {
        // Snap right angle to be exact 90°
        const rCorner = ptsArr[rightAngleIdx];
        const prevP = ptsArr[(rightAngleIdx + 2) % 3];
        const nextP = ptsArr[(rightAngleIdx + 1) % 3];

        const uPrev = { x: prevP.x - rCorner.x, y: prevP.y - rCorner.y };
        const uNext = { x: nextP.x - rCorner.x, y: nextP.y - rCorner.y };

        // If one leg is close to horizontal or vertical, align it to axis
        if (Math.abs(uPrev.x) < 18 || Math.abs(uPrev.y) < 18) {
          if (Math.abs(uPrev.x) < 18) prevP.x = rCorner.x;
          else prevP.y = rCorner.y;
          // make next leg orthogonal
          if (prevP.x === rCorner.x) nextP.y = rCorner.y;
          else nextP.x = rCorner.x;
        } else if (Math.abs(uNext.x) < 18 || Math.abs(uNext.y) < 18) {
          if (Math.abs(uNext.x) < 18) nextP.x = rCorner.x;
          else nextP.y = rCorner.y;
          if (nextP.x === rCorner.x) prevP.y = rCorner.y;
          else prevP.x = rCorner.x;
        } else {
          // Project next leg to be exactly perpendicular to prev leg
          const lenPrev = Math.hypot(uPrev.x, uPrev.y);
          if (lenPrev > 0) {
            const perp = { x: -uPrev.y / lenPrev, y: uPrev.x / lenPrev };
            const lenNext = Math.hypot(uNext.x, uNext.y);
            const dot = uNext.x * perp.x + uNext.y * perp.y;
            const sign = dot >= 0 ? 1 : -1;
            nextP.x = rCorner.x + perp.x * lenNext * sign;
            nextP.y = rCorner.y + perp.y * lenNext * sign;
          }
        }
      } else {
        // Check Equilateral Triangle: all 3 sides nearly equal
        const sides = [d01, d12, d20];
        const maxS = Math.max(...sides);
        const minS = Math.min(...sides);
        const meanS = (d01 + d12 + d20) / 3;

        if ((maxS - minS) / meanS < 0.18) {
          // Equilateral triangle
          const cx = (p0.x + p1.x + p2.x) / 3;
          const cy = (p0.y + p1.y + p2.y) / 3;
          const R = (Math.hypot(p0.x - cx, p0.y - cy) + Math.hypot(p1.x - cx, p1.y - cy) + Math.hypot(p2.x - cx, p2.y - cy)) / 3;
          const baseAngle = Math.atan2(p0.y - cy, p0.x - cx);
          ptsArr[0] = { x: cx + R * Math.cos(baseAngle), y: cy + R * Math.sin(baseAngle) };
          ptsArr[1] = { x: cx + R * Math.cos(baseAngle + (2 * Math.PI) / 3), y: cy + R * Math.sin(baseAngle + (2 * Math.PI) / 3) };
          ptsArr[2] = { x: cx + R * Math.cos(baseAngle + (4 * Math.PI) / 3), y: cy + R * Math.sin(baseAngle + (4 * Math.PI) / 3) };
        } else {
          // Check Isosceles: two sides nearly equal
          let isoBase = -1;
          if (Math.abs(d01 - d20) / Math.max(d01, d20) < 0.15) isoBase = 1;
          else if (Math.abs(d01 - d12) / Math.max(d01, d12) < 0.15) isoBase = 2;
          else if (Math.abs(d12 - d20) / Math.max(d12, d20) < 0.15) isoBase = 0;

          if (isoBase !== -1) {
            const apexIdx = (isoBase + 2) % 3;
            const b1Idx = isoBase % 3;
            const b2Idx = (isoBase + 1) % 3;
            const b1 = ptsArr[b1Idx];
            const b2 = ptsArr[b2Idx];
            const apex = ptsArr[apexIdx];
            const midBase = { x: (b1.x + b2.x) / 2, y: (b1.y + b2.y) / 2 };
            const baseVec = { x: b2.x - b1.x, y: b2.y - b1.y };
            const baseLen = Math.hypot(baseVec.x, baseVec.y);
            if (baseLen > 0) {
              const perp = { x: -baseVec.y / baseLen, y: baseVec.x / baseLen };
              const apexVec = { x: apex.x - midBase.x, y: apex.y - midBase.y };
              const hProj = apexVec.x * perp.x + apexVec.y * perp.y;
              ptsArr[apexIdx] = { x: midBase.x + perp.x * hProj, y: midBase.y + perp.y * hProj };
            }
          }
          // Otherwise, remains clean Scalene triangle with user's exact drawn corners!
        }
      }

      // Compute bounding box for the normalized polygon points
      let tMinX = Infinity, tMinY = Infinity, tMaxX = -Infinity, tMaxY = -Infinity;
      for (const p of ptsArr) {
        if (p.x < tMinX) tMinX = p.x;
        if (p.x > tMaxX) tMaxX = p.x;
        if (p.y < tMinY) tMinY = p.y;
        if (p.y > tMaxY) tMaxY = p.y;
      }
      const tW = Math.max(10, +(tMaxX - tMinX).toFixed(2));
      const tH = Math.max(10, +(tMaxY - tMinY).toFixed(2));

      const normPts: Point[] = ptsArr.map((p) => ({
        x: +(p.x - tMinX).toFixed(2),
        y: +(p.y - tMinY).toFixed(2),
      }));

      return {
        kind: 'polygon',
        sides: 3,
        points: normPts,
        x: +tMinX.toFixed(2),
        y: +tMinY.toFixed(2),
        w: tW,
        h: tH,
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

