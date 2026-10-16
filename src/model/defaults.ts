import { nanoid } from 'nanoid';
import type {
  BoardDocument, Page, PageBackground, PatternId, ShapeKind, SolidKind, Style, ToolId,
} from './types';

export const uid = () => nanoid(10);

export const INK_COLORS = [
  '#1f2937', '#ffffff', '#ef4444', '#f97316', '#facc15', '#22c55e',
  '#14b8a6', '#3b82f6', '#6366f1', '#a855f7', '#ec4899', '#92400e',
];

export const FILL_COLORS = [
  'transparent', '#ffffff', '#fecaca', '#fed7aa', '#fef08a', '#bbf7d0',
  '#99f6e4', '#bfdbfe', '#c7d2fe', '#e9d5ff', '#fbcfe8', '#e5e7eb',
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

export const SHAPE_KINDS: { id: ShapeKind; label: string }[] = [
  { id: 'rect', label: 'Retângulo' },
  { id: 'ellipse', label: 'Círculo' },
  { id: 'triangle', label: 'Triângulo' },
  { id: 'line', label: 'Linha' },
  { id: 'arrow', label: 'Seta' },
  { id: 'double-arrow', label: 'Seta dupla' },
];

export const SOLID_KINDS: { id: SolidKind; label: string }[] = [
  { id: 'prism', label: 'Prisma' },
  { id: 'pyramid', label: 'Pirâmide' },
  { id: 'frustum', label: 'Tronco de Pirâmide' },
  { id: 'cylinder', label: 'Cilindro' },
  { id: 'cone', label: 'Cone' },
  { id: 'sphere', label: 'Esfera' },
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

export const DEFAULT_TOOL_STYLES: Record<ToolId, Style> = {
  select: { ...BASE_STYLE },
  lasso: { ...BASE_STYLE },
  hand: { ...BASE_STYLE },
  pen: { ...BASE_STYLE, strokeWidth: 4 },
  highlighter: { ...BASE_STYLE, stroke: '#fde047', strokeWidth: 22, opacity: 0.45 },
  eraser: { ...BASE_STYLE, strokeWidth: 24 },
  shape: { ...BASE_STYLE, stroke: '#3b82f6', fill: 'transparent', strokeWidth: 4 },
  bezier: { ...BASE_STYLE, stroke: '#2563eb', fill: 'transparent', strokeWidth: 4 },
  polygon: { ...BASE_STYLE, stroke: '#10b981', fill: 'transparent', strokeWidth: 4 },
  solid: { ...BASE_STYLE, stroke: '#2563eb', fill: 'rgba(59, 130, 246, 0.08)', strokeWidth: 3 },
  text: { ...BASE_STYLE, fontSize: 24, fill: 'transparent', strokeWidth: 0 },
  circuit: { ...BASE_STYLE, stroke: '#1f2937', fill: 'transparent', strokeWidth: 3 },
  optic: { ...BASE_STYLE, stroke: '#0284c7', fill: 'rgba(56, 189, 248, 0.1)', strokeWidth: 3 },
  mechanics: { ...BASE_STYLE, stroke: '#374151', fill: '#f3f4f6', strokeWidth: 3 },
  atom: { ...BASE_STYLE, stroke: '#0284c7', fill: 'transparent', strokeWidth: 2 },
  plane: { ...BASE_STYLE, stroke: '#334155', fill: 'transparent', strokeWidth: 2 },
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

