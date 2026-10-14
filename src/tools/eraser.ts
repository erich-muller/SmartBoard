import { useBoard, selectPage } from '../store/board';
import { coalesced, type ToolContext, type ToolHandler } from './types';

let active = false;
let historyPushed = false;

const ERASABLE = new Set(['stroke']);

function eraseAt(ctx: ToolContext, e: PointerEvent) {
  const s = useBoard.getState();
  const r = s.toolStyles.eraser.strokeWidth / 2;
  const rc = r * ctx.zoom();
  const page = selectPage(s);
  const hits = new Set<string>();
  for (const ev of coalesced(e)) {
    const samples = [
      [0, 0], [rc, 0], [-rc, 0], [0, rc], [0, -rc],
      [rc * 0.7, rc * 0.7], [-rc * 0.7, rc * 0.7], [rc * 0.7, -rc * 0.7], [-rc * 0.7, -rc * 0.7],
    ];
    for (const [ox, oy] of samples) {
      for (const node of document.elementsFromPoint(ev.clientX + ox, ev.clientY + oy)) {
        const id = (node as HTMLElement).closest?.<HTMLElement>('[data-element-id]')?.dataset.elementId;
        if (id) hits.add(id);
      }
    }
  }
  const ids = page.elements.filter((el) => hits.has(el.id) && ERASABLE.has(el.type)).map((el) => el.id);
  if (ids.length) {
    if (!historyPushed) {
      s.pushHistory();
      historyPushed = true;
    }
    s.deleteElements(ids, { history: false });
  }
  const p = ctx.toPage(e);
  s.setDraft({ kind: 'eraser', x: p.x, y: p.y, r });
}

export const eraserTool: ToolHandler = {
  onDown(ctx, e) {
    active = true;
    historyPushed = false;
    eraseAt(ctx, e);
  },
  onMove(ctx, e) {
    if (active) eraseAt(ctx, e);
  },
  onUp() {
    active = false;
    useBoard.getState().setDraft(null);
  },
  onCancel() {
    active = false;
    useBoard.getState().setDraft(null);
  },
};

