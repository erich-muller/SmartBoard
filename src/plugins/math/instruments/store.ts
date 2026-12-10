import { create } from 'zustand';
import type { Point } from '../../../model/types';
import { viewportCenter } from '../../../sdk/api';

export interface RulerState {
  active: boolean;
  x: number;
  y: number;
  length: number;
  rotation: number;
}

export interface ProtractorState {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  rotation: number;
  /** Angle of the measuring arm, 0–180°. */
  arm: number;
}

/** Ruler body height (page px); its top and bottom edges guide the pen. */
export const RULER_H = 64;
/** Page pixels per centimetre on the ruler scale. */
export const PX_PER_CM = 40;

export interface CompassState {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  angle: number;
}

export interface InstrumentsState {
  ruler: RulerState;
  protractor: ProtractorState;
  compass: CompassState;
}

export type InstrumentName = keyof InstrumentsState;

interface Store extends InstrumentsState {
  update: <K extends InstrumentName>(name: K, patch: Partial<InstrumentsState[K]>) => void;
  /** Shows/hides an instrument; when showing, it is centered in the viewport. */
  toggle: (name: InstrumentName) => void;
  center: (name: InstrumentName, at?: Point) => void;
}

function centeredPosition(s: InstrumentsState, name: InstrumentName, c: Point) {
  if (name === 'ruler') return { x: Math.round(c.x - s.ruler.length / 2), y: Math.round(c.y - RULER_H / 2) };
  if (name === 'protractor') return { x: Math.round(c.x - s.protractor.radius), y: Math.round(c.y - s.protractor.radius) };
  return { x: Math.round(c.x), y: Math.round(c.y) };
}

export const useInstruments = create<Store>()((set, get) => ({
  ruler: { active: false, x: 180, y: 220, length: 460, rotation: 0 },
  protractor: { active: false, x: 340, y: 320, radius: 200, rotation: 0, arm: 60 },
  compass: { active: false, x: 360, y: 360, radius: 120, angle: 0 },

  update: (name, patch) => set((s) => ({ [name]: { ...s[name], ...patch } }) as Partial<Store>),
  toggle: (name) => {
    const s = get();
    const active = !s[name].active;
    set({ [name]: { ...s[name], active, ...(active ? centeredPosition(s, name, viewportCenter()) : {}) } } as Partial<Store>);
  },
  center: (name, at) => {
    const s = get();
    set({ [name]: { ...s[name], active: true, ...centeredPosition(s, name, at ?? viewportCenter()) } } as Partial<Store>);
  },
}));

export interface CalculatorState {
  open: boolean;
  mode: 'simple' | 'scientific';
  x: number;
  y: number;
}

export const useCalculator = create<CalculatorState & { set: (patch: Partial<CalculatorState>) => void }>()((set) => ({
  open: false,
  mode: 'simple',
  x: Math.max(16, (typeof window !== 'undefined' ? window.innerWidth : 1200) - 380),
  y: 96,
  set: (patch) => set(patch),
}));
