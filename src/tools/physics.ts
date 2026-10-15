import { useBoard } from '../store/board';
import { uid } from '../model/defaults';
import type {
  CircuitElement,
  CircuitKind,
  MechanicsElement,
  MechanicsKind,
  OpticElement,
  OpticKind,
  Point,
} from '../model/types';
import type { ToolHandler } from './types';

let start: Point | null = null;
let currentId: string | null = null;

/* -------------------------------------------------------------------------- */
/*                                1. CIRCUIT TOOL                             */
/* -------------------------------------------------------------------------- */

export function defaultCircuitProps(kind: CircuitKind): Partial<CircuitElement> {
  switch (kind) {
    case 'wire':
      return { w: 120, h: 40, value: '' };
    case 'resistor':
      return { w: 140, h: 50, value: '10 Ω' };
    case 'battery':
      return { w: 120, h: 60, value: '12 V' };
    case 'bulb':
      return { w: 90, h: 70, lit: false, value: '' };
    case 'switch':
      return { w: 120, h: 50, closed: false, value: '' };
    case 'capacitor':
      return { w: 100, h: 60, value: '100 µF' };
    case 'voltmeter':
      return { w: 90, h: 70, value: 'V' };
    case 'ammeter':
      return { w: 90, h: 70, value: 'A' };
    default:
      return { w: 120, h: 50, value: '' };
  }
}

export const circuitTool: ToolHandler = {
  onDown(ctx, e) {
    const s = useBoard.getState();
    start = ctx.toPage(e);
    const kind = s.circuitKind;
    const defaults = defaultCircuitProps(kind);
    const style = { ...s.toolStyles.circuit };

    const el: CircuitElement = {
      id: uid(),
      type: 'circuit',
      circuitKind: kind,
      x: start.x,
      y: start.y,
      w: 1,
      h: 1,
      rotation: 0,
      style,
      value: defaults.value || '',
      closed: defaults.closed ?? false,
      lit: defaults.lit ?? false,
      showLabel: true,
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
    const w = Math.max(20, Math.abs(p.x - start.x));
    const h = Math.max(20, Math.abs(p.y - start.y));

    s.updateElements([currentId], { x: minX, y: minY, w, h });
  },

  onUp(ctx, e) {
    if (!start || !currentId) return;
    const s = useBoard.getState();
    const p = ctx.toPage(e);
    const dist = Math.hypot(p.x - start.x, p.y - start.y);

    if (dist < 6 / ctx.zoom()) {
      // Single click: place centered with standard proportions
      const defaults = defaultCircuitProps(s.circuitKind);
      const dw = defaults.w || 120;
      const dh = defaults.h || 50;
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
      return { w: 280, h: 36, hatchSide: 'bottom', hatchSpacing: 12 };
    case 'pulley':
      return { w: 120, h: 160, pulleyRadius: 28, cordLeftY: 150, cordRightY: 150 };
    case 'spring':
      return { w: 60, h: 180, coils: 8, deltaX: 0 };
    default:
      return { w: 150, h: 100 };
  }
}

export const mechanicsTool: ToolHandler = {
  onDown(ctx, e) {
    const s = useBoard.getState();
    start = ctx.toPage(e);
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
      hatchSide: defaults.hatchSide || 'bottom',
      hatchSpacing: defaults.hatchSpacing || 12,
      pulleyRadius: defaults.pulleyRadius || 28,
      cordLeftY: defaults.cordLeftY || 150,
      cordRightY: defaults.cordRightY || 150,
      coils: defaults.coils || 8,
      deltaX: 0,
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
    const w = Math.max(20, Math.abs(p.x - start.x));
    const h = Math.max(20, Math.abs(p.y - start.y));

    s.updateElements([currentId], {
      x: minX,
      y: minY,
      w,
      h,
      cordLeftY: h - 8,
      cordRightY: h - 8,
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
        cordLeftY: dh - 8,
        cordRightY: dh - 8,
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
