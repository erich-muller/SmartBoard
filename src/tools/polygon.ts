import { useBoard } from '../store/board';
import { uid } from '../model/defaults';
import { generateRegularPolygon } from '../lib/curves';
import type { Point, PolygonElement } from '../model/types';
import type { ToolHandler } from './types';

let start: Point | null = null;
let currentId: string | null = null;

function makePolygon(
  sides: number,
  a: Point,
  b: Point,
  shift: boolean,
  alt: boolean,
): { x: number; y: number; w: number; h: number; points: Point[] } {
  let dx = b.x - a.x;
  let dy = b.y - a.y;

  if (shift) {
    const m = Math.max(Math.abs(dx), Math.abs(dy));
    dx = Math.sign(dx || 1) * m;
    dy = Math.sign(dy || 1) * m;
  }

  let w = Math.abs(dx);
  let h = Math.abs(dy);
  let x = Math.min(a.x, a.x + dx);
  let y = Math.min(a.y, a.y + dy);

  if (alt) {
    w *= 2;
    h *= 2;
    x = a.x - Math.abs(dx);
    y = a.y - Math.abs(dy);
  }

  w = Math.max(10, w);
  h = Math.max(10, h);
  const points = generateRegularPolygon(sides, w, h);

  return { x, y, w, h, points };
}

export const polygonTool: ToolHandler = {
  onDown(ctx, e) {
    const s = useBoard.getState();
    start = ctx.toPage(e);
    const sides = s.polygonSides || 5;
    const geom = makePolygon(sides, start, start, false, false);

    const el: PolygonElement = {
      id: uid(),
      type: 'polygon',
      sides,
      isRegular: true,
      x: geom.x,
      y: geom.y,
      w: geom.w,
      h: geom.h,
      rotation: 0,
      style: { ...s.toolStyles.polygon },
      points: geom.points,
    };

    currentId = el.id;
    s.addElements([el]);
  },

  onMove(ctx, e) {
    if (!start || !currentId) return;
    const s = useBoard.getState();
    const p = ctx.toPage(e);
    const sides = s.polygonSides || 5;
    const geom = makePolygon(sides, start, p, e.shiftKey, e.altKey);
    s.updateElements([currentId], geom);
  },

  onUp(ctx, e) {
    if (!start || !currentId) return;
    const s = useBoard.getState();
    const p = ctx.toPage(e);
    const dist = Math.hypot(p.x - start.x, p.y - start.y);

    // If click without dragging: default 160x160 regular polygon
    if (dist < 4 / ctx.zoom()) {
      const sides = s.polygonSides || 5;
      const size = 160;
      const geom = {
        x: start.x - size / 2,
        y: start.y - size / 2,
        w: size,
        h: size,
        points: generateRegularPolygon(sides, size, size),
      };
      s.updateElements([currentId], geom);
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

