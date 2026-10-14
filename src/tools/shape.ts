import { useBoard } from '../store/board';
import { uid } from '../model/defaults';
import { snapAngle } from '../model/geometry';
import type { Point, ShapeElement, ShapeKind } from '../model/types';
import type { ToolHandler } from './types';

let start: Point | null = null;
let currentId: string | null = null;
let kind: ShapeKind = 'rect';

const isLinear = (k: ShapeKind) => k === 'line' || k === 'arrow' || k === 'double-arrow';

export function lineBoxHeight(sw: number) {
  return Math.max(28, sw * 6);
}

function geometryFor(k: ShapeKind, a: Point, b: Point, sw: number, shift: boolean, alt: boolean) {
  if (isLinear(k)) {
    let angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
    let len = Math.hypot(b.x - a.x, b.y - a.y);
    if (shift) angle = snapAngle(angle, 15);
    if (alt) len *= 2;
    const end = alt ? a : { x: a.x + Math.cos((angle * Math.PI) / 180) * len / 2, y: a.y + Math.sin((angle * Math.PI) / 180) * len / 2 };
    const h = lineBoxHeight(sw);
    return { x: end.x - len / 2, y: end.y - h / 2, w: len, h, rotation: angle };
  }
  let dx = b.x - a.x;
  let dy = b.y - a.y;
  if (shift) {
    const m = Math.max(Math.abs(dx), Math.abs(dy));
    dx = Math.sign(dx || 1) * m;
    dy = Math.sign(dy || 1) * m;
  }
  if (alt) return { x: a.x - Math.abs(dx), y: a.y - Math.abs(dy), w: Math.abs(dx) * 2, h: Math.abs(dy) * 2, rotation: 0 };
  return { x: Math.min(a.x, a.x + dx), y: Math.min(a.y, a.y + dy), w: Math.abs(dx), h: Math.abs(dy), rotation: 0 };
}

export const shapeTool: ToolHandler = {
  onDown(ctx, e) {
    const s = useBoard.getState();
    start = ctx.toPage(e);
    kind = s.shapeKind;
    const style = { ...s.toolStyles.shape };
    const el: ShapeElement = {
      id: uid(),
      type: 'shape',
      shape: kind,
      style,
      ...geometryFor(kind, start, start, style.strokeWidth, false, false),
    };
    currentId = el.id;
    s.addElements([el]);
  },
  onMove(ctx, e) {
    if (!start || !currentId) return;
    const s = useBoard.getState();
    const p = ctx.toPage(e);
    const sw = s.toolStyles.shape.strokeWidth;
    s.updateElements([currentId], geometryFor(kind, start, p, sw, e.shiftKey, e.altKey));
  },
  onUp(ctx, e) {
    if (!start || !currentId) return;
    const s = useBoard.getState();
    const p = ctx.toPage(e);
    const dist = Math.hypot(p.x - start.x, p.y - start.y);
    if (dist < 4 / ctx.zoom()) {
      // A simple click creates a default-sized shape.
      const sw = s.toolStyles.shape.strokeWidth;
      const size = 140;
      const g = isLinear(kind)
        ? { x: start.x - size / 2, y: start.y - lineBoxHeight(sw) / 2, w: size, h: lineBoxHeight(sw), rotation: 0 }
        : { x: start.x - size / 2, y: start.y - size / 2, w: size, h: kind === 'triangle' ? size * 0.87 : size, rotation: 0 };
      s.updateElements([currentId], g);
    }
    start = null;
    currentId = null;
  },
  onCancel() {
    if (currentId) useBoard.getState().deleteElements([currentId], { history: false });
    start = null;
    currentId = null;
  },
};

