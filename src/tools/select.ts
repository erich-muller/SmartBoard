import { useBoard, selectPage } from '../store/board';
import {
  aabb, boxesIntersect, center, normalizeAngle, pointInElement, rotatePoint, snapAngle, snapBox, unionBoxes,
} from '../model/geometry';
import type {
  BezierElement,
  BoardElement,
  Box,
  CircuitElement,
  MechanicsElement,
  OpticElement,
  PlaneElement,
  Point,
  PolygonElement,
  TextElement,
} from '../model/types';
import { uid } from '../model/defaults';
import { ELEMENT_DEFS } from '../elements/registry';
import type { ToolContext, ToolHandler } from './types';
import { linearGeometry } from './physics';
import { getMechanicsSnapPoints, getCircuitSnapPoints, findSnapPoint } from '../lib/physicsSnapping';

export type HandleId =
  | 'nw'
  | 'n'
  | 'ne'
  | 'e'
  | 'se'
  | 's'
  | 'sw'
  | 'w'
  | 'rot'
  | 'optic-focus'
  | 'pulley-cord1'
  | 'pulley-cord2'
  | 'ground-start'
  | 'ground-end'
  | 'linear-start'
  | 'linear-end'
  | 'plane-orbit';

export type ResizeHandleId = Exclude<
  HandleId,
  | 'rot'
  | 'optic-focus'
  | 'pulley-cord1'
  | 'pulley-cord2'
  | 'ground-start'
  | 'ground-end'
  | 'linear-start'
  | 'linear-end'
  | 'plane-orbit'
>;

export const HANDLE_DIRS: Record<ResizeHandleId, [number, number]> = {
  nw: [-1, -1], n: [0, -1], ne: [1, -1], e: [1, 0], se: [1, 1], s: [0, 1], sw: [-1, 1], w: [-1, 0],
};

const SNAP_PX = 7;
const MIN_SIZE = 6;

type Gesture =
  | { kind: 'move'; start: Point; originals: Map<string, BoardElement>; box: Box; targets: Box[]; moved: boolean; duplicated?: boolean }
  | { kind: 'resize'; handle: ResizeHandleId; originals: Map<string, BoardElement>; box: Box; single: BoardElement | null; changed: boolean }
  | { kind: 'rotate'; c: Point; startAngle: number; originals: Map<string, BoardElement>; single: BoardElement | null; changed: boolean }
  | { kind: 'optic-focus'; single: BoardElement; originals: Map<string, BoardElement>; changed: boolean }
  | { kind: 'pulley-cord'; which: 'cord1' | 'cord2'; single: BoardElement; originals: Map<string, BoardElement>; changed: boolean }
  | { kind: 'linear-endpoint'; which: 'start' | 'end'; single: BoardElement; originals: Map<string, BoardElement>; fixedPoint: Point; changed: boolean }
  | { kind: 'plane-orbit'; single: BoardElement; originals: Map<string, BoardElement>; startPos: Point; startPitch: number; startYaw: number; changed: boolean }
  | { kind: 'marquee'; start: Point; base: string[] };

let g: Gesture | null = null;

function selectedElements(): BoardElement[] {
  const s = useBoard.getState();
  const sel = new Set(s.selectedIds);
  return selectPage(s).elements.filter((e) => sel.has(e.id));
}

function snapTargets(exclude: Set<string>): Box[] {
  const page = selectPage(useBoard.getState());
  const boxes = page.elements.filter((e) => !exclude.has(e.id)).map(aabb);
  const visibleH = page.infinite ? page.height : page.height;
  boxes.push({ x: 0, y: 0, w: page.width, h: visibleH });
  return boxes;
}

function ensureHistory(gest: { changed?: boolean; moved?: boolean }) {
  if (gest.changed || gest.moved) return;
  useBoard.getState().pushHistory();
  if ('changed' in gest) gest.changed = true;
  if ('moved' in gest) gest.moved = true;
}

function normalizePulleyBounds(elId: string) {
  const s = useBoard.getState();
  const el = selectPage(s).elements.find((e) => e.id === elId) as MechanicsElement | undefined;
  if (!el || el.type !== 'mechanics' || el.mechanicsKind !== 'pulley') return;

  const r = el.pulleyRadius || Math.min(el.w * 0.28, 28);
  const wheel = el.wheelPos ?? { x: el.w / 2, y: Math.max(r + 6, el.h / 2 - 20) };
  const cord1 = el.cord1 ?? { x: wheel.x - r, y: el.h - 10 };
  const cord2 = el.cord2 ?? { x: wheel.x + r, y: el.h - 10 };

  const minX = Math.min(wheel.x - r, cord1.x - 4, cord2.x - 4);
  const maxX = Math.max(wheel.x + r, cord1.x + 4, cord2.x + 4);
  const minY = Math.min(wheel.y - r, cord1.y - 4, cord2.y - 4);
  const maxY = Math.max(wheel.y + r, cord1.y + 4, cord2.y + 4);
  const pad = 8;

  const dx = minX - pad;
  const dy = minY - pad;
  const newW = Math.max(40, maxX - minX + pad * 2);
  const newH = Math.max(40, maxY - minY + pad * 2);

  if (Math.abs(dx) <= 2 && Math.abs(dy) <= 2 && Math.abs(newW - el.w) <= 3 && Math.abs(newH - el.h) <= 3) {
    return;
  }

  const oldC = center(el);
  const wheelGlobal = rotatePoint({ x: el.x + wheel.x, y: el.y + wheel.y }, oldC, el.rotation);

  const newWheel = { x: Math.round(wheel.x - dx), y: Math.round(wheel.y - dy) };
  const newCord1 = { x: Math.round(cord1.x - dx), y: Math.round(cord1.y - dy) };
  const newCord2 = { x: Math.round(cord2.x - dx), y: Math.round(cord2.y - dy) };

  const unrotWheel = rotatePoint(wheelGlobal, oldC, -el.rotation);
  const newX = Math.round(unrotWheel.x - newWheel.x);
  const newY = Math.round(unrotWheel.y - newWheel.y);

  s.updateElements([el.id], {
    x: newX,
    y: newY,
    w: Math.round(newW),
    h: Math.round(newH),
    wheelPos: newWheel,
    cord1: newCord1,
    cord2: newCord2,
  } as Partial<MechanicsElement>);
}

function startTransform(handle: HandleId, p: Point) {
  const els = selectedElements();
  if (!els.length) return;
  const originals = new Map(els.map((e) => [e.id, structuredClone(e)]));
  const single = els.length === 1 ? els[0] : null;

  if (handle === 'optic-focus') {
    if (single) g = { kind: 'optic-focus', single, originals, changed: false };
    return;
  }
  if (handle === 'pulley-cord1' || handle === 'pulley-cord2') {
    if (single) {
      g = {
        kind: 'pulley-cord',
        which: handle === 'pulley-cord1' ? 'cord1' : 'cord2',
        single,
        originals,
        changed: false,
      };
    }
    return;
  }
  if (
    handle === 'linear-start' ||
    handle === 'linear-end' ||
    handle === 'ground-start' ||
    handle === 'ground-end'
  ) {
    if (single) {
      const cy = single.h / 2;
      const c = center(single);
      const startGlobal = rotatePoint({ x: single.x, y: single.y + cy }, c, single.rotation);
      const endGlobal = rotatePoint({ x: single.x + single.w, y: single.y + cy }, c, single.rotation);
      const isStart = handle === 'linear-start' || handle === 'ground-start';
      const fixedPoint = isStart ? endGlobal : startGlobal;
      g = {
        kind: 'linear-endpoint',
        which: isStart ? 'start' : 'end',
        single,
        originals,
        fixedPoint,
        changed: false,
      };
    }
    return;
  }

  if (handle === 'plane-orbit') {
    if (single && single.type === 'plane') {
      const pl = single as PlaneElement;
      g = {
        kind: 'plane-orbit',
        single,
        originals,
        startPos: p,
        startPitch: pl.pitch ?? 25,
        startYaw: pl.yaw ?? 35,
        changed: false,
      };
    }
    return;
  }

  if (handle === 'rot') {
    const c = single ? center(single) : center(unionBoxes(els.map(aabb))!);
    g = { kind: 'rotate', c, startAngle: Math.atan2(p.y - c.y, p.x - c.x), originals, single, changed: false };
  } else {
    const box = single ? { x: single.x, y: single.y, w: single.w, h: single.h } : unionBoxes(els.map(aabb))!;
    g = { kind: 'resize', handle, originals, box, single, changed: false };
  }
}

function startMove(p: Point) {
  const els = selectedElements();
  if (!els.length) return;
  const ids = new Set(els.map((e) => e.id));
  g = {
    kind: 'move',
    start: p,
    originals: new Map(els.map((e) => [e.id, e])),
    box: unionBoxes(els.map(aabb))!,
    targets: snapTargets(ids),
    moved: false,
  };
}

/* --------------------------------- Resize ---------------------------------- */

function resizeSingle(el: BoardElement, handle: ResizeHandleId, p: Point, e: PointerEvent): any {
  const [hx, hy] = HANDLE_DIRS[handle];
  const c = center(el);
  const local = rotatePoint(p, c, -el.rotation);
  const lx = local.x - c.x;
  const ly = local.y - c.y;
  const ax = (-hx * el.w) / 2;
  const ay = (-hy * el.h) / 2;
  const mode = ELEMENT_DEFS[el.type].resize;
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
  const patch: any = { x: nc.x - w / 2, y: nc.y - h / 2, w, h };

  if (el.type === 'text') {
    const t = el as TextElement;
    if (corner) {
      const s = w / el.w;
      patch.style = { ...t.style, fontSize: Math.max(6, +(t.style.fontSize * s).toFixed(1)) };
    }
  } else if (el.type === 'bezier') {
    const bez = el as BezierElement;
    const sx = el.w > 0 ? w / el.w : 1;
    const sy = el.h > 0 ? h / el.h : 1;
    patch.nodes = bez.nodes.map((n) => ({
      x: +(n.x * sx).toFixed(2),
      y: +(n.y * sy).toFixed(2),
      cpIn: n.cpIn ? { x: +(n.cpIn.x * sx).toFixed(2), y: +(n.cpIn.y * sy).toFixed(2) } : undefined,
      cpOut: n.cpOut ? { x: +(n.cpOut.x * sx).toFixed(2), y: +(n.cpOut.y * sy).toFixed(2) } : undefined,
    }));
  } else if (el.type === 'circuit' && (el as CircuitElement).nodes) {
    const circ = el as CircuitElement;
    const sx = el.w > 0 ? w / el.w : 1;
    const sy = el.h > 0 ? h / el.h : 1;
    patch.nodes = circ.nodes!.map((n) => ({
      x: +(n.x * sx).toFixed(2),
      y: +(n.y * sy).toFixed(2),
      cpIn: n.cpIn ? { x: +(n.cpIn.x * sx).toFixed(2), y: +(n.cpIn.y * sy).toFixed(2) } : undefined,
      cpOut: n.cpOut ? { x: +(n.cpOut.x * sx).toFixed(2), y: +(n.cpOut.y * sy).toFixed(2) } : undefined,
    }));
  } else if (el.type === 'mechanics' && (el as MechanicsElement).mechanicsKind === 'pulley') {
    const mech = el as MechanicsElement;
    const sx = el.w > 0 ? w / el.w : 1;
    const sy = el.h > 0 ? h / el.h : 1;
    const sAvg = (sx + sy) / 2;
    if (mech.wheelPos) {
      patch.wheelPos = { x: +(mech.wheelPos.x * sx).toFixed(1), y: +(mech.wheelPos.y * sy).toFixed(1) };
    }
    if (mech.cord1) {
      patch.cord1 = { x: +(mech.cord1.x * sx).toFixed(1), y: +(mech.cord1.y * sy).toFixed(1) };
    }
    if (mech.cord2) {
      patch.cord2 = { x: +(mech.cord2.x * sx).toFixed(1), y: +(mech.cord2.y * sy).toFixed(1) };
    }
    if (mech.pulleyRadius) {
      patch.pulleyRadius = Math.max(12, Math.round(mech.pulleyRadius * sAvg));
    }
  } else if (el.type === 'polygon') {
    const poly = el as PolygonElement;
    const sx = el.w > 0 ? w / el.w : 1;
    const sy = el.h > 0 ? h / el.h : 1;
    patch.points = poly.points.map((pt) => ({
      x: +(pt.x * sx).toFixed(2),
      y: +(pt.y * sy).toFixed(2),
    }));
  }
  return patch;
}

function resizeGroup(gest: Extract<Gesture, { kind: 'resize' }>, p: Point, e: PointerEvent) {
  const { box, handle, originals } = gest;
  const [hx, hy] = HANDLE_DIRS[handle];
  const anchor = { x: box.x + (hx === -1 ? box.w : hx === 1 ? 0 : box.w / 2), y: box.y + (hy === -1 ? box.h : hy === 1 ? 0 : box.h / 2) };
  let sx = hx ? Math.max(0.02, ((p.x - anchor.x) * hx) / box.w) : 1;
  let sy = hy ? Math.max(0.02, ((p.y - anchor.y) * hy) / box.h) : 1;
  const corner = hx !== 0 && hy !== 0;
  if (corner && !e.shiftKey) {
    const s = Math.max(sx, sy);
    sx = s;
    sy = s;
  }
  const s = useBoard.getState();
  s.updateElements([...originals.keys()], (cur) => {
    const o = originals.get(cur.id)!;
    const oc = center(o);
    const nc = { x: anchor.x + (oc.x - anchor.x) * sx, y: anchor.y + (oc.y - anchor.y) * sy };
    if (o.type === 'text') {
      const w = o.w * sx;
      const fs = corner ? Math.max(6, o.style.fontSize * sx) : o.style.fontSize;
      const h = o.h * (corner ? sx : 1);
      return { x: nc.x - w / 2, y: nc.y - h / 2, w, style: { ...o.style, fontSize: fs } };
    }
    const w = Math.max(2, o.w * sx);
    const h = Math.max(2, o.h * sy);
    const patch: any = { x: nc.x - w / 2, y: nc.y - h / 2, w, h };
    if (o.type === 'bezier') {
      const bez = o as BezierElement;
      patch.nodes = bez.nodes.map((n) => ({
        x: +(n.x * sx).toFixed(2),
        y: +(n.y * sy).toFixed(2),
        cpIn: n.cpIn ? { x: +(n.cpIn.x * sx).toFixed(2), y: +(n.cpIn.y * sy).toFixed(2) } : undefined,
        cpOut: n.cpOut ? { x: +(n.cpOut.x * sx).toFixed(2), y: +(n.cpOut.y * sy).toFixed(2) } : undefined,
      }));
    } else if (o.type === 'polygon') {
      const poly = o as PolygonElement;
      patch.points = poly.points.map((pt) => ({
        x: +(pt.x * sx).toFixed(2),
        y: +(pt.y * sy).toFixed(2),
      }));
    }
    return patch;
  });
}

/* --------------------------------- Handlers -------------------------------- */

export const selectTool: ToolHandler = {
  onDown(ctx, e) {
    const s = useBoard.getState();
    const target = e.target as HTMLElement;
    const p = ctx.toPage(e);
    const handle = target.closest<HTMLElement>('[data-handle]')?.dataset.handle as HandleId | undefined;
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
      const inside = sel.length === 1 ? pointInElement(p, sel[0]) : (() => {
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
    g = { kind: 'marquee', start: p, base };
  },

  onMove(ctx, e) {
    if (!g) return;
    const s = useBoard.getState();
    const p = ctx.toPage(e);
    const zoom = ctx.zoom();

    if (g.kind === 'move') {
      let dx = p.x - g.start.x;
      let dy = p.y - g.start.y;
      if (!g.moved && Math.hypot(dx, dy) < 3 / zoom) return;

      if (!g.duplicated && e.altKey) {
        g.duplicated = true;
        const originalEls = [...g.originals.values()];
        const clones: BoardElement[] = originalEls.map((orig) => {
          const clone = structuredClone(orig);
          clone.id = uid();
          return clone;
        });
        s.addElements(clones, { select: true, history: true });
        g.originals = new Map(clones.map((c) => [c.id, c]));
        g.moved = true;
      }

      if (e.shiftKey) {
        if (Math.abs(dx) > Math.abs(dy)) dy = 0;
        else dx = 0;
      }
      if (!e.altKey) {
        const moving = { ...g.box, x: g.box.x + dx, y: g.box.y + dy };
        const snap = snapBox(moving, g.targets, SNAP_PX / zoom);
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

    if (g.kind === 'resize') {
      ensureHistory(g);
      if (g.single) {
        const patch = resizeSingle(g.single, g.handle, p, e);
        s.updateElements([g.single.id], patch);
      } else {
        resizeGroup(g, p, e);
      }
      return;
    }

    if (g.kind === 'rotate') {
      ensureHistory(g);
      const angle = Math.atan2(p.y - g.c.y, p.x - g.c.x);
      let delta = ((angle - g.startAngle) * 180) / Math.PI;
      const originals = g.originals;
      const c = g.c;
      const shouldSnap = e.shiftKey || e.ctrlKey;
      if (g.single) {
        let rot = g.single.rotation + delta;
        if (shouldSnap) rot = snapAngle(rot, 15);
        rot = normalizeAngle(rot);
        s.updateElements([g.single.id], { rotation: rot });
        s.setDraft({ kind: 'rotation', x: p.x, y: p.y, angle: rot });
      } else {
        if (shouldSnap) delta = snapAngle(delta, 15);
        s.updateElements([...originals.keys()], (cur) => {
          const o = originals.get(cur.id)!;
          const nc = rotatePoint(center(o), c, delta);
          return { x: nc.x - o.w / 2, y: nc.y - o.h / 2, rotation: normalizeAngle(o.rotation + delta) };
        });
        s.setDraft({ kind: 'rotation', x: p.x, y: p.y, angle: normalizeAngle(delta) });
      }
      return;
    }

    if (g.kind === 'optic-focus') {
      ensureHistory(g);
      const opt = g.single as OpticElement;
      const c = center(opt);
      const local = rotatePoint(p, c, -opt.rotation);
      const lx = local.x - opt.x;
      const cx = opt.w / 2;
      let newF = opt.focalLength;
      if (opt.opticKind === 'mirror-concave') {
        const curveAmp = Math.min(opt.w * 0.14, 28);
        const vx = cx + curveAmp;
        newF = Math.round(Math.max(20, Math.min(opt.w * 0.45, vx - lx)));
      } else if (opt.opticKind === 'mirror-convex') {
        const curveAmp = Math.min(opt.w * 0.14, 28);
        const vx = cx - curveAmp;
        newF = Math.round(Math.max(20, Math.min(opt.w * 0.45, lx - vx)));
      } else {
        newF = Math.round(Math.max(20, Math.min(opt.w * 0.45, Math.abs(lx - cx))));
      }
      s.updateElements([opt.id], { focalLength: newF });
      return;
    }

    if (g.kind === 'linear-endpoint') {
      ensureHistory(g);
      const pageEls = selectPage(s).elements;
      let targetP = p;
      if (g.single.type === 'circuit') {
        const snapTargets = getCircuitSnapPoints(pageEls, new Set([g.single.id]));
        const snap = findSnapPoint(p, snapTargets, 18 / ctx.zoom());
        if (snap) targetP = snap.point;
      } else {
        const snapTargets = getMechanicsSnapPoints(pageEls, new Set([g.single.id]));
        const snap = findSnapPoint(p, snapTargets, 18 / ctx.zoom());
        if (snap) targetP = snap.point;
      }

      const geom = g.which === 'end'
        ? linearGeometry(g.fixedPoint, targetP, g.single.h, e.shiftKey)
        : linearGeometry(targetP, g.fixedPoint, g.single.h, e.shiftKey);
      s.updateElements([g.single.id], geom);
      return;
    }

    if (g.kind === 'plane-orbit') {
      ensureHistory(g);
      const dx = p.x - g.startPos.x;
      const dy = p.y - g.startPos.y;
      const newYaw = normalizeAngle(Math.round(g.startYaw + dx * 0.75));
      const newPitch = Math.max(5, Math.min(85, Math.round(g.startPitch - dy * 0.5)));
      s.updateElements([g.single.id], { yaw: newYaw, pitch: newPitch });
      return;
    }

    if (g.kind === 'pulley-cord') {
      ensureHistory(g);
      const pageEls = selectPage(s).elements;
      const snapTargets = getMechanicsSnapPoints(pageEls, new Set([g.single.id]));
      const snap = findSnapPoint(p, snapTargets, 16 / ctx.zoom());
      const targetP = snap ? snap.point : p;

      const mech = g.single as MechanicsElement;
      const c = center(mech);
      const local = rotatePoint(targetP, c, -mech.rotation);
      const lx = local.x - mech.x;
      const ly = local.y - mech.y;
      s.updateElements([mech.id], {
        [g.which]: { x: Math.round(lx), y: Math.round(ly) },
      } as Partial<MechanicsElement>);
      return;
    }

    if (g.kind === 'marquee') {
      const box = {
        x: Math.min(g.start.x, p.x),
        y: Math.min(g.start.y, p.y),
        w: Math.abs(p.x - g.start.x),
        h: Math.abs(p.y - g.start.y),
      };
      s.setDraft({ kind: 'marquee', ...box });
      const hit = selectPage(s).elements.filter((el) => boxesIntersect(aabb(el), box)).map((el) => el.id);
      s.setSelection([...new Set([...g.base, ...hit])]);
    }
  },

  onUp() {
    const s = useBoard.getState();
    if (g && g.kind === 'pulley-cord') {
      normalizePulleyBounds(g.single.id);
    }
    g = null;
    s.setGuides([]);
    if (s.draft) s.setDraft(null);
  },

  onCancel(_ctx: ToolContext) {
    g = null;
    const s = useBoard.getState();
    s.setGuides([]);
    s.setDraft(null);
  },
};

