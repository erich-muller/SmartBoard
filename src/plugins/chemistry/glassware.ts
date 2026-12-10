import type { GlasswareElement, Vessel } from './types';

/**
 * Glassware geometry.
 *
 * Every vessel is described by its interior half-width `r(y)` in element
 * pixels. From that single profile we derive the outline, the liquid clip,
 * the volume curve (solid of revolution, ∫πr²dy) and the graduation marks,
 * so the liquid level and the scale always agree, whatever the size.
 */

export interface VesselSpec {
  label: string;
  /** Default box. */
  w: number;
  h: number;
  capacity: number;
  capacities: number[];
  /** Graduation style. */
  scale: 'major' | 'fine' | 'ring' | 'none';
}

export const VESSELS: Record<Vessel, VesselSpec> = {
  beaker: { label: 'Béquer', w: 150, h: 180, capacity: 250, capacities: [50, 100, 250, 500, 1000], scale: 'major' },
  erlenmeyer: { label: 'Erlenmeyer', w: 160, h: 200, capacity: 250, capacities: [50, 125, 250, 500, 1000], scale: 'major' },
  'round-flask': { label: 'Balão de fundo redondo', w: 150, h: 220, capacity: 500, capacities: [100, 250, 500, 1000], scale: 'none' },
  volumetric: { label: 'Balão volumétrico', w: 120, h: 260, capacity: 100, capacities: [25, 50, 100, 250, 500, 1000], scale: 'ring' },
  cylinder: { label: 'Proveta', w: 70, h: 280, capacity: 100, capacities: [10, 25, 50, 100, 250, 500, 1000], scale: 'fine' },
  'test-tube': { label: 'Tubo de ensaio', w: 40, h: 190, capacity: 20, capacities: [5, 10, 20, 30], scale: 'none' },
};

export interface Geometry {
  cx: number;
  /** Interior top (rim) and bottom. */
  top: number;
  bottom: number;
  /** Height of the nominal capacity. */
  capY: number;
  r: (y: number) => number;
  /** Extra closed paths drawn as glass (e.g. the cylinder foot). */
  extras: string[];
}

const LIP = 3;

export function geometry(el: Pick<GlasswareElement, 'w' | 'h' | 'vessel' | 'style'>): Geometry {
  const pad = Math.max(1.5, el.style.strokeWidth) + LIP;
  const cx = el.w / 2;
  const half = Math.max(4, el.w / 2 - pad);
  const top = pad;
  const bottom = el.h - pad;
  const H = Math.max(10, bottom - top);
  const extras: string[] = [];

  switch (el.vessel) {
    case 'erlenmeyer': {
      const neck = half * 0.3;
      const coneTop = top + H * 0.3;
      const c = Math.min(8, half * 0.12);
      const r = (y: number) => {
        if (y < coneTop) return neck;
        if (y > bottom - c) {
          const t = (y - (bottom - c)) / c;
          return half - c + Math.sqrt(Math.max(0, 1 - t * t)) * c;
        }
        const t = (y - coneTop) / (bottom - c - coneTop);
        return neck + (half - neck) * t;
      };
      return { cx, top, bottom, capY: coneTop + (bottom - coneTop) * 0.3, r, extras };
    }
    case 'round-flask': {
      const R = Math.min(half, H * 0.4);
      const cy = bottom - R;
      const neck = R * 0.3;
      const join = cy - Math.sqrt(R * R - neck * neck);
      const r = (y: number) => (y < join ? neck : Math.sqrt(Math.max(0, R * R - (y - cy) ** 2)));
      return { cx, top, bottom, capY: join, r, extras };
    }
    case 'volumetric': {
      const R = Math.min(half, H * 0.22);
      const cy = bottom - R * 0.8;
      const neck = Math.max(3, R * 0.17);
      const join = cy - Math.sqrt(R * R - neck * neck);
      const r = (y: number) => (y < join ? neck : Math.sqrt(Math.max(0, R * R - (y - cy) ** 2)));
      return { cx, top, bottom, capY: join - (join - top) * 0.45, r, extras };
    }
    case 'cylinder': {
      const foot = Math.min(10, H * 0.05);
      const body = half * 0.6;
      const inner = bottom - foot - 2;
      extras.push(
        `M ${cx - half} ${bottom} L ${cx + half} ${bottom} L ${cx + body + 2} ${bottom - foot} L ${cx - body - 2} ${bottom - foot} Z`,
      );
      const r = (y: number) => (y > inner ? 0 : body);
      return { cx, top, bottom: inner, capY: top + H * 0.1, r, extras };
    }
    case 'test-tube': {
      const cy = bottom - half;
      const r = (y: number) => (y < cy ? half : Math.sqrt(Math.max(0, half * half - (y - cy) ** 2)));
      return { cx, top, bottom, capY: top + H * 0.18, r, extras };
    }
    case 'beaker':
    default: {
      const c = Math.min(8, half * 0.12);
      const r = (y: number) => {
        if (y <= bottom - c) return half;
        const t = (y - (bottom - c)) / c;
        return half - c + Math.sqrt(Math.max(0, 1 - t * t)) * c;
      };
      return { cx, top, bottom, capY: top + H * 0.16, r, extras };
    }
  }
}

const SAMPLES = 160;

/** Cumulative volume (arbitrary units) sampled from the bottom up. */
function volumeTable(g: Geometry) {
  const ys: number[] = [];
  const vs: number[] = [];
  const dy = (g.bottom - g.top) / SAMPLES;
  let v = 0;
  for (let i = 0; i <= SAMPLES; i++) {
    const y = g.bottom - i * dy;
    if (i > 0) {
      const rm = g.r(y + dy / 2);
      v += Math.PI * rm * rm * dy;
    }
    ys.push(y);
    vs.push(v);
  }
  return { ys, vs };
}

function rawVolumeAt(t: ReturnType<typeof volumeTable>, y: number): number {
  const { ys, vs } = t;
  if (y >= ys[0]) return 0;
  for (let i = 1; i < ys.length; i++) {
    if (y >= ys[i]) {
      const k = (ys[i - 1] - y) / (ys[i - 1] - ys[i]);
      return vs[i - 1] + (vs[i] - vs[i - 1]) * k;
    }
  }
  return vs[vs.length - 1];
}

function rawHeightOf(t: ReturnType<typeof volumeTable>, v: number): number {
  const { ys, vs } = t;
  if (v <= 0) return ys[0];
  for (let i = 1; i < vs.length; i++) {
    if (v <= vs[i]) {
      const k = (v - vs[i - 1]) / Math.max(1e-9, vs[i] - vs[i - 1]);
      return ys[i - 1] + (ys[i] - ys[i - 1]) * k;
    }
  }
  return ys[ys.length - 1];
}

export interface Model {
  g: Geometry;
  /** mL → y */
  heightOf: (ml: number) => number;
  /** y → mL */
  volumeAt: (y: number) => number;
  /** Volume up to the rim, in mL. */
  max: number;
}

export function model(el: Pick<GlasswareElement, 'w' | 'h' | 'vessel' | 'style' | 'capacity'>): Model {
  const g = geometry(el);
  const table = volumeTable(g);
  const cap = Math.max(1e-6, rawVolumeAt(table, g.capY));
  const k = el.capacity / cap;
  return {
    g,
    heightOf: (ml) => rawHeightOf(table, ml / k),
    volumeAt: (y) => rawVolumeAt(table, y) * k,
    max: table.vs[table.vs.length - 1] * k,
  };
}

/** Resolution used when dragging the level. */
export function volumeResolution(capacity: number): number {
  if (capacity <= 10) return 0.1;
  if (capacity <= 50) return 0.5;
  if (capacity <= 100) return 1;
  if (capacity <= 500) return 5;
  return 10;
}

export function roundVolume(v: number, capacity: number): number {
  const res = volumeResolution(capacity);
  return +(Math.round(v / res) * res).toFixed(1);
}

export function formatVolume(v: number): string {
  return `${Number.isInteger(v) ? v : v.toFixed(1).replace('.', ',')} mL`;
}

/** Round "nice" step (1, 2, 2.5, 5 × 10ⁿ). */
export function niceStep(raw: number): number {
  const p = 10 ** Math.floor(Math.log10(raw));
  const m = raw / p;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
}

/** Outline of the interior, left wall top→bottom then right wall bottom→top. */
export function wallPoints(g: Geometry, steps = 90): { x: number; y: number }[] {
  const left: { x: number; y: number }[] = [];
  const right: { x: number; y: number }[] = [];
  for (let i = 0; i <= steps; i++) {
    const y = g.top + ((g.bottom - g.top) * i) / steps;
    const r = g.r(Math.min(y, g.bottom - 0.01));
    left.push({ x: g.cx - r, y });
    right.unshift({ x: g.cx + r, y });
  }
  return [...left, ...right];
}
