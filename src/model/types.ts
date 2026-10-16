/**
 * Core document model.
 *
 * Everything that is persisted lives in a `BoardDocument`. Elements are plain
 * serialisable objects so they can be stored, synced or exported easily.
 * New element kinds can be added by extending `BoardElement` and registering a
 * renderer in `src/elements/registry.tsx`.
 */

export type DashStyle = 'solid' | 'dashed' | 'dotted';

/** Visual attributes shared by every element and every tool. */
export interface Style {
  stroke: string;
  fill: string;
  strokeWidth: number;
  opacity: number;
  dash: DashStyle;
  fontSize: number;
  textColor: string;
}

export type StyleKey = keyof Style;

export interface BaseElement {
  id: string;
  type: string;
  /** Top-left corner of the un-rotated box, in page units. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Rotation around the box center, in degrees. */
  rotation: number;
  style: Style;
  locked?: boolean;
}

export interface StrokeElement extends BaseElement {
  type: 'stroke';
  /** [x, y, pressure] relative to the element origin at creation size (baseW x baseH). */
  points: number[][];
  baseW: number;
  baseH: number;
  /** perfect-freehand thinning (0 = constant width, used by highlighter). */
  thinning: number;
  simulatePressure: boolean;
}

export type ShapeKind = 'rect' | 'ellipse' | 'triangle' | 'right-triangle' | 'line' | 'arrow' | 'double-arrow';

export interface ShapeElement extends BaseElement {
  type: 'shape';
  shape: ShapeKind;
}

export interface TextElement extends BaseElement {
  type: 'text';
  text: string;
}

export interface ImageElement extends BaseElement {
  type: 'image';
  src: string;
}

export interface EmbedElement extends BaseElement {
  type: 'embed';
  url: string;
}

export interface BezierNode {
  x: number;
  y: number;
  cpIn?: Point;
  cpOut?: Point;
}

export interface BezierElement extends BaseElement {
  type: 'bezier';
  nodes: BezierNode[];
  closed: boolean;
}

export interface PolygonElement extends BaseElement {
  type: 'polygon';
  sides: number;
  points: Point[];
  isRegular?: boolean;
}

export type SolidKind = 'prism' | 'pyramid' | 'frustum' | 'cylinder' | 'cone' | 'sphere';

export interface SolidElement extends BaseElement {
  type: 'solid';
  solidKind: SolidKind;
  sides: number;
  radius: number;
  height: number;
  tiltX: number;
  tiltY: number;
  showHiddenLines: boolean;
}

export type CircuitKind =
  | 'wire'
  | 'resistor'
  | 'battery'
  | 'bulb'
  | 'switch'
  | 'capacitor'
  | 'voltmeter'
  | 'ammeter';

export interface CircuitElement extends BaseElement {
  type: 'circuit';
  circuitKind: CircuitKind;
  value: string;
  closed?: boolean;
  lit?: boolean;
  showLabel?: boolean;
  fontSize?: number;
  componentHeight?: number;
  nodes?: BezierNode[];
}

export type OpticKind =
  | 'mirror-plane'
  | 'mirror-concave'
  | 'mirror-convex'
  | 'lens-converging'
  | 'lens-diverging';

export interface OpticElement extends BaseElement {
  type: 'optic';
  opticKind: OpticKind;
  focalLength: number;
  showAxis?: boolean;
  showPoints?: boolean;
  fontSize?: number;
}

export type MechanicsKind = 'ground' | 'pulley' | 'spring';

export interface MechanicsElement extends BaseElement {
  type: 'mechanics';
  mechanicsKind: MechanicsKind;
  hatchSide?: 'bottom' | 'top' | 'left' | 'right';
  hatchSpacing?: number;
  hatchLength?: number;
  hatchFlip?: boolean;
  pulleyRadius?: number;
  wheelPos?: Point; // Center of pulley wheel relative to element origin
  cord1?: Point; // End of cord 1 relative to element origin
  cord2?: Point; // End of cord 2 relative to element origin
  cordLeftY?: number;
  cordRightY?: number;
  coils?: number;
  deltaX?: number;
}

export interface AtomElement extends BaseElement {
  type: 'atom';
  protons: number;
  neutrons: number;
  electrons: number;
  symbol?: string;
  elementName?: string;
  showLabels?: boolean;
  fontSize?: number;
  particleSize?: number;
}

export type PlaneKind = 'xy' | 'xyz';

export interface PlaneElement extends BaseElement {
  type: 'plane';
  planeKind: PlaneKind;
  gridStep: number;
  showNumbers: boolean;
  showGrid?: boolean;
  fontSize?: number;
  pitch?: number;
  yaw?: number;
}

export type BoardElement =
  | StrokeElement
  | ShapeElement
  | TextElement
  | ImageElement
  | EmbedElement
  | BezierElement
  | PolygonElement
  | SolidElement
  | CircuitElement
  | OpticElement
  | MechanicsElement
  | AtomElement
  | PlaneElement;

export type ElementType = BoardElement['type'];

export type PatternId = 'none' | 'lines' | 'grid' | 'graph' | 'dots' | 'circles' | 'isometric';

export interface PageBackground {
  color: string;
  pattern: PatternId;
  spacing: number;
}

export interface Page {
  id: string;
  name: string;
  width: number;
  height: number;
  /** Infinite pages keep a fixed width and grow in height while scrolling. */
  infinite: boolean;
  background: PageBackground;
  elements: BoardElement[];
}

export interface BoardDocument {
  version: 1;
  id: string;
  title: string;
  pages: Page[];
}

export type ToolId =
  | 'select'
  | 'lasso'
  | 'hand'
  | 'pen'
  | 'highlighter'
  | 'eraser'
  | 'shape'
  | 'bezier'
  | 'polygon'
  | 'solid'
  | 'text'
  | 'circuit'
  | 'optic'
  | 'mechanics'
  | 'atom'
  | 'plane';

export type Discipline = 'math' | 'physics' | 'chemistry' | 'general';

export interface Point {
  x: number;
  y: number;
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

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
}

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

export interface CalculatorState {
  open: boolean;
  mode: 'simple' | 'scientific';
  x: number;
  y: number;
}

