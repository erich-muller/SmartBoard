import { useBoard } from '../store/board';
import { uid } from '../model/defaults';
import type { Point, SolidElement } from '../model/types';
import type { ToolHandler } from './types';

let start: Point | null = null;
let currentId: string | null = null;

function makeSolidBox(a: Point, b: Point, shift: boolean, alt: boolean) {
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

  return { x, y, w: Math.max(30, w), h: Math.max(30, h) };
}

export const solidTool: ToolHandler = {
  onDown(ctx, e) {
    const s = useBoard.getState();
    start = ctx.toPage(e);
    const box = makeSolidBox(start, start, false, false);
    const kind = s.solidKind || 'prism';
    const sides = kind === 'prism' || kind === 'pyramid' ? 4 : 4;

    const el: SolidElement = {
      id: uid(),
      type: 'solid',
      solidKind: kind,
      sides,
      radius: 80,
      height: 180,
      tiltX: 20,
      tiltY: 25,
      showHiddenLines: true,
      x: box.x,
      y: box.y,
      w: box.w,
      h: box.h,
      rotation: 0,
      style: { ...s.toolStyles.solid },
    };

    currentId = el.id;
    s.addElements([el]);
  },

  onMove(ctx, e) {
    if (!start || !currentId) return;
    const s = useBoard.getState();
    const p = ctx.toPage(e);
    const box = makeSolidBox(start, p, e.shiftKey, e.altKey);
    s.updateElements([currentId], {
      x: box.x,
      y: box.y,
      w: box.w,
      h: box.h,
      radius: box.w / 2,
      height: box.h,
    });
  },

  onUp(ctx, e) {
    if (!start || !currentId) return;
    const s = useBoard.getState();
    const p = ctx.toPage(e);
    const dist = Math.hypot(p.x - start.x, p.y - start.y);

    if (dist < 4 / ctx.zoom()) {
      const w = 180;
      const h = 220;
      s.updateElements([currentId], {
        x: start.x - w / 2,
        y: start.y - h / 2,
        w,
        h,
        radius: w / 2,
        height: h,
      });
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

