import { useBoard, findElement } from '../../store/board';
import type { Point } from '../../model/types';
import type { ToolHandler } from '../../sdk/types';
import { makeElement, resolveToolStyle } from '../../sdk/api';
import type { TextElement } from './types';

let start: Point | null = null;
let editTarget: string | null = null;

export function createText(p: Point, width = 360, text = ''): TextElement {
  const style = resolveToolStyle('text');
  return makeElement<TextElement>('text', { x: p.x, y: p.y, w: width, h: style.fontSize * 1.6 }, style, { text });
}

/** Click to type, drag to set the width. Clicking an existing text box edits it. */
export const textHandler: ToolHandler = {
  onDown(ctx, e) {
    const id = (e.target as HTMLElement).closest<HTMLElement>('[data-element-id]')?.dataset.elementId;
    editTarget = id && findElement(id)?.type === 'text' ? id : null;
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
    const origin = { x: Math.min(start.x, p.x), y: start.y - resolveToolStyle('text').fontSize * 0.8 };
    const docBefore = s.doc;
    const el = createText(origin, width);
    s.addElements([el], { history: false });
    // Focus after the pointer sequence completes so the textarea keeps focus.
    requestAnimationFrame(() => useBoard.getState().beginEdit(el.id, docBefore));
    start = null;
  },
  onCancel() {
    start = null;
  },
};
