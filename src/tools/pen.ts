import { useBoard } from '../store/board';
import { uid } from '../model/defaults';
import type { StrokeElement } from '../model/types';
import { coalesced, type ToolContext, type ToolHandler } from './types';

let points: number[][] | null = null;

function pressureOf(e: PointerEvent) {
  return e.pointerType === 'pen' ? Math.max(0.05, e.pressure || 0.5) : 0.5;
}

export function createPenTool(kind: 'pen' | 'highlighter'): ToolHandler {
  const thinning = kind === 'highlighter' ? 0 : 0.6;
  return {
    onDown(ctx, e) {
      const s = useBoard.getState();
      const p = ctx.toPage(e);
      points = [[p.x, p.y, pressureOf(e)]];
      s.setDraft({
        kind: 'stroke',
        points,
        style: { ...s.toolStyles[kind] },
        thinning,
        simulatePressure: e.pointerType !== 'pen',
      });
    },
    onMove(ctx, e) {
      const s = useBoard.getState();
      if (!points || s.draft?.kind !== 'stroke') return;
      for (const ev of coalesced(e)) {
        const p = ctx.toPage(ev);
        const last = points[points.length - 1];
        if (Math.abs(last[0] - p.x) + Math.abs(last[1] - p.y) < 0.4) continue;
        points.push([p.x, p.y, pressureOf(ev)]);
      }
      s.setDraft({ ...s.draft, points });
    },
    onUp() {
      const s = useBoard.getState();
      const draft = s.draft;
      if (!points || draft?.kind !== 'stroke') return;
      const pts = points;
      points = null;
      s.setDraft(null);

      const pad = draft.style.strokeWidth / 2 + 1;
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (const [x, y] of pts) {
        minX = Math.min(minX, x); minY = Math.min(minY, y);
        maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
      }
      const x = minX - pad, y = minY - pad;
      const w = maxX - minX + pad * 2, h = maxY - minY + pad * 2;
      const el: StrokeElement = {
        id: uid(),
        type: 'stroke',
        x, y, w, h,
        rotation: 0,
        style: draft.style,
        points: pts.map(([px, py, pr]) => [+(px - x).toFixed(2), +(py - y).toFixed(2), +pr.toFixed(3)]),
        baseW: w,
        baseH: h,
        thinning: draft.thinning,
        simulatePressure: draft.simulatePressure,
      };
      s.addElements([el]);
    },
    onCancel(_ctx: ToolContext) {
      points = null;
      useBoard.getState().setDraft(null);
    },
  };
}

