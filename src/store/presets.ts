import { create } from 'zustand';
import { HIGHLIGHT_COLORS } from '../model/defaults';

const KEY = 'smartboard:color-presets';
const MAX = 9;

const DEFAULTS: Record<string, string[]> = {
  pen: ['#1f2937', '#dc2626', '#2563eb', '#16a34a'],
  highlighter: HIGHLIGHT_COLORS.slice(0, 4),
};

function load(): Record<string, string[]> {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return { ...DEFAULTS };
  }
}

interface PresetsState {
  presets: Record<string, string[]>;
  add: (group: string, color: string) => void;
  remove: (group: string, color: string) => void;
}

/** Quick color presets per drawing tool, kept in the browser. Up to nine, reachable with keys 1–9. */
export const usePresets = create<PresetsState>((set, get) => {
  const save = (presets: Record<string, string[]>) => {
    set({ presets });
    try {
      localStorage.setItem(KEY, JSON.stringify(presets));
    } catch {
      /* storage unavailable: presets last for the session */
    }
  };
  return {
    presets: load(),
    add: (group, color) => {
      const list = get().presets[group] ?? [];
      const c = color.toLowerCase();
      if (list.includes(c) || list.length >= MAX) return;
      save({ ...get().presets, [group]: [...list, c] });
    },
    remove: (group, color) => {
      const list = get().presets[group] ?? [];
      save({ ...get().presets, [group]: list.filter((x) => x !== color) });
    },
  };
});

export const PRESET_LIMIT = MAX;

export function presetsOf(group: string): string[] {
  return usePresets.getState().presets[group] ?? [];
}
