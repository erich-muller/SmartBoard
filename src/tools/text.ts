import { useBoard } from '../store/board';
import { uid } from '../model/defaults';
import type { Point, TextElement } from '../model/types';
import type { ToolHandler } from './types';

let start: Point | null = null;

export function createTextAt(p: Point, width = 360, text = ''): TextElement {
  const s = useBoard.getState();
  const style = { ...s.toolStyles.text };
  return {
    id: uid(),
    type: 'text',
    x: p.x,
    y: p.y,
    w: width,
    h: style.fontSize * 1.6,
    rotation: 0,
    style,
    text,
  };
}

let editTarget: string | null = null;

export const textTool: ToolHandler = {
  onDown(ctx, e) {
    const target = e.target as HTMLElement;
    editTarget = target.closest<HTMLElement>('.el-text')?.dataset.elementId ?? null;
    start = editTarget ? null : ctx.toPage(e);
  },
  onMove() {},
  onUp(ctx, e) {
    if (editTarget) {
      const id = editTarget;
      editTarget = null;
      requestAnimationFrame(() => useBoard.getState().beginEdit(id));
      return;
    }
    if (!start) return;
    const s = useBoard.getState();
    const p = ctx.toPage(e);
    const dragW = Math.abs(p.x - start.x);
    const width = dragW > 60 ? dragW : 360;
    const origin = { x: Math.min(start.x, p.x), y: start.y - s.toolStyles.text.fontSize * 0.8 };
    const docBefore = s.doc;
    const el = createTextAt(origin, width);
    s.addElements([el], { history: false });
    // Focus after the pointer sequence completes so the textarea keeps focus.
    requestAnimationFrame(() => useBoard.getState().beginEdit(el.id, docBefore));
    start = null;
  },
  onCancel() {
    start = null;
  },
};
