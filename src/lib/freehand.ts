import { getStroke } from 'perfect-freehand';

const avg = (a: number, b: number) => (a + b) / 2;

/** Converts a perfect-freehand outline polygon into a smooth closed SVG path. */
export function outlineToPath(points: number[][]): string {
  const len = points.length;
  if (len < 4) return '';
  let a = points[0];
  let b = points[1];
  const c = points[2];
  let d = `M${a[0].toFixed(2)},${a[1].toFixed(2)} Q${b[0].toFixed(2)},${b[1].toFixed(2)} ${avg(b[0], c[0]).toFixed(2)},${avg(b[1], c[1]).toFixed(2)} T`;
  for (let i = 2; i < len - 1; i++) {
    a = points[i];
    b = points[i + 1];
    d += `${avg(a[0], b[0]).toFixed(2)},${avg(a[1], b[1]).toFixed(2)} `;
  }
  return d + 'Z';
}

export interface FreehandOptions {
  size: number;
  thinning: number;
  simulatePressure: boolean;
  last: boolean;
}

export function freehandPath(points: number[][], o: FreehandOptions): string {
  const outline = getStroke(points, {
    size: o.size,
    thinning: o.thinning,
    smoothing: 0.6,
    streamline: o.thinning === 0 ? 0.65 : 0.5,
    simulatePressure: o.simulatePressure,
    last: o.last,
    start: { cap: true },
    end: { cap: true },
  });
  return outlineToPath(outline);
}

