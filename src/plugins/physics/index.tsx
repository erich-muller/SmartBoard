import { Atom as AtomIcon, Eye, FlipVertical2, Lightbulb, Power, Ruler } from 'lucide-react';
import type { BoardElement, Point } from '../../model/types';
import type { ElementDef, ElementHandle, Field, FieldOption, Plugin, ToolHandler, VertexSpec } from '../../sdk/types';
import { definePlugin } from '../../sdk/define';
import { createBoxTool, createPathTool, createSegmentTool, segmentBox, switchHandler } from '../../sdk/tools';
import { makeElement, resolveToolProps, resolveToolStyle, useToolProps, type ElementBox } from '../../sdk/api';
import { getPage, useBoard } from '../../store/board';
import { center, rotatePoint } from '../../model/geometry';
import { nodesBounds, refitBox, scaleNodes, scalePoint } from '../../lib/curves';
import { CircuitView, MechanicsView, OpticView, getOpticFocusX } from './views';
import { findSnapPoint, getCircuitSnapPoints, getMechanicsSnapPoints, type SnapTargetPoint } from './snapping';
import {
  AmmeterIcon, BatteryIcon, BulbIcon, CapacitorIcon, ConcaveMirrorIcon, ConvergingLensIcon, ConvexMirrorIcon,
  DivergingLensIcon, GroundIcon, PlaneMirrorIcon, PulleyIcon, ResistorIcon, SpringIcon, SwitchIcon, VoltmeterIcon,
  WireIcon,
} from './icons';
import type {
  CircuitElement, CircuitKind, MechanicsElement, MechanicsKind, OpticElement, OpticKind,
} from './types';

const SNAP_PX = 18;

type SnapSource = (elements: BoardElement[], exclude?: Set<string>) => SnapTargetPoint[];

function snapWith(source: SnapSource, p: Point, zoom: number, elements: BoardElement[], exclude?: string): Point {
  const hit = findSnapPoint(p, source(elements, exclude ? new Set([exclude]) : undefined), SNAP_PX / zoom);
  return hit ? hit.point : p;
}

/** Start/end handles for components drawn as a segment (resistor, spring, ground…). */
function endpointHandles<E extends BoardElement>(source: SnapSource) {
  return (el: E): ElementHandle<E>[] => {
    const handle = (which: 'start' | 'end'): ElementHandle<E> => ({
      id: which,
      x: which === 'start' ? 0 : el.w,
      y: el.h / 2,
      title: 'Arraste para mover a extremidade',
      drag: ({ el: s, page, event, zoom, elements }) => {
        const c = center(s);
        const a = rotatePoint({ x: s.x, y: s.y + s.h / 2 }, c, s.rotation);
        const b = rotatePoint({ x: s.x + s.w, y: s.y + s.h / 2 }, c, s.rotation);
        const p = snapWith(source, page, zoom, elements, s.id);
        const box = which === 'end' ? segmentBox(a, p, s.h, event.shiftKey) : segmentBox(p, b, s.h, event.shiftKey);
        return box as Partial<E>;
      },
    });
    return [handle('start'), handle('end')];
  };
}

const option = <K extends string>(value: K, label: string, icon: FieldOption['icon']): FieldOption => ({ value, label, icon });

/* ------------------------------------------------------------------------------------------------ */
/*                                             Circuits                                              */
/* ------------------------------------------------------------------------------------------------ */

const CIRCUIT: Record<CircuitKind, { label: string; icon: FieldOption['icon']; w: number; h: number; value: string }> = {
  wire: { label: 'Fio', icon: WireIcon, w: 120, h: 40, value: '' },
  resistor: { label: 'Resistor', icon: ResistorIcon, w: 140, h: 44, value: '10 Ω' },
  battery: { label: 'Pilha', icon: BatteryIcon, w: 120, h: 44, value: '12 V' },
  bulb: { label: 'Lâmpada', icon: BulbIcon, w: 100, h: 48, value: '' },
  switch: { label: 'Chave', icon: SwitchIcon, w: 120, h: 44, value: '' },
  capacitor: { label: 'Capacitor', icon: CapacitorIcon, w: 100, h: 44, value: '100 µF' },
  voltmeter: { label: 'Voltímetro', icon: VoltmeterIcon, w: 100, h: 48, value: 'V' },
  ammeter: { label: 'Amperímetro', icon: AmmeterIcon, w: 100, h: 48, value: 'A' },
};

const COMPONENTS = (Object.keys(CIRCUIT) as CircuitKind[]).filter((k) => k !== 'wire');
const hasValue = (k: unknown) => k === 'resistor' || k === 'battery' || k === 'capacitor';
const circuitOption = (k: CircuitKind) => option(k, CIRCUIT[k].label, CIRCUIT[k].icon);

const circuitValueFields: Field<CircuitElement>[] = [
  { key: 'value', label: 'Valor', type: 'text', placeholder: '10 Ω', visible: (v) => hasValue(v.circuitKind) },
  { key: 'closed', label: 'Fechada', type: 'toggle', icon: Power, visible: (v) => v.circuitKind === 'switch' },
  { key: 'lit', label: 'Acesa', type: 'toggle', icon: Lightbulb, visible: (v) => v.circuitKind === 'bulb' },
];

const isPathWire = (el: CircuitElement) => el.circuitKind === 'wire' && !!el.nodes && el.nodes.length >= 2;

const wireVertices: VertexSpec<CircuitElement> = {
  get: (el) => el.nodes ?? [],
  set: (el, pts) => ({ nodes: pts.map((p, i) => ({ ...(el.nodes?.[i] ?? {}), x: p.x, y: p.y })) }),
  closed: () => false,
  min: 2,
  normalize: (el) => {
    const nodes = el.nodes ?? [];
    const fit = refitBox(el, nodes);
    return fit && { ...fit.box, nodes: nodes.map((n) => ({ ...n, x: +(n.x - fit.dx).toFixed(2), y: +(n.y - fit.dy).toFixed(2) })) };
  },
};

const circuitEndpoints = endpointHandles<CircuitElement>(getCircuitSnapPoints);

const circuitElement: ElementDef<CircuitElement> = {
  type: 'circuit',
  label: 'Componente elétrico',
  icon: ResistorIcon,
  render: CircuitView,
  styleKeys: ['stroke', 'strokeWidth', 'opacity'],
  resizeHandles: (el) => (isPathWire(el) ? ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'] : []),
  fields: [
    {
      key: 'circuitKind',
      label: 'Componente',
      type: 'choice',
      options: COMPONENTS.map(circuitOption),
      visible: (v) => v.circuitKind !== 'wire',
      apply: (el, v) => {
        const kind = v as CircuitKind;
        // Keep custom values, replace the default value of the previous component.
        const value = el.value === CIRCUIT[el.circuitKind].value ? CIRCUIT[kind].value : el.value;
        return { circuitKind: kind, value };
      },
    },
    ...circuitValueFields,
  ],
  handles: (el) => (el.circuitKind === 'wire' && el.nodes ? [] : circuitEndpoints(el)),
  vertices: wireVertices,
  scale: (el, sx, sy) => (el.nodes ? { nodes: scaleNodes(el.nodes, sx, sy) } : {}),
  outline: (el) => (el.nodes ? el.nodes : [{ x: 0, y: el.h / 2 }, { x: el.w, y: el.h / 2 }]),
  onDoubleClick: (el) => {
    const s = useBoard.getState();
    if (el.circuitKind === 'switch') s.updateElements([el.id], { closed: !el.closed });
    else if (el.circuitKind === 'bulb') s.updateElements([el.id], { lit: !el.lit });
    else if (isPathWire(el)) s.setVertexEditId(el.id);
  },
};

const circuitSnap = (p: Point, ctx: { zoom: () => number }) => snapWith(getCircuitSnapPoints, p, ctx.zoom(), getPage().elements);

const componentTool = createSegmentTool({
  toolId: 'circuit',
  size: (props) => CIRCUIT[props.circuitKind as CircuitKind] ?? CIRCUIT.resistor,
  snap: circuitSnap,
});

const wireTool = createPathTool({
  toolId: 'circuit',
  closable: false,
  snap: circuitSnap,
  commit(nodes) {
    const box: ElementBox = nodesBounds(nodes);
    return makeElement<CircuitElement>('circuit', box, resolveToolStyle('circuit'), {
      circuitKind: 'wire',
      value: '',
      nodes: nodes.map((n) => ({
        x: +(n.x - box.x).toFixed(2),
        y: +(n.y - box.y).toFixed(2),
        cpIn: n.cpIn ? { ...n.cpIn } : undefined,
        cpOut: n.cpOut ? { ...n.cpOut } : undefined,
      })),
    });
  },
});

const circuitHandler: ToolHandler = switchHandler(
  () => (resolveToolProps('circuit').circuitKind === 'wire' ? wireTool : componentTool.handler),
  [wireTool, componentTool.handler],
);

function useCircuitIcon() {
  const { circuitKind } = useToolProps<{ circuitKind: CircuitKind }>('circuit');
  return CIRCUIT[circuitKind]?.icon ?? ResistorIcon;
}

/* ------------------------------------------------------------------------------------------------ */
/*                                              Optics                                               */
/* ------------------------------------------------------------------------------------------------ */

const OPTIC: Record<OpticKind, { label: string; icon: FieldOption['icon']; w: number; h: number; f: number }> = {
  'mirror-plane': { label: 'Espelho plano', icon: PlaneMirrorIcon, w: 60, h: 220, f: 80 },
  'mirror-concave': { label: 'Espelho côncavo', icon: ConcaveMirrorIcon, w: 260, h: 180, f: 70 },
  'mirror-convex': { label: 'Espelho convexo', icon: ConvexMirrorIcon, w: 260, h: 180, f: 70 },
  'lens-converging': { label: 'Lente convergente', icon: ConvergingLensIcon, w: 280, h: 180, f: 75 },
  'lens-diverging': { label: 'Lente divergente', icon: DivergingLensIcon, w: 280, h: 180, f: 75 },
};

const opticFields: Field<OpticElement>[] = [
  {
    key: 'opticKind',
    label: 'Tipo',
    type: 'choice',
    options: (Object.keys(OPTIC) as OpticKind[]).map((k) => option(k, OPTIC[k].label, OPTIC[k].icon)),
  },
  { key: 'showAxis', label: 'Eixo principal', type: 'toggle', icon: Ruler, visible: (v) => v.opticKind !== 'mirror-plane' },
  { key: 'showPoints', label: 'Focos e centros', type: 'toggle', icon: Eye, visible: (v) => v.opticKind !== 'mirror-plane' },
  {
    key: 'focalLength',
    label: 'Distância focal',
    type: 'slider',
    min: 20,
    max: 200,
    unit: 'px',
    advanced: true,
    visible: (v) => v.opticKind !== 'mirror-plane',
  },
];

function focalFromLocal(el: OpticElement, lx: number): number {
  const cx = el.w / 2;
  const amp = Math.min(el.w * 0.14, 28);
  const raw =
    el.opticKind === 'mirror-concave' ? cx + amp - lx : el.opticKind === 'mirror-convex' ? lx - (cx - amp) : Math.abs(lx - cx);
  return Math.round(Math.max(20, Math.min(el.w * 0.45, raw)));
}

const opticElement: ElementDef<OpticElement> = {
  type: 'optic',
  label: 'Elemento óptico',
  icon: ConvergingLensIcon,
  render: OpticView,
  styleKeys: ['stroke', 'strokeWidth', 'opacity'],
  fields: opticFields,
  handles: (el) =>
    el.opticKind === 'mirror-plane'
      ? []
      : [
          {
            id: 'focus',
            x: getOpticFocusX(el),
            y: el.h / 2,
            title: 'Arraste para ajustar o foco',
            label: `f = ${Math.round(el.focalLength)}`,
            variant: 'diamond',
            cursor: 'ew-resize',
            drag: ({ el: s, local }) => ({ focalLength: focalFromLocal(s, local.x) }),
          },
        ],
};

const opticTool = createBoxTool({
  toolId: 'optic',
  size: (p) => OPTIC[p.opticKind as OpticKind] ?? OPTIC['lens-converging'],
  min: 30,
});

function useOpticIcon() {
  const { opticKind } = useToolProps<{ opticKind: OpticKind }>('optic');
  return OPTIC[opticKind]?.icon ?? ConvergingLensIcon;
}

/* ------------------------------------------------------------------------------------------------ */
/*                                             Mechanics                                             */
/* ------------------------------------------------------------------------------------------------ */

const MECHANICS: Record<MechanicsKind, { label: string; icon: FieldOption['icon']; w: number; h: number }> = {
  ground: { label: 'Superfície', icon: GroundIcon, w: 260, h: 24 },
  spring: { label: 'Mola', icon: SpringIcon, w: 180, h: 44 },
  pulley: { label: 'Polia', icon: PulleyIcon, w: 140, h: 160 },
};

const mechOption = (k: MechanicsKind) => option(k, MECHANICS[k].label, MECHANICS[k].icon);

function pulleyGeometry(w: number, h: number, r = 26) {
  const wheel = { x: Math.round(w / 2), y: Math.round(r + 8) };
  return {
    pulleyRadius: r,
    wheelPos: wheel,
    cord1: { x: wheel.x - r, y: Math.round(h - 10) },
    cord2: { x: wheel.x + r, y: Math.round(h - 10) },
  };
}

/** Grows/shrinks the pulley box around its wheel and cord ends after a cord is dragged. */
function normalizePulley(el: MechanicsElement): Partial<MechanicsElement> | void {
  const r = el.pulleyRadius || 26;
  const wheel = el.wheelPos ?? { x: el.w / 2, y: r + 8 };
  const c1 = el.cord1 ?? { x: wheel.x - r, y: el.h - 10 };
  const c2 = el.cord2 ?? { x: wheel.x + r, y: el.h - 10 };
  const pad = 8;
  const minX = Math.min(wheel.x - r, c1.x - 4, c2.x - 4) - pad;
  const minY = Math.min(wheel.y - r, c1.y - 4, c2.y - 4) - pad;
  const maxX = Math.max(wheel.x + r, c1.x + 4, c2.x + 4) + pad;
  const maxY = Math.max(wheel.y + r, c1.y + 4, c2.y + 4) + pad;
  const w = Math.max(40, maxX - minX);
  const h = Math.max(40, maxY - minY);
  if (Math.abs(minX) <= 2 && Math.abs(minY) <= 2 && Math.abs(w - el.w) <= 3 && Math.abs(h - el.h) <= 3) return;

  // Keep the wheel fixed on the page while the frame changes.
  const wheelPage = rotatePoint({ x: el.x + wheel.x, y: el.y + wheel.y }, center(el), el.rotation);
  const shift = (p: Point) => ({ x: Math.round(p.x - minX), y: Math.round(p.y - minY) });
  const newWheel = shift(wheel);
  const box = { x: 0, y: 0, w: Math.round(w), h: Math.round(h) };
  // Solve for x/y such that the rotated wheel lands on wheelPage.
  const local = { x: newWheel.x - box.w / 2, y: newWheel.y - box.h / 2 };
  const rad = (el.rotation * Math.PI) / 180;
  const rx = local.x * Math.cos(rad) - local.y * Math.sin(rad);
  const ry = local.x * Math.sin(rad) + local.y * Math.cos(rad);
  box.x = Math.round(wheelPage.x - rx - box.w / 2);
  box.y = Math.round(wheelPage.y - ry - box.h / 2);
  return { ...box, wheelPos: newWheel, cord1: shift(c1), cord2: shift(c2) };
}

const mechanicsEndpoints = endpointHandles<MechanicsElement>(getMechanicsSnapPoints);

function pulleyHandles(el: MechanicsElement): ElementHandle<MechanicsElement>[] {
  const g = pulleyGeometry(el.w, el.h, el.pulleyRadius);
  const cord = (which: 'cord1' | 'cord2'): ElementHandle<MechanicsElement> => {
    const p = el[which] ?? g[which];
    return {
      id: which,
      x: p.x,
      y: p.y,
      title: 'Arraste para estender a corda',
      drag: ({ el: s, page, zoom, elements }) => {
        const target = snapWith(getMechanicsSnapPoints, page, zoom, elements, s.id);
        const local = rotatePoint(target, center(s), -s.rotation);
        return { [which]: { x: Math.round(local.x - s.x), y: Math.round(local.y - s.y) } } as Partial<MechanicsElement>;
      },
      end: normalizePulley,
    };
  };
  return [cord('cord1'), cord('cord2')];
}

const mechanicsElement: ElementDef<MechanicsElement> = {
  type: 'mechanics',
  label: 'Mecânica',
  icon: PulleyIcon,
  render: MechanicsView,
  styleKeys: ['stroke', 'strokeWidth', 'opacity'],
  resizeHandles: (el) => (el.mechanicsKind === 'pulley' ? ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'] : []),
  fields: [
    {
      key: 'mechanicsKind',
      label: 'Tipo',
      type: 'choice',
      options: (['ground', 'spring'] as MechanicsKind[]).map(mechOption),
      visible: (v) => v.mechanicsKind !== 'pulley',
      apply: (el, v) => ({ mechanicsKind: v as MechanicsKind, h: MECHANICS[v as MechanicsKind].h, y: el.y + (el.h - MECHANICS[v as MechanicsKind].h) / 2 }),
    },
    { key: 'hatchFlip', label: 'Inverter hachura', type: 'toggle', icon: FlipVertical2, visible: (v) => v.mechanicsKind === 'ground' },
    {
      key: 'hatchSpacing',
      label: 'Espaçamento',
      type: 'slider',
      min: 6,
      max: 30,
      unit: 'px',
      advanced: true,
      visible: (v) => v.mechanicsKind === 'ground',
    },
    { key: 'coils', label: 'Espiras', type: 'number', min: 3, max: 24, visible: (v) => v.mechanicsKind === 'spring' },
    { key: 'pulleyRadius', label: 'Raio', type: 'slider', min: 12, max: 60, unit: 'px', visible: (v) => v.mechanicsKind === 'pulley' },
  ],
  handles: (el) => (el.mechanicsKind === 'pulley' ? pulleyHandles(el) : mechanicsEndpoints(el)),
  scale: (el, sx, sy) =>
    el.mechanicsKind === 'pulley'
      ? {
          wheelPos: el.wheelPos && scalePoint(el.wheelPos, sx, sy),
          cord1: el.cord1 && scalePoint(el.cord1, sx, sy),
          cord2: el.cord2 && scalePoint(el.cord2, sx, sy),
        }
      : {},
};

const mechanicsSnap = (p: Point, ctx: { zoom: () => number }) =>
  snapWith(getMechanicsSnapPoints, p, ctx.zoom(), getPage().elements);

const linearMechanics = createSegmentTool({
  toolId: 'mechanics',
  size: (props) => MECHANICS[props.mechanicsKind as MechanicsKind] ?? MECHANICS.ground,
  snap: mechanicsSnap,
});

const pulleyTool = createBoxTool({
  toolId: 'mechanics',
  size: () => MECHANICS.pulley,
  min: 60,
  finalize: (box) => pulleyGeometry(box.w, box.h),
});

const mechanicsHandler = switchHandler(
  () => (resolveToolProps('mechanics').mechanicsKind === 'pulley' ? pulleyTool.handler : linearMechanics.handler),
  [pulleyTool.handler, linearMechanics.handler],
);

function useMechanicsIcon() {
  const { mechanicsKind } = useToolProps<{ mechanicsKind: MechanicsKind }>('mechanics');
  return MECHANICS[mechanicsKind]?.icon ?? GroundIcon;
}

/* ------------------------------------------------------------------------------------------------ */

export const physicsPlugin: Plugin = definePlugin({
  id: 'physics',
  name: 'Física',
  description: 'Circuitos elétricos, óptica geométrica e mecânica.',
  elements: [circuitElement, opticElement, mechanicsElement],
  tools: [
    {
      id: 'circuit',
      label: 'Circuito',
      icon: ResistorIcon,
      useIcon: useCircuitIcon,
      kind: 'create',
      handler: circuitHandler,
      createAt: (p) =>
        resolveToolProps('circuit').circuitKind === 'wire' ? null : componentTool.createAt(p),
      fields: [
        {
          key: 'circuitKind',
          label: 'Componente',
          type: 'choice',
          options: (Object.keys(CIRCUIT) as CircuitKind[]).map(circuitOption),
          apply: (_props, v) => {
            wireTool.finish();
            return { value: CIRCUIT[v as CircuitKind].value };
          },
        },
        ...(circuitValueFields as Field[]),
      ],
      defaultStyle: { stroke: '#1f2937', strokeWidth: 2.5 },
      defaultProps: { circuitKind: 'resistor', value: CIRCUIT.resistor.value, closed: false, lit: false },
    },
    {
      id: 'optic',
      label: 'Óptica',
      icon: ConvergingLensIcon,
      useIcon: useOpticIcon,
      kind: 'create',
      handler: opticTool.handler,
      createAt: opticTool.createAt,
      fields: [
        {
          ...(opticFields[0] as Field),
          apply: (_props, v) => ({ focalLength: OPTIC[v as OpticKind].f }),
        },
        ...(opticFields.slice(1, 3) as Field[]),
      ],
      defaultStyle: { stroke: '#0369a1', strokeWidth: 2.5 },
      defaultProps: { opticKind: 'lens-converging', focalLength: 75, showAxis: true, showPoints: true, fontSize: 12 },
    },
    {
      id: 'mechanics',
      label: 'Mecânica',
      icon: GroundIcon,
      useIcon: useMechanicsIcon,
      kind: 'create',
      handler: mechanicsHandler,
      createAt: (p) =>
        resolveToolProps('mechanics').mechanicsKind === 'pulley' ? pulleyTool.createAt(p) : linearMechanics.createAt(p),
      fields: [
        {
          key: 'mechanicsKind',
          label: 'Tipo',
          type: 'choice',
          options: (['ground', 'spring', 'pulley'] as MechanicsKind[]).map(mechOption),
        },
      ],
      defaultStyle: { stroke: '#374151', strokeWidth: 2.5 },
      defaultProps: { mechanicsKind: 'ground', hatchSpacing: 12, hatchLength: 10, hatchFlip: false, coils: 8 },
    },
  ],
  workspaces: [
    { id: 'physics', label: 'Física', icon: AtomIcon, tools: ['circuit', 'optic', 'mechanics', 'calculator'], order: 20 },
  ],
});
