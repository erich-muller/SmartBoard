import type { Point } from '../model/types';

export interface ToolContext {
  toPage: (ev: { clientX: number; clientY: number }) => Point;
  zoom: () => number;
  scroller: HTMLElement;
}

/**
 * A tool reacts to pointer gestures on the board. Tools are stateless from the
 * outside: they read/write the board store directly. Register new tools in
 * `tools/index.ts`.
 */
export interface ToolHandler {
  onDown: (ctx: ToolContext, e: PointerEvent) => void;
  onMove: (ctx: ToolContext, e: PointerEvent) => void;
  onUp: (ctx: ToolContext, e: PointerEvent) => void;
  /** Called when a gesture is aborted (e.g. a second finger starts a pinch). */
  onCancel?: (ctx: ToolContext) => void;
}

export function coalesced(e: PointerEvent): PointerEvent[] {
  const list = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [];
  return list.length ? list : [e];
}

