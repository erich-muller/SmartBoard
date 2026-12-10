import { nanoid } from 'nanoid';
import type { BoardDocument, Page, PageBackground, PatternId, Style } from './types';

export const uid = () => nanoid(10);

export const INK_COLORS = [
  '#1f2937', '#64748b', '#ffffff', '#dc2626', '#ea580c', '#ca8a04',
  '#16a34a', '#0d9488', '#2563eb', '#4f46e5', '#9333ea', '#db2777',
];

export const FILL_COLORS = [
  'transparent', '#ffffff', '#f1f5f9', '#fee2e2', '#ffedd5', '#fef9c3',
  '#dcfce7', '#ccfbf1', '#dbeafe', '#e0e7ff', '#f3e8ff', '#fce7f3',
];

export const HIGHLIGHT_COLORS = ['#fde047', '#86efac', '#7dd3fc', '#f9a8d4', '#fdba74', '#c4b5fd'];

export const BACKGROUND_COLORS: { color: string; label: string }[] = [
  { color: '#ffffff', label: 'Branco' },
  { color: '#fffaf0', label: 'Creme' },
  { color: '#eef6ff', label: 'Azul claro' },
  { color: '#eefbf3', label: 'Menta' },
  { color: '#fff1f5', label: 'Rosa' },
  { color: '#f4f0ff', label: 'Lavanda' },
  { color: '#2f5d50', label: 'Lousa verde' },
  { color: '#263040', label: 'Lousa escura' },
];

export const PATTERNS: { id: PatternId; label: string }[] = [
  { id: 'none', label: 'Liso' },
  { id: 'lines', label: 'Pautado' },
  { id: 'grid', label: 'Quadriculado' },
  { id: 'graph', label: 'Milimetrado' },
  { id: 'dots', label: 'Pontos' },
  { id: 'circles', label: 'Círculos' },
  { id: 'isometric', label: 'Isométrico' },
];

export interface PageSizePreset {
  id: string;
  label: string;
  width: number;
  height: number;
  infinite: boolean;
}

export const PAGE_PRESETS: PageSizePreset[] = [
  { id: 'infinite', label: 'Infinito', width: 1400, height: 1800, infinite: true },
  { id: 'infinite-narrow', label: 'Infinito estreito', width: 1000, height: 1800, infinite: true },
  { id: 'wide', label: '16:9', width: 1600, height: 900, infinite: false },
  { id: 'classic', label: '4:3', width: 1200, height: 900, infinite: false },
  { id: 'a4-portrait', label: 'A4 retrato', width: 794, height: 1123, infinite: false },
  { id: 'a4-landscape', label: 'A4 paisagem', width: 1123, height: 794, infinite: false },
  { id: 'square', label: 'Quadrado', width: 1100, height: 1100, infinite: false },
];

export const BASE_STYLE: Style = {
  stroke: '#1f2937',
  fill: 'transparent',
  strokeWidth: 4,
  opacity: 1,
  dash: 'solid',
  fontSize: 24,
  textColor: '#1f2937',
};

export const DEFAULT_BACKGROUND: PageBackground = { color: '#ffffff', pattern: 'grid', spacing: 32 };

export function createPage(partial: Partial<Page> = {}, index = 1): Page {
  return {
    id: uid(),
    name: `Página ${index}`,
    width: 1400,
    height: 1800,
    infinite: true,
    background: { ...DEFAULT_BACKGROUND },
    elements: [],
    ...partial,
  };
}

export function createDocument(): BoardDocument {
  return { version: 1, id: uid(), title: 'Aula sem título', pages: [createPage()] };
}

/** Relative luminance helper used to adapt guides/handles to dark boards. */
export function isDarkColor(hex: string): boolean {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return false;
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 128;
}

