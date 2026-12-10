/**
 * Core document model.
 *
 * Everything that is persisted lives in a `BoardDocument`. Elements are plain
 * serialisable objects. The core only knows about the fields of
 * `BaseElement`; every other field belongs to the plugin that registered the
 * element type (see `src/sdk`).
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
  /** Element type registered by a plugin (e.g. `shape`, `chem.glassware`). */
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

/**
 * Any element on the board. Plugin specific fields live next to the base
 * fields; plugins describe them by extending this interface.
 */
export interface BoardElement extends BaseElement {
  [key: string]: unknown;
}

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
