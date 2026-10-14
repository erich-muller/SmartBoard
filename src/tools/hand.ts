import type { ToolHandler } from './types';

let last: { x: number; y: number } | null = null;

export const handTool: ToolHandler = {
  onDown(_ctx, e) {
    last = { x: e.clientX, y: e.clientY };
    document.body.classList.add('is-panning');
  },
  onMove(ctx, e) {
    if (!last) return;
    ctx.scroller.scrollLeft -= e.clientX - last.x;
    ctx.scroller.scrollTop -= e.clientY - last.y;
    last = { x: e.clientX, y: e.clientY };
  },
  onUp() {
    last = null;
    document.body.classList.remove('is-panning');
  },
  onCancel() {
    last = null;
    document.body.classList.remove('is-panning');
  },
};

