import { useBoard } from '../store/board';
import { uid } from '../model/defaults';
import type { BoardElement, PolygonElement, ShapeElement, StrokeElement } from '../model/types';
import { recognizeShape, type RecognizedShape } from '../lib/shapeRecognition';
import { snapToInstruments, resetInstrumentLock } from '../lib/instrumentsSnapping';
import { coalesced, type ToolHandler } from './types';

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

export function createPenTool(kind: 'pen' | 'highlighter'): ToolHandler {
  const thinning = kind === 'highlighter' ? 0 : 0.6;

  return {
    onDown(ctx, e) {
      clearHoldTimer();
      resetInstrumentLock();
      recognizedElement = null;
      const s = useBoard.getState();
      const rawP = ctx.toPage(e);
      const p = snapToInstruments(rawP, s.instruments);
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
      if (!points || (s.draft?.kind !== 'stroke' && s.draft?.kind !== 'shapeRecognition')) return;

      for (const ev of coalesced(e)) {
        const rawP = ctx.toPage(ev);
        const p = snapToInstruments(rawP, s.instruments);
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
        style: { ...s.toolStyles[kind] },
        thinning,
        simulatePressure: e.pointerType !== 'pen',
      });

      // Reset hold recognition timer
      clearHoldTimer();
      holdTimer = window.setTimeout(() => {
        if (!points || points.length < 8) return;
        const recognized = recognizeShape(points);
        if (recognized) {
          const style = s.toolStyles[kind];
          recognizedElement = buildRecognizedElement(recognized, style);
          s.setDraft({
            kind: 'shapeRecognition',
            preview: recognizedElement,
            originalPoints: points,
          });
        }
      }, 480);
    },

    onUp() {
      clearHoldTimer();
      resetInstrumentLock();
      const s = useBoard.getState();

      if (recognizedElement) {
        const el = recognizedElement;
        recognizedElement = null;
        points = null;
        s.setDraft(null);
        s.addElements([el], { select: true });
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
