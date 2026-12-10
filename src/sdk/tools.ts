import { useBoard } from '../store/board';
import { snapAngle } from '../model/geometry';
import type { BoardElement, Point } from '../model/types';
import type { ToolContext, ToolHandler } from './types';
import { centeredBox, insertElement, makeElementFromTool, resolveToolProps, resolveToolStyle, type ElementBox } from './api';

export function coalesced(e: PointerEvent): PointerEvent[] {
  const list = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [];
  return list.length ? list : [e];
}

const CLICK_PX = 5;

/* ------------------------------------------------------------------------------------------------ */
/*                                    Box creation (drag a frame)                                    */
/* ------------------------------------------------------------------------------------------------ */

export interface BoxToolOptions {
  toolId: string;
  /** Size used for a simple click (and as the ratio for `aspect: 'locked'`). */
  size: (props: Record<string, unknown>) => { w: number; h: number };
  /** `shift`: Shift keeps the default ratio · `locked`: always keeps it. Default `shift`. */
  aspect?: 'shift' | 'locked';
  min?: number;
  /** Extra fields derived from the final box (e.g. polygon points). */
  finalize?: (box: ElementBox, props: Record<string, unknown>) => Record<string, unknown>;
}

/**
 * Standard behaviour for creation tools: click to place a default-sized
 * element, or drag to draw its frame (Shift keeps proportions, Alt draws
 * from the center). A live preview is shown while dragging and the new
 * element ends up selected so it can be tweaked right away.
 */
export function createBoxTool(o: BoxToolOptions): { handler: ToolHandler; createAt: (p: Point) => BoardElement } {
  let start: Point | null = null;
  const min = o.min ?? 16;

  const build = (box: ElementBox) => {
    const props = resolveToolProps(o.toolId);
    return makeElementFromTool(o.toolId, box, o.finalize?.(box, props) ?? {});
  };

  const boxFor = (a: Point, b: Point, e: PointerEvent): ElementBox => {
    const def = o.size(resolveToolProps(o.toolId));
    let dx = b.x - a.x;
    let dy = b.y - a.y;
    if (o.aspect === 'locked' || e.shiftKey) {
      const ratio = def.h / def.w;
      const w = Math.max(Math.abs(dx), Math.abs(dy) / ratio);
      dx = Math.sign(dx || 1) * w;
      dy = Math.sign(dy || 1) * w * ratio;
    }
    let w = Math.abs(dx);
    let h = Math.abs(dy);
    let x = Math.min(a.x, a.x + dx);
    let y = Math.min(a.y, a.y + dy);
    if (e.altKey) {
      w *= 2;
      h *= 2;
      x = a.x - Math.abs(dx);
      y = a.y - Math.abs(dy);
    }
    return { x, y, w: Math.max(min, w), h: Math.max(min, h) };
  };

  const createAt = (p: Point) => {
    const { w, h } = o.size(resolveToolProps(o.toolId));
    return build(centeredBox(w, h, p));
  };

  const handler: ToolHandler = {
    onDown(ctx, e) {
      start = ctx.toPage(e);
    },
    onMove(ctx, e) {
      if (!start) return;
      const p = ctx.toPage(e);
      if (Math.hypot(p.x - start.x, p.y - start.y) < CLICK_PX / ctx.zoom()) return;
      useBoard.getState().setDraft({ kind: 'preview', element: build(boxFor(start, p, e)) });
    },
    onUp(ctx, e) {
      if (!start) return;
      const p = ctx.toPage(e);
      const isClick = Math.hypot(p.x - start.x, p.y - start.y) < CLICK_PX / ctx.zoom();
      const el = isClick ? createAt(start) : build(boxFor(start, p, e));
      start = null;
      useBoard.getState().setDraft(null);
      insertElement(el);
    },
    onCancel() {
      start = null;
      useBoard.getState().setDraft(null);
    },
  };

  return { handler, createAt };
}

/* ------------------------------------------------------------------------------------------------ */
/*                                 Linear creation (drag a segment)                                  */
/* ------------------------------------------------------------------------------------------------ */

/** Rotated box from `a` to `b` with a fixed thickness. Shift snaps the angle to 15°. */
export function segmentBox(a: Point, b: Point, thickness: number, snap = false, minLength = 16): ElementBox {
  const len = Math.max(minLength, Math.hypot(b.x - a.x, b.y - a.y));
  let angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  if (snap) angle = snapAngle(angle, 15);
  const rad = (angle * Math.PI) / 180;
  const cx = a.x + (Math.cos(rad) * len) / 2;
  const cy = a.y + (Math.sin(rad) * len) / 2;
  return { x: cx - len / 2, y: cy - thickness / 2, w: len, h: thickness, rotation: angle };
}

export interface SegmentToolOptions {
  toolId: string;
  /** Default length and thickness for a simple click. */
  size: (props: Record<string, unknown>) => { w: number; h: number };
  /** Optional point snapping (e.g. circuit terminals). */
  snap?: (p: Point, ctx: ToolContext) => Point;
}

/** Click to place, or drag from one end to the other (connectors, springs, grounds…). */
export function createSegmentTool(o: SegmentToolOptions): { handler: ToolHandler; createAt: (p: Point) => BoardElement } {
  let start: Point | null = null;

  const build = (box: ElementBox) => makeElementFromTool(o.toolId, box);
  const createAt = (p: Point) => {
    const { w, h } = o.size(resolveToolProps(o.toolId));
    return build(centeredBox(w, h, p));
  };
  const snap = (p: Point, ctx: ToolContext) => (o.snap ? o.snap(p, ctx) : p);

  const handler: ToolHandler = {
    onDown(ctx, e) {
      start = snap(ctx.toPage(e), ctx);
    },
    onMove(ctx, e) {
      if (!start) return;
      const p = snap(ctx.toPage(e), ctx);
      if (Math.hypot(p.x - start.x, p.y - start.y) < CLICK_PX / ctx.zoom()) return;
      const { h } = o.size(resolveToolProps(o.toolId));
      useBoard.getState().setDraft({ kind: 'preview', element: build(segmentBox(start, p, h, e.shiftKey)) });
    },
    onUp(ctx, e) {
      if (!start) return;
      const p = snap(ctx.toPage(e), ctx);
      const isClick = Math.hypot(p.x - start.x, p.y - start.y) < CLICK_PX / ctx.zoom();
      const { h } = o.size(resolveToolProps(o.toolId));
      const el = isClick ? createAt(start) : build(segmentBox(start, p, h, e.shiftKey));
      start = null;
      useBoard.getState().setDraft(null);
      insertElement(el);
    },
    onCancel() {
      start = null;
      useBoard.getState().setDraft(null);
    },
  };

  return { handler, createAt };
}

/* ------------------------------------------------------------------------------------------------ */
/*                                 Path creation (click node by node)                                */
/* ------------------------------------------------------------------------------------------------ */

export interface PathNode {
  x: number;
  y: number;
  cpIn?: Point;
  cpOut?: Point;
}

export interface PathToolOptions {
  toolId: string;
  /** Builds the element from absolute nodes. */
  commit: (nodes: PathNode[], closed: boolean) => BoardElement | null;
  /** Clicking the first node closes the path. Default `true`. */
  closable?: boolean;
  snap?: (p: Point, ctx: ToolContext) => Point;
}

/**
 * Click to add nodes, drag while clicking to bend (Bézier handles).
 * Enter / double click finishes, Esc cancels, Backspace removes the last node.
 */
export function createPathTool(o: PathToolOptions): ToolHandler & { finish: () => void } {
  let nodes: PathNode[] = [];
  let dragging = false;

  const draft = (current: Point, closed = false) =>
    useBoard.getState().setDraft({ kind: 'path', nodes: [...nodes], current, style: resolveToolStyle(o.toolId), closed });

  const reset = () => {
    nodes = [];
    dragging = false;
    useBoard.getState().setDraft(null);
  };

  const finish = (closed = false) => {
    const list = nodes;
    reset();
    if (list.length < 2) return;
    const el = o.commit(list, closed);
    if (el) insertElement(el);
  };

  const undoNode = () => {
    if (!nodes.length) return false;
    nodes.pop();
    if (!nodes.length) useBoard.getState().setDraft(null);
    else draft(nodes[nodes.length - 1]);
    return true;
  };

  const near = (p: Point, q: Point, px: number, ctx: ToolContext) => Math.hypot(p.x - q.x, p.y - q.y) < px / ctx.zoom();
  const pointer = (ctx: ToolContext, e: PointerEvent) => (o.snap ? o.snap(ctx.toPage(e), ctx) : ctx.toPage(e));

  return {
    finish: () => finish(false),
    onDown(ctx, e) {
      const p = pointer(ctx, e);
      if (nodes.length >= 2) {
        if (o.closable !== false && near(p, nodes[0], 18, ctx)) return finish(true);
        if (near(p, nodes[nodes.length - 1], 14, ctx)) return finish(false);
      }
      nodes.push({ x: p.x, y: p.y });
      dragging = true;
      draft(p);
    },
    onMove(ctx, e) {
      if (!nodes.length) return;
      const p = pointer(ctx, e);
      if (dragging) {
        const last = nodes[nodes.length - 1];
        const dx = p.x - last.x;
        const dy = p.y - last.y;
        if (Math.hypot(dx, dy) > 3) {
          last.cpOut = { x: dx, y: dy };
          last.cpIn = { x: -dx, y: -dy };
        }
      }
      const closing = o.closable !== false && nodes.length >= 2 && near(p, nodes[0], 18, ctx);
      draft(closing ? { x: nodes[0].x, y: nodes[0].y } : p, closing);
    },
    onUp() {
      dragging = false;
    },
    onCancel: reset,
    onDoubleClick() {
      if (!nodes.length) return false;
      finish(false);
      return true;
    },
    onKeyDown(e) {
      if (!nodes.length) return false;
      if (e.key === 'Enter') finish(false);
      else if (e.key === 'Escape') reset();
      else if (e.key === 'Backspace' || e.key === 'Delete' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z')) undoNode();
      else return false;
      return true;
    },
    onDeactivate: () => finish(false),
  };
}

/* ------------------------------------------------------------------------------------------------ */
/*                              Chained segments (continuous assembly)                               */
/* ------------------------------------------------------------------------------------------------ */

export interface ChainToolOptions {
  toolId: string;
  /** Thickness of the segment box (its length comes from the pointer). */
  thickness: (props: Record<string, unknown>) => number;
  /** Point snapping (e.g. circuit terminals). */
  snap?: (p: Point, ctx: ToolContext) => Point;
  /** Keys that change the tool options mid-chain (e.g. digits picking a component). */
  onKey?: (e: KeyboardEvent) => boolean;
}

/** End point of a segment box built from `a`. */
function segmentEnd(a: Point, box: ElementBox): Point {
  const rad = ((box.rotation ?? 0) * Math.PI) / 180;
  return { x: a.x + Math.cos(rad) * box.w, y: a.y + Math.sin(rad) * box.w };
}

/**
 * Builds connected segments one after another without leaving the tool: each
 * click (or drag) places a segment from the previous end point. Clicking the
 * last point again, double-clicking, Escape or closing on the first point ends
 * the chain. Elements are added without selecting them so the tool stays active.
 */
export function createChainTool(o: ChainToolOptions): ToolHandler {
  let anchor: Point | null = null;
  let first: Point | null = null;
  let down: Point | null = null;

  const snap = (p: Point, ctx: ToolContext) => (o.snap ? o.snap(p, ctx) : p);
  const near = (a: Point, b: Point, px: number, ctx: ToolContext) => Math.hypot(a.x - b.x, a.y - b.y) < px / ctx.zoom();
  const box = (a: Point, b: Point, shift: boolean) =>
    segmentBox(a, b, o.thickness(resolveToolProps(o.toolId)), shift);

  const end = () => {
    anchor = first = down = null;
    useBoard.getState().setDraft(null);
  };

  const preview = (a: Point, b: Point, shift: boolean) =>
    useBoard.getState().setDraft({ kind: 'preview', element: makeElementFromTool(o.toolId, box(a, b, shift)) });

  const commit = (a: Point, b: Point, shift: boolean, ctx: ToolContext) => {
    const bx = box(a, b, shift);
    useBoard.getState().addElements([makeElementFromTool(o.toolId, bx)]);
    const next = segmentEnd(a, bx);
    if (first && near(next, first, 6, ctx)) return end();
    anchor = next;
    first ??= a;
    useBoard.getState().setDraft(null);
  };

  /** A drag that starts away from the current end starts a new chain. */
  const startOf = (ctx: ToolContext) => (anchor && down && !near(down, anchor, 16, ctx) ? down : anchor ?? down);

  return {
    onDown(ctx, e) {
      down = snap(ctx.toPage(e), ctx);
    },
    onMove(ctx, e) {
      const p = snap(ctx.toPage(e), ctx);
      const dragged = down && !near(down, p, CLICK_PX, ctx);
      const a = dragged ? startOf(ctx) : anchor;
      if (a && !near(a, p, CLICK_PX, ctx)) preview(a, p, e.shiftKey);
    },
    onHover(ctx, e) {
      if (!anchor) return;
      const p = snap(ctx.toPage(e), ctx);
      if (!near(anchor, p, CLICK_PX, ctx)) preview(anchor, p, e.shiftKey);
    },
    onUp(ctx, e) {
      if (!down) return;
      const p = snap(ctx.toPage(e), ctx);
      const dragged = !near(down, p, CLICK_PX, ctx);
      if (dragged) {
        const a = startOf(ctx)!;
        if (a !== anchor) first = null;
        commit(a, p, e.shiftKey, ctx);
      } else if (!anchor) {
        anchor = first = p;
      } else if (near(anchor, p, CLICK_PX * 2, ctx)) {
        end();
      } else {
        commit(anchor, p, e.shiftKey, ctx);
      }
      down = null;
    },
    onCancel: end,
    onDoubleClick() {
      end();
      return true;
    },
    onKeyDown(e) {
      if (e.key === 'Escape' && anchor) {
        end();
        return true;
      }
      return o.onKey?.(e) ?? false;
    },
    onDeactivate: end,
  };
}

/* ------------------------------------------------------------------------------------------------ */
/*                                     Variants (one tool, many modes)                               */
/* ------------------------------------------------------------------------------------------------ */

/**
 * Routes a tool's events to one of several handlers chosen by its current
 * options (e.g. a "circuit" tool where the wire is drawn node by node and the
 * other components are dragged as segments). `onDeactivate` reaches all of them.
 */
export function switchHandler(pick: () => ToolHandler, all: ToolHandler[]): ToolHandler {
  return {
    onDown: (ctx, e) => pick().onDown(ctx, e),
    onMove: (ctx, e) => pick().onMove(ctx, e),
    onUp: (ctx, e) => pick().onUp(ctx, e),
    onCancel: (ctx) => pick().onCancel?.(ctx),
    onHover: (ctx, e) => pick().onHover?.(ctx, e),
    onDoubleClick: (ctx, e) => pick().onDoubleClick?.(ctx, e) ?? false,
    onKeyDown: (e) => pick().onKeyDown?.(e) ?? false,
    onDeactivate: () => all.forEach((h) => h.onDeactivate?.()),
  };
}
