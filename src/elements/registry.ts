import type { ElementType, StyleKey } from '../model/types';

export type ResizeMode = 'free' | 'aspect' | 'text';

export interface ElementDefinition {
  label: string;
  /** Style attributes exposed in the properties panel. */
  styleKeys: StyleKey[];
  /** free: any ratio (shift keeps ratio) · aspect: corners keep ratio · text: width reflows, corners scale font. */
  resize: ResizeMode;
}

/**
 * Metadata for every element type. To add a new element kind, add its type in
 * `model/types.ts`, a renderer in `ElementView.tsx` and an entry here.
 */
export const ELEMENT_DEFS: Record<ElementType, ElementDefinition> = {
  stroke: { label: 'Traço', styleKeys: ['stroke', 'strokeWidth', 'opacity'], resize: 'free' },
  shape: { label: 'Forma', styleKeys: ['stroke', 'fill', 'strokeWidth', 'dash', 'opacity'], resize: 'free' },
  text: { label: 'Texto', styleKeys: ['textColor', 'fontSize', 'fill', 'stroke', 'strokeWidth', 'opacity'], resize: 'text' },
  image: { label: 'Imagem', styleKeys: ['stroke', 'strokeWidth', 'opacity'], resize: 'aspect' },
  embed: { label: 'Página incorporada', styleKeys: [], resize: 'free' },
  bezier: { label: 'Curva Bézier', styleKeys: ['stroke', 'fill', 'strokeWidth', 'dash', 'opacity'], resize: 'free' },
  polygon: { label: 'Polígono', styleKeys: ['stroke', 'fill', 'strokeWidth', 'dash', 'opacity'], resize: 'free' },
  solid: { label: 'Sólido 3D', styleKeys: ['stroke', 'fill', 'strokeWidth', 'dash', 'opacity'], resize: 'free' },
  circuit: { label: 'Componente Elétrico', styleKeys: ['stroke', 'strokeWidth', 'opacity'], resize: 'free' },
  optic: { label: 'Elemento Óptico', styleKeys: ['stroke', 'strokeWidth', 'opacity'], resize: 'free' },
  mechanics: { label: 'Componente de Mecânica', styleKeys: ['stroke', 'strokeWidth', 'opacity'], resize: 'free' },
  atom: { label: 'Modelo Atômico', styleKeys: ['stroke', 'strokeWidth', 'opacity'], resize: 'aspect' },
  plane: { label: 'Plano Cartesiano', styleKeys: ['stroke', 'strokeWidth', 'opacity'], resize: 'free' },
};

