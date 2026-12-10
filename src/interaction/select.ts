import { useBoard, selectPage } from '../store/board';
import {
  aabb, boxesIntersect, center, normalizeAngle, pointInElement, rotatePoint, snapAngle, snapBox, unionBoxes,
} from '../model/geometry';
import type { BoardElement, Box, Point } from '../model/types';
import { uid } from '../model/defaults';
import { getElementDef } from '../core/registry';
import type { ElementHandle, ResizeDir, ToolHandler } from '../sdk/types';
import { resolveToolProps } from '../sdk/api';

export const HANDLE_DIRS: Record<ResizeDir, [number, number]> = {
  nw: [-1, -1], n: [0, -1], ne: [1, -1], e: [1, 0], se: [1, 1], s: [0, 1], sw: [-1, 1], w: [-1, 0],
};

const SNAP_PX = 7;
const MIN_SIZE = 6;

type Gesture =
  | { kind: 'move'; start: Point; originals: Map<string, BoardElement>; box: Box; targets: Box[]; moved: boolean; duplicated?: boolean }
  | { kind: 'resize'; dir: ResizeDir; originals: Map<string, BoardElement>; box: Box; single: BoardElement | null; changed: boolean }
  | { kind: 'rotate'; c: Point; startAngle: number; originals: Map<string, BoardElement>; single: BoardElement | null; changed: boolean }
  | { kind: 'handle'; handleId: string; el: BoardElement; changed: boolean }
  | { kind: 'marquee'; start: Point; base: string[] }
  | { kind: 'lasso'; points: Point[]; base: string[] };

let g: Gesture | null = null;

function selectedElements(): BoardElement[] {
  const s = useBoard.getState();
  const sel = new Set(s.selectedIds);
  return selectPage(s).elements.filter((e) => sel.has(e.id));
}

function snapTargets(exclude: Set<string>): Box[] {
  const page = selectPage(useBoard.getState());
  const boxes = page.elements.filter((e) => !exclude.has(e.id)).map(aabb);
  boxes.push({ x: 0, y: 0, w: page.width, h: page.height });
  return boxes;
}

function ensureHistory(gest: { changed?: boolean; moved?: boolean }) {
  if (gest.changed || gest.moved) return;
  useBoard.getState().pushHistory();
  if ('changed' in gest) gest.changed = true;
  if ('moved' in gest) gest.moved = true;
}

export function elementHandles(el: BoardElement): ElementHandle[] {
  return getElementDef(el.type)?.handles?.(el) ?? [];
}

function toLocal(el: BoardElement, p: Point): Point {
  const local = rotatePoint(p, center(el), -el.rotation);
  return { x: local.x - el.x, y: local.y - el.y };
}

function startTransform(handle: string, p: Point) {
  const els = selectedElements();
  if (!els.length) return;
  const single = els.length === 1 ? els[0] : null;

  if (handle.startsWith('custom:')) {
    if (single) g = { kind: 'handle', handleId: handle.slice(7), el: structuredClone(single), changed: false };
    return;
  }

  const originals = new Map(els.map((e) => [e.id, structuredClone(e)]));
  if (handle === 'rot') {
    const c = single ? center(single) : center(unionBoxes(els.map(aabb))!);
    g = { kind: 'rotate', c, startAngle: Math.atan2(p.y - c.y, p.x - c.x), originals, single, changed: false };
  } else if (handle in HANDLE_DIRS) {
    const box = single ? { x: single.x, y: single.y, w: single.w, h: single.h } : unionBoxes(els.map(aabb))!;
    g = { kind: 'resize', dir: handle as ResizeDir, originals, box, single, changed: false };
  }
}

function startMove(p: Point) {
  const els = selectedElements().filter((e) => !e.locked);
  if (!els.length) return;
  g = {
    kind: 'move',
    start: p,
    originals: new Map(els.map((e) => [e.id, e])),
    box: unionBoxes(els.map(aabb))!,
    targets: snapTargets(new Set(els.map((e) => e.id))),
    moved: false,
  };
}

/* ------------------------------------------- Resize ------------------------------------------- */

function resizeSingle(el: BoardElement, dir: ResizeDir, p: Point, e: PointerEvent): Partial<BoardElement> {
  const [hx, hy] = HANDLE_DIRS[dir];
  const def = getElementDef(el.type);
  const mode = def?.resize ?? 'free';
  const c = center(el);
  const local = rotatePoint(p, c, -el.rotation);
  const lx = local.x - c.x;
  const ly = local.y - c.y;
  const ax = (-hx * el.w) / 2;
  const ay = (-hy * el.h) / 2;
  const corner = hx !== 0 && hy !== 0;

  let w = hx ? Math.max(MIN_SIZE, (lx - ax) * hx) : el.w;
  let h = hy ? Math.max(MIN_SIZE, (ly - ay) * hy) : el.h;

  const keepRatio = corner && (mode === 'text' || (mode === 'aspect') !== e.shiftKey);
  if (keepRatio) {
    const s = Math.max(w / el.w, h / el.h);
    w = el.w * s;
    h = el.h * s;
  }

  const ncx = ax + (hx * w) / 2;
  const ncy = ay + (hy * h) / 2;
  const nc = rotatePoint({ x: c.x + ncx, y: c.y + ncy }, c, el.rotation);
  const patch: Partial<BoardElement> = { x: nc.x - w / 2, y: nc.y - h / 2, w, h };
  const sx = el.w > 0 ? w / el.w : 1;
  const sy = el.h > 0 ? h / el.h : 1;
  return { ...patch, ...def?.scale?.(el, sx, sy, { corner }) };
}

function resizeGroup(gest: Extract<Gesture, { kind: 'resize' }>, p: Point, e: PointerEvent) {
  const { box, dir, originals } = gest;
  const [hx, hy] = HANDLE_DIRS[dir];
  const anchor = {
    x: box.x + (hx === -1 ? box.w : hx === 1 ? 0 : box.w / 2),
    y: box.y + (hy === -1 ? box.h : hy === 1 ? 0 : box.h / 2),
  };
  let sx = hx ? Math.max(0.02, ((p.x - anchor.x) * hx) / box.w) : 1;
  let sy = hy ? Math.max(0.02, ((p.y - anchor.y) * hy) / box.h) : 1;
  const corner = hx !== 0 && hy !== 0;
  if (corner && !e.shiftKey) {
    const s = Math.max(sx, sy);
    sx = s;
    sy = s;
  }
  useBoard.getState().updateElements([...originals.keys()], (cur) => {
    const o = originals.get(cur.id)!;
    const def = getElementDef(o.type);
    const oc = center(o);
    const nc = { x: anchor.x + (oc.x - anchor.x) * sx, y: anchor.y + (oc.y - anchor.y) * sy };
    const isText = def?.resize === 'text';
    const esy = isText ? (corner ? sx : 1) : sy;
    const w = Math.max(2, o.w * sx);
    const h = Math.max(2, o.h * esy);
    return { x: nc.x - w / 2, y: nc.y - h / 2, w, h, ...def?.scale?.(o, sx, esy, { corner }) };
  });
}

/* -------------------------------------------- Lasso ------------------------------------------- */

export function pointInPolygon(p: Point, poly: Point[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const { x: xi, y: yi } = poly[i];
    const { x: xj, y: yj } = poly[j];
    if (yi > p.y !== yj > p.y && p.x < ((xj - xi) * (p.y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function elementInLasso(el: BoardElement, poly: Point[]): boolean {
  const c = center(el);
  if (pointInPolygon(c, poly)) return true;
  const b = aabb(el);
  const corners = [
    { x: b.x, y: b.y }, { x: b.x + b.w, y: b.y }, { x: b.x + b.w, y: b.y + b.h }, { x: b.x, y: b.y + b.h },
  ];
  if (corners.some((p) => pointInPolygon(p, poly))) return true;
  const outline = getElementDef(el.type)?.outline?.(el) ?? [];
  return outline.some((pt) => pointInPolygon(rotatePoint({ x: el.x + pt.x, y: el.y + pt.y }, c, el.rotation), poly));
}

/* ------------------------------------------ Handler ------------------------------------------- */

export const selectHandler: ToolHandler = {
  onDown(ctx, e) {
    const s = useBoard.getState();
    const target = e.target as HTMLElement;
    const p = ctx.toPage(e);
    const handle = target.closest<HTMLElement>('[data-handle]')?.dataset.handle;
    if (handle) {
      startTransform(handle, p);
      return;
    }

    const elId = target.closest<HTMLElement>('[data-element-id]')?.dataset.elementId;
    if (elId) {
      if (e.shiftKey) {
        const has = s.selectedIds.includes(elId);
        s.setSelection(has ? s.selectedIds.filter((id) => id !== elId) : [...s.selectedIds, elId]);
        if (has) return;
      } else if (!s.selectedIds.includes(elId)) {
        s.setSelection([elId]);
      }
      startMove(p);
      return;
    }

    // Clicking inside the current selection frame moves it (handy for hollow shapes).
    const sel = selectedElements();
    if (!e.shiftKey && sel.length) {
      const inside =
        sel.length === 1
          ? pointInElement(p, sel[0])
          : (() => {
              const b = unionBoxes(sel.map(aabb))!;
              return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
            })();
      if (inside) {
        startMove(p);
        return;
      }
    }

    const base = e.shiftKey ? s.selectedIds : [];
    if (!e.shiftKey) s.setSelection([]);
    const lasso = resolveToolProps('select').mode === 'lasso';
    g = lasso ? { kind: 'lasso', points: [p], base } : { kind: 'marquee', start: p, base };
  },

  onMove(ctx, e) {
    if (!g) return;
    const s = useBoard.getState();
    const p = ctx.toPage(e);
    const zoom = ctx.zoom();

    switch (g.kind) {
      case 'move': {
        let dx = p.x - g.start.x;
        let dy = p.y - g.start.y;
        if (!g.moved && Math.hypot(dx, dy) < 3 / zoom) return;

        if (!g.duplicated && e.altKey) {
          g.duplicated = true;
          const clones = [...g.originals.values()].map((orig) => ({ ...structuredClone(orig), id: uid() }));
          s.addElements(clones, { select: true, history: true });
          g.originals = new Map(clones.map((c) => [c.id, c]));
          g.moved = true;
        }

        if (e.shiftKey) {
          if (Math.abs(dx) > Math.abs(dy)) dy = 0;
          else dx = 0;
        }
        if (!e.altKey) {
          const snap = snapBox({ ...g.box, x: g.box.x + dx, y: g.box.y + dy }, g.targets, SNAP_PX / zoom);
          dx += e.shiftKey && dx === 0 ? 0 : snap.dx;
          dy += e.shiftKey && dy === 0 ? 0 : snap.dy;
          s.setGuides(snap.guides);
        } else {
          s.setGuides([]);
        }
        ensureHistory(g);
        const originals = g.originals;
        s.updateElements([...originals.keys()], (cur) => {
          const o = originals.get(cur.id)!;
          return { x: o.x + dx, y: o.y + dy };
        });
        return;
      }

      case 'resize': {
        ensureHistory(g);
        if (g.single) s.updateElements([g.single.id], resizeSingle(g.single, g.dir, p, e));
        else resizeGroup(g, p, e);
        return;
      }

      case 'rotate': {
        ensureHistory(g);
        let delta = ((Math.atan2(p.y - g.c.y, p.x - g.c.x) - g.startAngle) * 180) / Math.PI;
        const snap = e.shiftKey || e.ctrlKey;
        const { originals, c } = g;
        if (g.single) {
          let rot = g.single.rotation + delta;
          if (snap) rot = snapAngle(rot, 15);
          rot = normalizeAngle(rot);
          s.updateElements([g.single.id], { rotation: rot });
          s.setDraft({ kind: 'label', x: p.x, y: p.y, text: `${Math.round(rot)}°` });
        } else {
          if (snap) delta = snapAngle(delta, 15);
          s.updateElements([...originals.keys()], (cur) => {
            const o = originals.get(cur.id)!;
            const nc = rotatePoint(center(o), c, delta);
            return { x: nc.x - o.w / 2, y: nc.y - o.h / 2, rotation: normalizeAngle(o.rotation + delta) };
          });
          s.setDraft({ kind: 'label', x: p.x, y: p.y, text: `${Math.round(normalizeAngle(delta))}°` });
        }
        return;
      }

      case 'handle': {
        const { el, handleId } = g;
        const handle = elementHandles(el).find((h) => h.id === handleId);
        if (!handle) return;
        ensureHistory(g);
        const patch = handle.drag({
          el,
          local: toLocal(el, p),
          page: p,
          event: e,
          zoom,
          elements: selectPage(s).elements.filter((x) => x.id !== el.id),
        });
        if (patch) s.updateElements([el.id], patch);
        if (handle.label) {
          const live = selectPage(useBoard.getState()).elements.find((x) => x.id === el.id);
          const text = live && elementHandles(live).find((h) => h.id === handleId)?.label;
          if (text) s.setDraft({ kind: 'label', x: p.x, y: p.y, text });
        }
        return;
      }

      case 'marquee': {
        const box = {
          x: Math.min(g.start.x, p.x),
          y: Math.min(g.start.y, p.y),
          w: Math.abs(p.x - g.start.x),
          h: Math.abs(p.y - g.start.y),
        };
        s.setDraft({ kind: 'marquee', ...box });
        const hit = selectPage(s).elements.filter((el) => boxesIntersect(aabb(el), box)).map((el) => el.id);
        s.setSelection([...new Set([...g.base, ...hit])]);
        return;
      }

      case 'lasso': {
        const last = g.points[g.points.length - 1];
        if (Math.hypot(p.x - last.x, p.y - last.y) < 4 / zoom) return;
        g.points.push(p);
        s.setDraft({ kind: 'lasso', points: [...g.points] });
        return;
      }
    }
  },

  onUp() {
    const s = useBoard.getState();
    if (g?.kind === 'handle' && g.changed) {
      const { el, handleId } = g;
      const live = selectPage(s).elements.find((x) => x.id === el.id);
      const handle = live && elementHandles(live).find((h) => h.id === handleId);
      const patch = live && handle?.end?.(live);
      if (live && patch) s.updateElements([live.id], patch);
    }
    if (g?.kind === 'lasso' && g.points.length >= 3) {
      const poly = g.points;
      const hit = selectPage(s).elements.filter((el) => elementInLasso(el, poly)).map((el) => el.id);
      s.setSelection([...new Set([...g.base, ...hit])]);
    }
    g = null;
    s.setGuides([]);
    if (s.draft) s.setDraft(null);
  },

  onCancel() {
    g = null;
    const s = useBoard.getState();
    s.setGuides([]);
    s.setDraft(null);
  },
};
