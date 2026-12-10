import type { BoardElement, Point } from '../../model/types';
import type { BezierNode } from '../../lib/curves';

export interface StrokeElement extends BoardElement {
  type: 'stroke';
  /** [x, y, pressure] relative to the element origin at creation size (baseW × baseH). */
  points: number[][];
  baseW: number;
  baseH: number;
  /** perfect-freehand thinning (0 = constant width, used by the highlighter). */
  thinning: number;
  simulatePressure: boolean;
}

export type ShapeKind = 'rect' | 'ellipse' | 'triangle' | 'right-triangle' | 'line' | 'arrow' | 'double-arrow';

export interface ShapeElement extends BoardElement {
  type: 'shape';
  shape: ShapeKind;
}

export interface TextElement extends BoardElement {
  type: 'text';
  text: string;
}

export interface ImageElement extends BoardElement {
  type: 'image';
  src: string;
}

export interface EmbedElement extends BoardElement {
  type: 'embed';
  url: string;
}

/** Element type id kept as `bezier` for compatibility with saved documents. */
export interface CurveElement extends BoardElement {
  type: 'bezier';
  nodes: BezierNode[];
  closed: boolean;
}

export interface PolygonElement extends BoardElement {
  type: 'polygon';
  sides: number;
  points: Point[];
  isRegular?: boolean;
}

export const isLinearShape = (k: ShapeKind) => k === 'line' || k === 'arrow' || k === 'double-arrow';
