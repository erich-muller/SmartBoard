import type { ToolHandler } from '../sdk/types';

let last: { x: number; y: number } | null = null;

/** Pans the viewport. Also used for Space+drag and middle-button drag. */
export const handHandler: ToolHandler = {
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
