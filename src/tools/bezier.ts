import { useBoard } from '../store/board';
import { uid } from '../model/defaults';
import type { BezierElement, BezierNode } from '../model/types';
import type { ToolHandler } from './types';

let currentNodes: BezierNode[] = [];
let draggingHandle = false;

function commitBezier(nodes: BezierNode[], closed: boolean) {
  if (nodes.length < 2) {
    currentNodes = [];
    useBoard.getState().setDraft(null);
    return;
  }

  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const n of nodes) {
    minX = Math.min(minX, n.x);
    minY = Math.min(minY, n.y);
    maxX = Math.max(maxX, n.x);
    maxY = Math.max(maxY, n.y);
    if (n.cpIn) {
      minX = Math.min(minX, n.x + n.cpIn.x);
      minY = Math.min(minY, n.y + n.cpIn.y);
      maxX = Math.max(maxX, n.x + n.cpIn.x);
      maxY = Math.max(maxY, n.y + n.cpIn.y);
    }
    if (n.cpOut) {
      minX = Math.min(minX, n.x + n.cpOut.x);
      minY = Math.min(minY, n.y + n.cpOut.y);
      maxX = Math.max(maxX, n.x + n.cpOut.x);
      maxY = Math.max(maxY, n.y + n.cpOut.y);
    }
  }

  const pad = 12;
  const x = minX - pad;
  const y = minY - pad;
  const w = Math.max(20, maxX - minX + pad * 2);
  const h = Math.max(20, maxY - minY + pad * 2);

  const localNodes: BezierNode[] = nodes.map((n) => ({
    x: +(n.x - x).toFixed(2),
    y: +(n.y - y).toFixed(2),
    cpIn: n.cpIn ? { x: +n.cpIn.x.toFixed(2), y: +n.cpIn.y.toFixed(2) } : undefined,
    cpOut: n.cpOut ? { x: +n.cpOut.x.toFixed(2), y: +n.cpOut.y.toFixed(2) } : undefined,
  }));

  const s = useBoard.getState();
  const el: BezierElement = {
    id: uid(),
    type: 'bezier',
    x,
    y,
    w,
    h,
    rotation: 0,
    style: { ...s.toolStyles.bezier },
    nodes: localNodes,
    closed,
  };

  s.addElements([el], { select: true });
  s.setDraft(null);
  currentNodes = [];
}

export const bezierTool: ToolHandler = {
  onDown(ctx, e) {
    const p = ctx.toPage(e);
    const s = useBoard.getState();

    // If clicking close to the first node, close the loop!
    if (currentNodes.length >= 2) {
      const first = currentNodes[0];
      const distToFirst = Math.hypot(p.x - first.x, p.y - first.y);
      if (distToFirst < 18 / ctx.zoom()) {
        commitBezier(currentNodes, true);
        return;
      }

      // If clicking very close to the last node (double click / finish open path)
      const last = currentNodes[currentNodes.length - 1];
      const distToLast = Math.hypot(p.x - last.x, p.y - last.y);
      if (distToLast < 14 / ctx.zoom()) {
        commitBezier(currentNodes, false);
        return;
      }
    }

    const newNode: BezierNode = { x: p.x, y: p.y };
    currentNodes.push(newNode);
    draggingHandle = true;

    s.setDraft({
      kind: 'bezier',
      nodes: currentNodes,
      current: p,
      style: { ...s.toolStyles.bezier },
      closed: false,
    });
  },

  onMove(ctx, e) {
    if (!currentNodes.length) return;
    const p = ctx.toPage(e);
    const s = useBoard.getState();

    if (draggingHandle) {
      const last = currentNodes[currentNodes.length - 1];
      const dx = p.x - last.x;
      const dy = p.y - last.y;
      if (Math.hypot(dx, dy) > 3) {
        last.cpOut = { x: dx, y: dy };
        last.cpIn = { x: -dx, y: -dy };
      }
    }

    // Check if near first point for close preview
    let isClose = false;
    if (currentNodes.length >= 2) {
      const first = currentNodes[0];
      isClose = Math.hypot(p.x - first.x, p.y - first.y) < 18 / ctx.zoom();
    }

    s.setDraft({
      kind: 'bezier',
      nodes: currentNodes,
      current: isClose ? { x: currentNodes[0].x, y: currentNodes[0].y } : p,
      style: { ...s.toolStyles.bezier },
      closed: isClose,
    });
  },

  onUp() {
    draggingHandle = false;
  },

  onCancel() {
    currentNodes = [];
    draggingHandle = false;
    useBoard.getState().setDraft(null);
  },
};

export function finishActiveBezier() {
  if (currentNodes.length >= 2) {
    commitBezier(currentNodes, false);
  } else {
    currentNodes = [];
    draggingHandle = false;
    useBoard.getState().setDraft(null);
  }
}

export function cancelActiveBezier() {
  currentNodes = [];
  draggingHandle = false;
  useBoard.getState().setDraft(null);
}

export function undoLastBezierNode(): boolean {
  if (currentNodes.length > 0) {
    currentNodes.pop();
    const s = useBoard.getState();
    if (currentNodes.length === 0) {
      s.setDraft(null);
    } else {
      const last = currentNodes[currentNodes.length - 1];
      s.setDraft({
        kind: 'bezier',
        nodes: currentNodes,
        current: { x: last.x, y: last.y },
        style: { ...s.toolStyles.bezier },
        closed: false,
      });
    }
    return true;
  }
  return false;
}

export function hasActiveBezier(): boolean {
  return currentNodes.length > 0;
}
