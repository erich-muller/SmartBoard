import { useBoard, selectPage } from '../store/board';
import { aabb, center } from '../model/geometry';
import type { BoardElement, Point } from '../model/types';
import type { ToolHandler } from './types';
import { selectTool } from './select';

export function pointInPolygon(p: Point, poly: Point[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect = yi > p.y !== yj > p.y && p.x < ((xj - xi) * (p.y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function elementInLasso(el: BoardElement, poly: Point[]): boolean {
  // Test center of element
  const c = center(el);
  if (pointInPolygon(c, poly)) return true;

  // Test corners of bounding box
  const box = aabb(el);
  if (
    pointInPolygon({ x: box.x, y: box.y }, poly) ||
    pointInPolygon({ x: box.x + box.w, y: box.y }, poly) ||
    pointInPolygon({ x: box.x + box.w, y: box.y + box.h }, poly) ||
    pointInPolygon({ x: box.x, y: box.y + box.h }, poly)
  ) {
    return true;
  }

  // If stroke: test some sample points
  if (el.type === 'stroke') {
    return el.points.some(([x, y]) => pointInPolygon({ x: el.x + x, y: el.y + y }, poly));
  }
  if (el.type === 'polygon') {
    return el.points.some((pt) => pointInPolygon({ x: el.x + pt.x, y: el.y + pt.y }, poly));
  }
  if (el.type === 'bezier') {
    return el.nodes.some((n) => pointInPolygon({ x: el.x + n.x, y: el.y + n.y }, poly));
  }

  return false;
}

let activePoints: Point[] = [];

export const lassoTool: ToolHandler = {
  onDown(ctx, e) {
    const s = useBoard.getState();
    const target = e.target as HTMLElement;
    const hasHandle = target.closest('[data-handle]');
    const clickedId = target.closest<HTMLElement>('[data-element-id]')?.dataset.elementId;
    if (hasHandle || (clickedId && s.selectedIds.includes(clickedId))) {
      s.setTool('select');
      selectTool.onDown(ctx, e);
      return;
    }

    const p = ctx.toPage(e);
    activePoints = [p];
    useBoard.getState().setDraft({ kind: 'lasso', points: activePoints });
  },

  onMove(ctx, e) {
    if (!activePoints.length) return;
    const p = ctx.toPage(e);
    const last = activePoints[activePoints.length - 1];
    if (Math.hypot(p.x - last.x, p.y - last.y) >= 4 / ctx.zoom()) {
      activePoints.push(p);
      useBoard.getState().setDraft({ kind: 'lasso', points: [...activePoints] });
    }
  },

  onUp(_ctx, e) {
    if (activePoints.length >= 3) {
      const s = useBoard.getState();
      const page = selectPage(s);
      const matched = page.elements.filter((el) => elementInLasso(el, activePoints));
      const matchedIds = matched.map((el) => el.id);

      if (matchedIds.length > 0) {
        if (e.shiftKey) {
          const merged = new Set([...s.selectedIds, ...matchedIds]);
          s.setSelection([...merged]);
        } else {
          s.setSelection(matchedIds);
        }
        s.setTool('select');
      }
    }
    activePoints = [];
    useBoard.getState().setDraft(null);
  },

  onCancel() {
    activePoints = [];
    useBoard.getState().setDraft(null);
  },
};

