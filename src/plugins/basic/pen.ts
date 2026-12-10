import { useBoard } from '../../store/board';
import { uid } from '../../model/defaults';
import type { BoardElement } from '../../model/types';
import { snapPoint } from '../../core/registry';
import type { ToolHandler } from '../../sdk/types';
import { coalesced } from '../../sdk/tools';
import { resolveToolProps, resolveToolStyle } from '../../sdk/api';
import { presetsOf } from '../../store/presets';
import { recognizeShape, type RecognizedShape } from './shapeRecognition';
import type { PolygonElement, ShapeElement, StrokeElement } from './types';

let points: number[][] | null = null;
let holdTimer: number | null = null;
let recognizedElement: BoardElement | null = null;

function pressureOf(e: PointerEvent) {
  return e.pointerType === 'pen' ? Math.max(0.05, e.pressure || 0.5) : 0.5;
}

function clearHoldTimer() {
  if (holdTimer !== null) {
    window.clearTimeout(holdTimer);
    holdTimer = null;
  }
}

function buildRecognizedElement(rec: RecognizedShape, style: StrokeElement['style']): BoardElement {
  if (rec.kind === 'shape') {
    const el: ShapeElement = {
      id: uid(),
      type: 'shape',
      shape: rec.shapeKind || 'rect',
      x: rec.x,
      y: rec.y,
      w: rec.w,
      h: rec.h,
      rotation: rec.rotation || 0,
      style: {
        ...style,
        fill: rec.shapeKind === 'line' ? 'transparent' : style.fill,
      },
    };
    return el;
  }

  const el: PolygonElement = {
    id: uid(),
    type: 'polygon',
    sides: rec.sides || 5,
    isRegular: true,
    x: rec.x,
    y: rec.y,
    w: rec.w,
    h: rec.h,
    rotation: rec.rotation || 0,
    style: { ...style },
    points: rec.points || [],
  };
  return el;
}

/** Pen thinning: 0 draws constant width, higher values follow pressure and speed. */
export const PEN_THINNING = 0.6;

export function createPenTool(kind: 'pen' | 'highlighter'): ToolHandler {
  let thinning = 0;

  return {
    onKeyDown(e) {
      // 1–9 pick the saved quick colors.
      if (e.ctrlKey || e.metaKey || e.altKey || !/^[1-9]$/.test(e.key)) return false;
      const color = presetsOf(kind)[Number(e.key) - 1];
      if (!color) return false;
      useBoard.getState().setToolStyle(kind, { stroke: color });
      return true;
    },

    onDown(ctx, e) {
      thinning = kind === 'highlighter' ? 0 : Number(resolveToolProps(kind).thinning ?? PEN_THINNING);
      clearHoldTimer();
      recognizedElement = null;
      const s = useBoard.getState();
      const p = snapPoint(ctx.toPage(e), 'start');
      points = [[p.x, p.y, pressureOf(e)]];

      s.setDraft({
        kind: 'stroke',
        points,
        style: resolveToolStyle(kind),
        thinning,
        simulatePressure: e.pointerType !== 'pen',
      });
    },

    onMove(ctx, e) {
      const s = useBoard.getState();
      if (!points || (s.draft?.kind !== 'stroke' && s.draft?.kind !== 'preview')) return;

      for (const ev of coalesced(e)) {
        const p = snapPoint(ctx.toPage(ev), 'move');
        const last = points[points.length - 1];
        if (Math.abs(last[0] - p.x) + Math.abs(last[1] - p.y) < 0.4) continue;
        points.push([p.x, p.y, pressureOf(ev)]);
      }

      // If shape was previously snapped and user moves further, break snap back to freehand
      if (recognizedElement) {
        recognizedElement = null;
      }

      s.setDraft({
        kind: 'stroke',
        points,
        style: resolveToolStyle(kind),
        thinning,
        simulatePressure: e.pointerType !== 'pen',
      });

      // Reset hold recognition timer
      clearHoldTimer();
      holdTimer = window.setTimeout(() => {
        if (!points || points.length < 8) return;
        const recognized = recognizeShape(points);
        if (recognized) {
          recognizedElement = buildRecognizedElement(recognized, resolveToolStyle(kind));
          s.setDraft({ kind: 'preview', element: recognizedElement });
        }
      }, 480);
    },

    onUp() {
      clearHoldTimer();
      snapPoint({ x: 0, y: 0 }, 'end');
      const s = useBoard.getState();

      if (recognizedElement) {
        const el = recognizedElement;
        recognizedElement = null;
        points = null;
        s.setDraft(null);
        s.addElements([el]);
        return;
      }

      const draft = s.draft;
      if (!points || draft?.kind !== 'stroke') {
        points = null;
        s.setDraft(null);
        return;
      }

      const pts = points;
      points = null;
      s.setDraft(null);

      const pad = draft.style.strokeWidth / 2 + 1;
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (const [x, y] of pts) {
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
      }
      const x = minX - pad, y = minY - pad;
      const w = maxX - minX + pad * 2, h = maxY - minY + pad * 2;
      const el: StrokeElement = {
        id: uid(),
        type: 'stroke',
        x,
        y,
        w,
        h,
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

    onCancel() {
      clearHoldTimer();
      points = null;
      recognizedElement = null;
      useBoard.getState().setDraft(null);
    },
  };
}
