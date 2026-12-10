import { useBoard } from '../../store/board';
import type { BoardElement, Point } from '../../model/types';
import { generateRegularPolygon, nodesBounds } from '../../lib/curves';
import type { ToolHandler } from '../../sdk/types';
import { centeredBox, insertElement, makeElement, resolveToolProps, resolveToolStyle, type ElementBox } from '../../sdk/api';
import { createPathTool, segmentBox, switchHandler } from '../../sdk/tools';
import { isLinearShape, type CurveElement, type PolygonElement, type ShapeElement, type ShapeKind } from './types';

export type ShapeToolKind = ShapeKind | 'polygon' | 'curve';

interface ShapeToolProps extends Record<string, unknown> {
  kind: ShapeToolKind;
  sides: number;
}

const DEFAULT_SIZE = 140;
const CLICK_PX = 5;

export function lineBoxHeight(sw: number) {
  return Math.max(28, sw * 6);
}

function props(): ShapeToolProps {
  return resolveToolProps<ShapeToolProps>('shape');
}

function buildShape(kind: ShapeToolKind, box: ElementBox, sides: number): BoardElement {
  const style = resolveToolStyle('shape');
  if (kind === 'polygon') {
    return makeElement<PolygonElement>('polygon', box, style, {
      sides,
      isRegular: true,
      points: generateRegularPolygon(sides, box.w, box.h),
    });
  }
  const isLine = isLinearShape(kind as ShapeKind);
  return makeElement<ShapeElement>('shape', box, isLine ? { ...style, fill: 'transparent' } : style, { shape: kind });
}

function defaultBox(kind: ShapeToolKind, at: Point): ElementBox {
  if (isLinearShape(kind as ShapeKind)) return centeredBox(DEFAULT_SIZE, lineBoxHeight(resolveToolStyle('shape').strokeWidth), at);
  return centeredBox(DEFAULT_SIZE, kind === 'triangle' ? Math.round(DEFAULT_SIZE * 0.87) : DEFAULT_SIZE, at);
}

function dragBox(kind: ShapeToolKind, a: Point, b: Point, e: PointerEvent): ElementBox {
  if (isLinearShape(kind as ShapeKind)) {
    // Alt draws from the center.
    const from = e.altKey ? { x: 2 * a.x - b.x, y: 2 * a.y - b.y } : a;
    return segmentBox(from, b, lineBoxHeight(resolveToolStyle('shape').strokeWidth), e.shiftKey, 4);
  }
  let dx = b.x - a.x;
  let dy = b.y - a.y;
  if (e.shiftKey) {
    const m = Math.max(Math.abs(dx), Math.abs(dy));
    dx = Math.sign(dx || 1) * m;
    dy = Math.sign(dy || 1) * m;
  }
  if (e.altKey) return { x: a.x - Math.abs(dx), y: a.y - Math.abs(dy), w: Math.max(4, Math.abs(dx) * 2), h: Math.max(4, Math.abs(dy) * 2) };
  return { x: Math.min(a.x, a.x + dx), y: Math.min(a.y, a.y + dy), w: Math.max(4, Math.abs(dx)), h: Math.max(4, Math.abs(dy)) };
}

/* ----------------------------------------- Curve sub-tool ---------------------------------------- */

const curveTool = createPathTool({
  toolId: 'shape',
  commit(nodes, closed) {
    const box = nodesBounds(nodes);
    return makeElement<CurveElement>('bezier', box, resolveToolStyle('shape'), {
      closed,
      nodes: nodes.map((n) => ({
        x: +(n.x - box.x).toFixed(2),
        y: +(n.y - box.y).toFixed(2),
        cpIn: n.cpIn ? { ...n.cpIn } : undefined,
        cpOut: n.cpOut ? { ...n.cpOut } : undefined,
      })),
    });
  },
});

/* ----------------------------------------- Frame sub-tool ---------------------------------------- */

let start: Point | null = null;

const frameTool: ToolHandler = {
  onDown(ctx, e) {
    start = ctx.toPage(e);
  },
  onMove(ctx, e) {
    if (!start) return;
    const p = ctx.toPage(e);
    if (Math.hypot(p.x - start.x, p.y - start.y) < CLICK_PX / ctx.zoom()) return;
    const { kind, sides } = props();
    useBoard.getState().setDraft({ kind: 'preview', element: buildShape(kind, dragBox(kind, start, p, e), sides) });
  },
  onUp(ctx, e) {
    if (!start) return;
    const p = ctx.toPage(e);
    const { kind, sides } = props();
    const isClick = Math.hypot(p.x - start.x, p.y - start.y) < CLICK_PX / ctx.zoom();
    const el = buildShape(kind, isClick ? defaultBox(kind, start) : dragBox(kind, start, p, e), sides);
    start = null;
    useBoard.getState().setDraft(null);
    insertElement(el);
  },
  onCancel() {
    start = null;
    useBoard.getState().setDraft(null);
  },
};

/* --------------------------------------------- Shape tool ---------------------------------------- */

const current = (): ToolHandler => (props().kind === 'curve' ? curveTool : frameTool);

export const shapeHandler: ToolHandler = switchHandler(current, [frameTool, curveTool]);

export function createShapeAt(p: Point): BoardElement | null {
  const { kind, sides } = props();
  if (kind === 'curve') return null;
  return buildShape(kind, defaultBox(kind, p), sides);
}

/** Switching the variant while a curve is in progress commits it. */
export function onShapeKindChange() {
  curveTool.finish();
}
