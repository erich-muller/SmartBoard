/**
 * SmartBoard plugin contract.
 *
 * A plugin is a plain object that contributes any combination of:
 *  - element types   (what can live on the board and how it renders/edits)
 *  - tools           (toolbar buttons: pointer modes, one-shot actions, toggles)
 *  - workspaces      (discipline presets that pick which tools show up)
 *  - panels          (floating UI, either over the app or inside the page)
 *  - commands        (keyboard shortcuts)
 *  - snappers        (pointer snapping used by drawing tools)
 *
 * Built-in features are implemented with exactly the same API, so the
 * folders in `src/plugins` double as reference implementations.
 */
import type { ComponentType } from 'react';
import type { BoardElement, Point, Style, StyleKey } from '../model/types';

export type IconComponent = ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;

/* ---------------------------------------------------------------------------------------------- */
/*                                             Fields                                             */
/* ---------------------------------------------------------------------------------------------- */

export interface FieldOption {
  value: string | number;
  label: string;
  icon?: IconComponent;
}

/**
 * Declarative description of an editable property. The same field list is
 * used to configure a creation tool *before* creating an element and to edit
 * the element *after* it exists — the inspector renders both.
 */
export interface Field<E = BoardElement> {
  /** Name of the element property (top-level field of the element). */
  key: string;
  label: string;
  type: 'choice' | 'select' | 'number' | 'slider' | 'toggle' | 'color' | 'text';
  /** `choice` renders a segmented icon group, `select` a compact dropdown. */
  options?: FieldOption[];
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  placeholder?: string;
  /** Icon shown for toggles and as a compact label. */
  icon?: IconComponent;
  /** Moved into the inspector "more" popover to keep the bar short. */
  advanced?: boolean;
  /** Hide the field depending on the current values. */
  visible?: (values: Partial<E>) => boolean;
  /**
   * Custom patch when the value changes on an existing element (e.g. a
   * polygon must regenerate its points when `sides` changes). For tool
   * options it receives the options and may return extra option changes.
   */
  apply?: (el: E, value: unknown) => Partial<E>;
  /** Formats the value next to sliders. */
  format?: (value: number) => string;
}

/* ---------------------------------------------------------------------------------------------- */
/*                                            Elements                                            */
/* ---------------------------------------------------------------------------------------------- */

export interface ElementRenderProps<E = BoardElement> {
  el: E;
  editing: boolean;
  interacting: boolean;
}

export interface HandleDragArgs<E = BoardElement> {
  /** Snapshot of the element when the drag started. */
  el: E;
  /** Pointer in element-local coordinates (un-rotated, relative to x/y). */
  local: Point;
  /** Pointer in page coordinates. */
  page: Point;
  event: PointerEvent;
  zoom: number;
  /** Other elements of the page, useful for snapping. */
  elements: BoardElement[];
}

/** A draggable handle attached to an element (e.g. a liquid level). */
export interface ElementHandle<E = BoardElement> {
  id: string;
  /** Position in element-local coordinates. */
  x: number;
  y: number;
  title?: string;
  /** Small read-out rendered next to the handle while selected. */
  label?: string;
  cursor?: string;
  variant?: 'round' | 'square' | 'diamond';
  drag: (args: HandleDragArgs<E>) => Partial<E> | void;
  /** Called after the drag; may return a normalising patch. */
  end?: (el: E) => Partial<E> | void;
}

/** Enables the generic vertex editor (double-click to edit points). */
export interface VertexSpec<E = BoardElement> {
  get: (el: E) => Point[];
  set: (el: E, points: Point[]) => Partial<E>;
  closed: (el: E) => boolean;
  min: number;
  /** Snap a moved vertex to right angles with its neighbours. */
  snapRightAngles?: boolean;
  /** Recomputes the bounding box after editing. */
  normalize?: (el: E) => Partial<E> | null;
}

export type ResizeDir = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

export interface ElementDef<E = BoardElement> {
  type: string;
  label: string;
  icon?: IconComponent;
  render: ComponentType<ElementRenderProps<E>>;
  /** Style attributes exposed in the inspector. */
  styleKeys?: StyleKey[];
  /**
   * free: any ratio (shift keeps ratio) · aspect: corners keep ratio ·
   * text: width reflows, corners scale font · none: no resize handles.
   */
  resize?: 'free' | 'aspect' | 'text' | 'none';
  /** Restrict which resize handles are shown. */
  resizeHandles?: (el: E) => ResizeDir[];
  /** Default `true`. */
  rotatable?: boolean;
  /** Height follows the rendered content (text boxes). */
  autoHeight?: boolean;
  fields?: Field<E>[];
  handles?: (el: E) => ElementHandle<E>[];
  /** Keep inner geometry in sync when the box is resized. */
  scale?: (el: E, sx: number, sy: number, info: { corner: boolean }) => Partial<E>;
  vertices?: VertexSpec<E>;
  /** Double click on the element. Default: vertex edit / text edit / interact. */
  onDoubleClick?: (el: E) => void;
  /** The eraser removes it. */
  erasable?: boolean;
  /** Supports in-place editing; empty elements are removed when editing ends. */
  editable?: { isEmpty: (el: E) => boolean };
  /** Has an "interact" mode (embedded pages). */
  interactive?: boolean;
  /** Extra controls appended to the inspector for a single selected element. */
  inspector?: ComponentType<{ el: E }>;
  /** Local sample points used by lasso selection. */
  outline?: (el: E) => Point[];
}

/* ---------------------------------------------------------------------------------------------- */
/*                                              Tools                                             */
/* ---------------------------------------------------------------------------------------------- */

export interface ToolContext {
  toPage: (ev: { clientX: number; clientY: number }) => Point;
  zoom: () => number;
  scroller: HTMLElement;
}

/** Pointer behaviour of a tool while it is the active mode. */
export interface ToolHandler {
  onDown: (ctx: ToolContext, e: PointerEvent) => void;
  onMove: (ctx: ToolContext, e: PointerEvent) => void;
  onUp: (ctx: ToolContext, e: PointerEvent) => void;
  /** Pointer moving over the page with no button pressed (mouse and pen only). */
  onHover?: (ctx: ToolContext, e: PointerEvent) => void;
  /** Gesture aborted (e.g. a second finger starts a pinch). */
  onCancel?: (ctx: ToolContext) => void;
  /** Return `true` to consume the double click. */
  onDoubleClick?: (ctx: ToolContext, e: MouseEvent) => boolean;
  /** Keys while the tool is active (Enter, Escape, Backspace, Ctrl+Z). Return `true` to consume. */
  onKeyDown?: (e: KeyboardEvent) => boolean;
  /** The user switched to another tool. */
  onDeactivate?: () => void;
}

export type ToolKind = 'navigate' | 'draw' | 'create' | 'aid';

/**
 * A toolbar entry. Exactly one of `handler` (pointer mode), `run` (one-shot
 * action) or `toggle` (aid that opens/closes something) is expected.
 *
 * - `create` tools produce elements that stay editable: their options are the
 *   same `fields` used by the element inspector.
 * - `aid` tools (rulers, calculators, references…) do not produce elements.
 */
export interface ToolDef {
  id: string;
  label: string;
  icon: IconComponent;
  /** React hook returning an icon that reflects the current options (e.g. the chosen shape). */
  useIcon?: () => IconComponent;
  kind: ToolKind;
  /** Single key, e.g. `p`. */
  shortcut?: string;
  handler?: ToolHandler;
  run?: () => void;
  toggle?: () => void;
  /** React hook telling whether a toggle tool is on. */
  useActive?: () => boolean;
  /** Element type created by this tool (inspector preview + styles). */
  element?: string;
  /** Options shown while the tool is active. Defaults to the element fields. */
  fields?: Field[];
  /** Style controls while the tool is active. Defaults to the element style keys. */
  styleKeys?: StyleKey[];
  defaultStyle?: Partial<Style>;
  defaultProps?: Record<string, unknown>;
  /** Creates an element at a page point (drag & drop from the toolbar). */
  createAt?: (p: Point) => BoardElement | null;
  /** CSS cursor while active. */
  cursor?: string;
  /** Not shown in the toolbar (still reachable by shortcut). */
  hidden?: boolean;
  /**
   * Workspaces that show this tool in addition to the ones listing it in
   * `Workspace.tools` (`'*'` for all). Lets a plugin extend existing areas.
   */
  workspaces?: string[];
}

/* ---------------------------------------------------------------------------------------------- */
/*                                             Plugins                                            */
/* ---------------------------------------------------------------------------------------------- */

export interface Workspace {
  id: string;
  label: string;
  icon: IconComponent;
  /** Tool ids appended after the core tools, in order. Unknown ids are ignored. */
  tools: string[];
  order?: number;
}

export interface PanelDef {
  id: string;
  /** `app`: floating over the interface · `page`: inside the zoomed page. */
  layer: 'app' | 'page';
  component: ComponentType;
}

export interface Command {
  id: string;
  label: string;
  /** e.g. `mod+shift+k`, `l`, `?` */
  shortcut: string;
  run: () => void;
}

/** Handles data dropped (or pasted) on the page. Return `true` when consumed. */
export type DropHandler = (data: DataTransfer, at: Point) => boolean;

export type SnapPhase = 'start' | 'move' | 'end';
/** Adjusts a drawing point in page coordinates (e.g. along a ruler edge). */
export type PointSnapper = (p: Point, phase: SnapPhase) => Point;

export interface Plugin {
  id: string;
  name: string;
  version?: string;
  description?: string;
  author?: string;
  /** Required plugins cannot be disabled by the user. */
  required?: boolean;
  elements?: ElementDef<any>[];
  tools?: ToolDef[];
  workspaces?: Workspace[];
  panels?: PanelDef[];
  commands?: Command[];
  snappers?: PointSnapper[];
  dropHandlers?: DropHandler[];
  /** Runs once when the plugin is registered. May return a cleanup. */
  setup?: () => void | (() => void);
}
