import { useBoard } from '../store/board';
import { uid } from '../model/defaults';
import type { PlaneElement, PlaneKind, Point } from '../model/types';
import type { ToolHandler } from './types';

let start: Point | null = null;
let currentId: string | null = null;
let kind: PlaneKind = 'xy';

function geometryFor(a: Point, b: Point, shift: boolean) {
  let dx = b.x - a.x;
  let dy = b.y - a.y;
  if (shift) {
    const m = Math.max(Math.abs(dx), Math.abs(dy));
    dx = Math.sign(dx || 1) * m;
    dy = Math.sign(dy || 1) * m;
  }
  const w = Math.max(120, Math.abs(dx));
  const h = Math.max(120, Math.abs(dy));
  return {
    x: dx < 0 ? a.x - w : a.x,
    y: dy < 0 ? a.y - h : a.y,
    w,
    h,
    rotation: 0,
  };
}

export const planeTool: ToolHandler = {
  onDown(ctx, e) {
    const s = useBoard.getState();
    start = ctx.toPage(e);
    kind = s.planeKind || 'xy';
    const style = { ...s.toolStyles.plane };

    const el: PlaneElement = {
      id: uid(),
      type: 'plane',
      planeKind: kind,
      x: start.x,
      y: start.y,
      w: 1,
      h: 1,
      rotation: 0,
      style,
      gridStep: kind === 'xyz' ? 45 : 40,
      showNumbers: true,
      showGrid: true,
      fontSize: 12,
      pitch: 25,
      yaw: 35,
    };

    currentId = el.id;
    s.addElements([el]);
  },

  onMove(ctx, e) {
    if (!start || !currentId) return;
    const s = useBoard.getState();
    const p = ctx.toPage(e);
    s.updateElements([currentId], geometryFor(start, p, e.shiftKey));
  },

  onUp(ctx, e) {
    if (!start || !currentId) return;
    const s = useBoard.getState();
    const p = ctx.toPage(e);
    const moved = Math.hypot(p.x - start.x, p.y - start.y) > 8;

    if (!moved) {
      // Single click: place nicely sized coordinate plane
      const defaultSize = kind === 'xyz' ? 340 : 320;
      s.updateElements([currentId], {
        x: Math.round(start.x - defaultSize / 2),
        y: Math.round(start.y - defaultSize / 2),
        w: defaultSize,
        h: defaultSize,
      });
    }

    s.setSelection([currentId]);
    s.pushHistory();
    currentId = null;
    start = null;
  },

  onCancel() {
    if (currentId) {
      useBoard.getState().deleteElements([currentId], { history: false });
    }
    currentId = null;
    start = null;
  },
};

