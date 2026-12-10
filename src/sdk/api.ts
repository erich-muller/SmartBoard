import { useBoard, getPage, type BoardState } from '../store/board';
import { BASE_STYLE, uid } from '../model/defaults';
import { getElementDef, getTool } from '../core/registry';
import { viewport } from '../canvas/viewport';
import type { BoardElement, Point, Style } from '../model/types';

/* ------------------------------------- Tool configuration ------------------------------------- */

/** Effective style of a tool: base style ← tool defaults ← user overrides. */
export function resolveToolStyle(toolId: string, state: Pick<BoardState, 'toolStyles'> = useBoard.getState()): Style {
  return { ...BASE_STYLE, ...getTool(toolId)?.defaultStyle, ...state.toolStyles[toolId] };
}

/** Effective options of a tool: tool default props ← user overrides. */
export function resolveToolProps<T extends Record<string, unknown> = Record<string, unknown>>(
  toolId: string,
  state: Pick<BoardState, 'toolProps'> = useBoard.getState(),
): T {
  return { ...getTool(toolId)?.defaultProps, ...state.toolProps[toolId] } as T;
}

export function useToolStyle(toolId: string): Style {
  const overrides = useBoard((s) => s.toolStyles[toolId]);
  return { ...BASE_STYLE, ...getTool(toolId)?.defaultStyle, ...overrides };
}

export function useToolProps<T extends Record<string, unknown> = Record<string, unknown>>(toolId: string): T {
  const overrides = useBoard((s) => s.toolProps[toolId]);
  return { ...getTool(toolId)?.defaultProps, ...overrides } as T;
}

/* ---------------------------------------- Elements -------------------------------------------- */

export interface ElementBox {
  x: number;
  y: number;
  w: number;
  h: number;
  rotation?: number;
}

/** Builds an element of `type` with the given box, style and plugin fields. */
export function makeElement<E extends BoardElement = BoardElement>(
  type: string,
  box: ElementBox,
  style: Style,
  props: Record<string, unknown> = {},
): E {
  return {
    ...props,
    id: uid(),
    type,
    x: box.x,
    y: box.y,
    w: box.w,
    h: box.h,
    rotation: box.rotation ?? 0,
    style: { ...style },
  } as E;
}

/** Builds an element from a tool's current style and options. */
export function makeElementFromTool<E extends BoardElement = BoardElement>(
  toolId: string,
  box: ElementBox,
  extra: Record<string, unknown> = {},
): E {
  const tool = getTool(toolId);
  const type = tool?.element ?? toolId;
  return makeElement<E>(type, box, resolveToolStyle(toolId), { ...resolveToolProps(toolId), ...extra });
}

/** Adds an element, selects it and switches to the selection tool so it can be adjusted. */
export function insertElement(el: BoardElement, opts: { select?: boolean } = {}) {
  const s = useBoard.getState();
  s.addElements([el], { select: opts.select !== false });
  if (opts.select !== false) {
    s.setTool('select');
    s.setSelection([el.id]);
  }
}

/** Box of size w×h centered at `at` (or at the viewport center). */
export function centeredBox(w: number, h: number, at?: Point): ElementBox {
  const c = at ?? viewport.center();
  return { x: Math.round(c.x - w / 2), y: Math.round(c.y - h / 2), w, h };
}

export function viewportCenter(): Point {
  return viewport.center();
}

export function getElementLabel(el: BoardElement): string {
  return getElementDef(el.type)?.label ?? el.type;
}

export { useBoard, getPage };
