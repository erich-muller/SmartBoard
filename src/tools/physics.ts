import { useBoard, selectPage } from '../store/board';
import { uid } from '../model/defaults';
import { snapAngle } from '../model/geometry';
import type {
  AtomElement,
  BezierNode,
  CircuitElement,
  CircuitKind,
  MechanicsElement,
  MechanicsKind,
  OpticElement,
  OpticKind,
  Point,
} from '../model/types';
import type { ToolHandler } from './types';
import { getCircuitSnapPoints, getMechanicsSnapPoints, findSnapPoint } from '../lib/physicsSnapping';

let start: Point | null = null;
let currentId: string | null = null;

// Multi-point wire state
let currentWireNodes: BezierNode[] = [];
let draggingWireHandle = false;

export function finishActiveWire() {
  if (currentWireNodes.length >= 2) {
    commitWire(currentWireNodes);
  } else {
    cancelActiveWire();
  }
}

export function cancelActiveWire() {
  currentWireNodes = [];
  draggingWireHandle = false;
  useBoard.getState().setDraft(null);
}

export function undoLastWireNode(): boolean {
  if (currentWireNodes.length > 0) {
    currentWireNodes.pop();
    const s = useBoard.getState();
    if (currentWireNodes.length === 0) {
      s.setDraft(null);
    } else {
      const last = currentWireNodes[currentWireNodes.length - 1];
      s.setDraft({
        kind: 'bezier',
        nodes: currentWireNodes,
        current: { x: last.x, y: last.y },
        style: { ...s.toolStyles.circuit },
        closed: false,
      });
    }
    return true;
  }
  return false;
}

export function hasActiveWire(): boolean {
  return currentWireNodes.length > 0;
}

function commitWire(nodes: BezierNode[]) {
  if (nodes.length < 2) {
    cancelActiveWire();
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
  const el: CircuitElement = {
    id: uid(),
    type: 'circuit',
    circuitKind: 'wire',
    x,
    y,
    w,
    h,
    rotation: 0,
    style: { ...s.toolStyles.circuit },
    value: '',
    showLabel: false,
    fontSize: 13,
    componentHeight: h,
    nodes: localNodes,
  };

  s.addElements([el], { select: true });
  s.setDraft(null);
  currentWireNodes = [];
  draggingWireHandle = false;
}

/** Calculates unrotated bounding box and rotation angle from start point `a` to end point `b`. */
export function linearGeometry(a: Point, b: Point, height: number, shift: boolean) {
  let dx = b.x - a.x;
  let dy = b.y - a.y;
  let len = Math.hypot(dx, dy);
  let angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  if (shift) angle = snapAngle(angle, 15);
  const rad = (angle * Math.PI) / 180;
  const cx = a.x + (Math.cos(rad) * len) / 2;
  const cy = a.y + (Math.sin(rad) * len) / 2;
  return {
    x: cx - Math.max(16, len) / 2,
    y: cy - height / 2,
    w: Math.max(16, len),
    h: height,
    rotation: angle,
  };
}

/* -------------------------------------------------------------------------- */
/*                                1. CIRCUIT TOOL                             */
/* -------------------------------------------------------------------------- */

export function defaultCircuitProps(kind: CircuitKind): Partial<CircuitElement> {
  switch (kind) {
    case 'wire':
      return { w: 120, h: 40, value: '' };
    case 'resistor':
      return { w: 140, h: 44, value: '10 Ω' };
    case 'battery':
      return { w: 120, h: 44, value: '12 V' };
    case 'bulb':
      return { w: 100, h: 48, lit: false, value: '' };
    case 'switch':
      return { w: 120, h: 44, closed: false, value: '' };
    case 'capacitor':
      return { w: 100, h: 44, value: '100 µF' };
    case 'voltmeter':
      return { w: 100, h: 48, value: 'V' };
    case 'ammeter':
      return { w: 100, h: 48, value: 'A' };
    default:
      return { w: 120, h: 44, value: '' };
  }
}

export const circuitTool: ToolHandler = {
  onDown(ctx, e) {
    const s = useBoard.getState();
    const pageEls = selectPage(s).elements;
    const snapTargets = getCircuitSnapPoints(pageEls);
    const snap = findSnapPoint(ctx.toPage(e), snapTargets, 18 / ctx.zoom());
    const p = snap ? snap.point : ctx.toPage(e);

    if (s.circuitKind === 'wire') {
      if (currentWireNodes.length >= 2) {
        const first = currentWireNodes[0];
        if (Math.hypot(p.x - first.x, p.y - first.y) < 18 / ctx.zoom()) {
          commitWire(currentWireNodes);
          return;
        }

        const last = currentWireNodes[currentWireNodes.length - 1];
        if (Math.hypot(p.x - last.x, p.y - last.y) < 14 / ctx.zoom()) {
          commitWire(currentWireNodes);
          return;
        }
      }

      currentWireNodes.push({ x: p.x, y: p.y });
      draggingWireHandle = true;

      s.setDraft({
        kind: 'bezier',
        nodes: currentWireNodes,
        current: p,
        style: { ...s.toolStyles.circuit },
        closed: false,
      });
      return;
    }

    start = p;
    const kind = s.circuitKind;
    const defaults = defaultCircuitProps(kind);
    const style = { ...s.toolStyles.circuit };
    const h = defaults.h || 44;

    const el: CircuitElement = {
      id: uid(),
      type: 'circuit',
      circuitKind: kind,
      x: start.x,
      y: start.y - h / 2,
      w: 1,
      h,
      rotation: 0,
      style,
      value: defaults.value || '',
      closed: defaults.closed ?? false,
      lit: defaults.lit ?? false,
      showLabel: true,
      fontSize: 13,
      componentHeight: h,
    };

    currentId = el.id;
    s.addElements([el]);
  },

  onMove(ctx, e) {
    const s = useBoard.getState();
    const pageEls = selectPage(s).elements;
    const snapTargets = getCircuitSnapPoints(pageEls, currentId ? new Set([currentId]) : undefined);
    const snap = findSnapPoint(ctx.toPage(e), snapTargets, 18 / ctx.zoom());
    const p = snap ? snap.point : ctx.toPage(e);

    if (s.circuitKind === 'wire') {
      if (!currentWireNodes.length) return;
      if (draggingWireHandle) {
        const last = currentWireNodes[currentWireNodes.length - 1];
        const dx = p.x - last.x;
        const dy = p.y - last.y;
        if (Math.hypot(dx, dy) > 3) {
          last.cpOut = { x: dx, y: dy };
          last.cpIn = { x: -dx, y: -dy };
        }
      }

      let isClose = false;
      if (currentWireNodes.length >= 2) {
        const first = currentWireNodes[0];
        isClose = Math.hypot(p.x - first.x, p.y - first.y) < 18 / ctx.zoom();
      }

      s.setDraft({
        kind: 'bezier',
        nodes: currentWireNodes,
        current: isClose ? { x: currentWireNodes[0].x, y: currentWireNodes[0].y } : p,
        style: { ...s.toolStyles.circuit },
        closed: isClose,
      });
      return;
    }

    if (!start || !currentId) return;
    const defaults = defaultCircuitProps(s.circuitKind);
    const compH = defaults.h || 44;

    s.updateElements([currentId], linearGeometry(start, p, compH, e.shiftKey));
  },

  onUp(ctx, e) {
    const s = useBoard.getState();
    if (s.circuitKind === 'wire') {
      draggingWireHandle = false;
      return;
    }

    if (!start || !currentId) return;
    const p = ctx.toPage(e);
    const dist = Math.hypot(p.x - start.x, p.y - start.y);

    if (dist < 6 / ctx.zoom()) {
      // Single click: place centered horizontally with standard length
      const defaults = defaultCircuitProps(s.circuitKind);
      const dw = defaults.w || 130;
      const dh = defaults.h || 44;
      s.updateElements([currentId], {
        x: Math.round(start.x - dw / 2),
        y: Math.round(start.y - dh / 2),
        w: dw,
        h: dh,
        rotation: 0,
      });
    }

    s.setSelection([currentId]);
    start = null;
    currentId = null;
  },

  onCancel() {
    cancelActiveWire();
    if (currentId) useBoard.getState().deleteElements([currentId], { history: false });
    start = null;
    currentId = null;
  },
};

/* -------------------------------------------------------------------------- */
/*                                 2. OPTIC TOOL                              */
/* -------------------------------------------------------------------------- */

export function defaultOpticProps(kind: OpticKind): Partial<OpticElement> {
  switch (kind) {
    case 'mirror-plane':
      return { w: 60, h: 220, focalLength: 80 };
    case 'mirror-concave':
      return { w: 260, h: 180, focalLength: 70 };
    case 'mirror-convex':
      return { w: 260, h: 180, focalLength: 70 };
    case 'lens-converging':
      return { w: 280, h: 180, focalLength: 75 };
    case 'lens-diverging':
      return { w: 280, h: 180, focalLength: 75 };
    default:
      return { w: 200, h: 180, focalLength: 75 };
  }
}

export const opticTool: ToolHandler = {
  onDown(ctx, e) {
    const s = useBoard.getState();
    start = ctx.toPage(e);
    const kind = s.opticKind;
    const defaults = defaultOpticProps(kind);
    const style = { ...s.toolStyles.optic };

    const el: OpticElement = {
      id: uid(),
      type: 'optic',
      opticKind: kind,
      x: start.x,
      y: start.y,
      w: 1,
      h: 1,
      rotation: 0,
      style,
      focalLength: defaults.focalLength || 75,
      showAxis: true,
      showPoints: true,
      fontSize: 12,
    };

    currentId = el.id;
    s.addElements([el]);
  },

  onMove(ctx, e) {
    if (!start || !currentId) return;
    const s = useBoard.getState();
    const p = ctx.toPage(e);
    const minX = Math.min(start.x, p.x);
    const minY = Math.min(start.y, p.y);
    const w = Math.max(30, Math.abs(p.x - start.x));
    const h = Math.max(30, Math.abs(p.y - start.y));

    s.updateElements([currentId], { x: minX, y: minY, w, h });
  },

  onUp(ctx, e) {
    if (!start || !currentId) return;
    const s = useBoard.getState();
    const p = ctx.toPage(e);
    const dist = Math.hypot(p.x - start.x, p.y - start.y);

    if (dist < 6 / ctx.zoom()) {
      const defaults = defaultOpticProps(s.opticKind);
      const dw = defaults.w || 260;
      const dh = defaults.h || 180;
      s.updateElements([currentId], {
        x: Math.round(start.x - dw / 2),
        y: Math.round(start.y - dh / 2),
        w: dw,
        h: dh,
      });
    }

    s.setSelection([currentId]);
    start = null;
    currentId = null;
  },

  onCancel() {
    if (currentId) useBoard.getState().deleteElements([currentId], { history: false });
    start = null;
    currentId = null;
  },
};

/* -------------------------------------------------------------------------- */
/*                               3. MECHANICS TOOL                            */
/* -------------------------------------------------------------------------- */

export function defaultMechanicsProps(kind: MechanicsKind): Partial<MechanicsElement> {
  switch (kind) {
    case 'ground':
      return { w: 260, h: 24, hatchSpacing: 12, hatchLength: 10, hatchFlip: false };
    case 'pulley':
      return {
        w: 140,
        h: 160,
        pulleyRadius: 26,
        cord1: { x: 70 - 26, y: 150 },
        cord2: { x: 70 + 26, y: 150 },
      };
    case 'spring':
      return { w: 180, h: 44, coils: 8, deltaX: 0 };
    default:
      return { w: 150, h: 100 };
  }
}

export const mechanicsTool: ToolHandler = {
  onDown(ctx, e) {
    const s = useBoard.getState();
    const pageEls = selectPage(s).elements;
    const snapTargets = getMechanicsSnapPoints(pageEls);
    const snap = findSnapPoint(ctx.toPage(e), snapTargets, 18 / ctx.zoom());
    start = snap ? snap.point : ctx.toPage(e);

    const kind = s.mechanicsKind;
    const defaults = defaultMechanicsProps(kind);
    const style = { ...s.toolStyles.mechanics };

    const el: MechanicsElement = {
      id: uid(),
      type: 'mechanics',
      mechanicsKind: kind,
      x: start.x,
      y: start.y,
      w: 1,
      h: 1,
      rotation: 0,
      style,
      hatchSpacing: defaults.hatchSpacing || 12,
      hatchLength: defaults.hatchLength || 10,
      hatchFlip: defaults.hatchFlip || false,
      pulleyRadius: defaults.pulleyRadius || 26,
      wheelPos: { x: 70, y: 34 },
      cord1: defaults.cord1,
      cord2: defaults.cord2,
      coils: defaults.coils || 8,
      deltaX: 0,
    };

    currentId = el.id;
    s.addElements([el]);
  },

  onMove(ctx, e) {
    if (!start || !currentId) return;
    const s = useBoard.getState();
    const pageEls = selectPage(s).elements;
    const snapTargets = getMechanicsSnapPoints(pageEls, currentId ? new Set([currentId]) : undefined);
    const snap = findSnapPoint(ctx.toPage(e), snapTargets, 18 / ctx.zoom());
    const p = snap ? snap.point : ctx.toPage(e);

    if (s.mechanicsKind === 'ground') {
      s.updateElements([currentId], linearGeometry(start, p, 24, e.shiftKey));
      return;
    }

    if (s.mechanicsKind === 'spring') {
      s.updateElements([currentId], linearGeometry(start, p, 44, e.shiftKey));
      return;
    }

    // Pulley: box resize
    const minX = Math.min(start.x, p.x);
    const minY = Math.min(start.y, p.y);
    const w = Math.max(30, Math.abs(p.x - start.x));
    const h = Math.max(30, Math.abs(p.y - start.y));
    const cx = w / 2;
    const r = Math.min(26, w * 0.25);

    s.updateElements([currentId], {
      x: minX,
      y: minY,
      w,
      h,
      pulleyRadius: r,
      wheelPos: { x: cx, y: r + 8 },
      cord1: { x: cx - r, y: h - 10 },
      cord2: { x: cx + r, y: h - 10 },
    } as Partial<MechanicsElement>);
  },

  onUp(ctx, e) {
    if (!start || !currentId) return;
    const s = useBoard.getState();
    const p = ctx.toPage(e);
    const dist = Math.hypot(p.x - start.x, p.y - start.y);

    if (dist < 6 / ctx.zoom()) {
      const defaults = defaultMechanicsProps(s.mechanicsKind);
      const dw = defaults.w || 200;
      const dh = defaults.h || 120;
      s.updateElements([currentId], {
        x: Math.round(start.x - dw / 2),
        y: Math.round(start.y - dh / 2),
        w: dw,
        h: dh,
        rotation: 0,
        cord1: defaults.cord1,
        cord2: defaults.cord2,
      } as Partial<MechanicsElement>);
    }

    s.setSelection([currentId]);
    start = null;
    currentId = null;
  },

  onCancel() {
    if (currentId) useBoard.getState().deleteElements([currentId], { history: false });
    start = null;
    currentId = null;
  },
};

/* -------------------------------------------------------------------------- */
/*                                 4. ATOM TOOL                               */
/* -------------------------------------------------------------------------- */

export const atomTool: ToolHandler = {
  onDown(ctx, e) {
    const s = useBoard.getState();
    start = ctx.toPage(e);
    const style = { ...s.toolStyles.atom };

    const el: AtomElement = {
      id: uid(),
      type: 'atom',
      x: start.x - 130,
      y: start.y - 130,
      w: 260,
      h: 260,
      rotation: 0,
      style,
      protons: 6,
      neutrons: 6,
      electrons: 6,
      symbol: 'C',
      elementName: 'Carbono',
      showLabels: true,
    };

    currentId = el.id;
    s.addElements([el]);
  },

  onMove(ctx, e) {
    if (!start || !currentId) return;
    const s = useBoard.getState();
    const p = ctx.toPage(e);
    const radius = Math.hypot(p.x - start.x, p.y - start.y);
    const size = Math.max(120, Math.round(radius * 2));

    s.updateElements([currentId], {
      x: Math.round(start.x - size / 2),
      y: Math.round(start.y - size / 2),
      w: size,
      h: size,
    });
  },

  onUp(ctx, e) {
    if (!start || !currentId) return;
    const s = useBoard.getState();
    const p = ctx.toPage(e);
    const dist = Math.hypot(p.x - start.x, p.y - start.y);

    if (dist < 6 / ctx.zoom()) {
      s.updateElements([currentId], {
        x: Math.round(start.x - 130),
        y: Math.round(start.y - 130),
        w: 260,
        h: 260,
      });
    }

    s.setSelection([currentId]);
    start = null;
    currentId = null;
  },

  onCancel() {
    if (currentId) useBoard.getState().deleteElements([currentId], { history: false });
    start = null;
    currentId = null;
  },
};
