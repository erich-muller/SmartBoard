import './math.css';
import {
  Axis3d, Box, Calculator as CalculatorIcon, Cone, Cylinder, DraftingCompass, Eye, Globe, Grid2x2, Hash, Pyramid, Ruler,
  Sigma,
} from 'lucide-react';
import type { ElementDef, ElementHandle, Field, Plugin, PointSnapper } from '../../sdk/types';
import { definePlugin } from '../../sdk/define';
import { createBoxTool } from '../../sdk/tools';
import { useToolProps } from '../../sdk/api';
import { SolidView } from './SolidView';
import { PlaneView } from './PlaneView';
import { Calculator } from './Calculator';
import { GeometricInstruments } from './instruments/Instruments';
import { resetInstrumentLock, snapToInstruments } from './instruments/snapping';
import { useCalculator, useInstruments, type InstrumentName } from './instruments/store';
import { FrustumIcon, ProtractorIcon } from './icons';
import type { PlaneElement, PlaneKind, SolidElement, SolidKind } from './types';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const wrapAngle = (a: number) => ((((a + 180) % 360) + 360) % 360) - 180;

/** Drag handle that orbits a 3D view: horizontal → yaw, vertical → pitch. */
function orbitHandle<E extends { w: number }>(opts: {
  get: (el: E) => { yaw: number; pitch: number };
  set: (yaw: number, pitch: number) => Partial<E>;
  pitch: [number, number];
}): (el: E) => ElementHandle<E> {
  return (el) => {
    const hx = el.w - 10;
    const hy = 10;
    return {
      id: 'orbit',
      x: hx,
      y: hy,
      title: 'Girar perspectiva',
      cursor: 'grab',
      variant: 'diamond',
      drag: ({ el: start, local }) => {
        const { yaw, pitch } = opts.get(start);
        const dx = local.x - (start.w - 10);
        const dy = local.y - hy;
        return opts.set(
          Math.round(wrapAngle(yaw + dx * 0.75)),
          Math.round(clamp(pitch - dy * 0.5, opts.pitch[0], opts.pitch[1])),
        );
      },
    };
  };
}

/* ------------------------------------------------------------------------------------------------ */
/*                                              Solids                                               */
/* ------------------------------------------------------------------------------------------------ */

const SOLID_OPTIONS: { value: SolidKind; label: string; icon: typeof Box }[] = [
  { value: 'prism', label: 'Prisma', icon: Box },
  { value: 'pyramid', label: 'Pirâmide', icon: Pyramid },
  { value: 'frustum', label: 'Tronco', icon: FrustumIcon },
  { value: 'cylinder', label: 'Cilindro', icon: Cylinder },
  { value: 'cone', label: 'Cone', icon: Cone },
  { value: 'sphere', label: 'Esfera', icon: Globe },
];

const hasSides = (k: unknown) => k === 'prism' || k === 'pyramid' || k === 'frustum';

const solidFields: Field<SolidElement>[] = [
  { key: 'solidKind', label: 'Sólido', type: 'choice', options: SOLID_OPTIONS },
  { key: 'sides', label: 'Lados da base', type: 'number', min: 3, max: 12, visible: (v) => hasSides(v.solidKind) },
  { key: 'showHiddenLines', label: 'Arestas ocultas', type: 'toggle', icon: Eye },
  { key: 'tiltX', label: 'Giro', type: 'slider', min: -60, max: 60, unit: '°', advanced: true },
  { key: 'tiltY', label: 'Inclinação', type: 'slider', min: 15, max: 75, unit: '°', advanced: true },
];

const solidElement: ElementDef<SolidElement> = {
  type: 'solid',
  label: 'Sólido',
  icon: Box,
  render: SolidView,
  styleKeys: ['stroke', 'fill', 'strokeWidth', 'dash', 'opacity'],
  fields: solidFields,
  handles: (el) => [
    orbitHandle<SolidElement>({
      get: (e) => ({ yaw: e.tiltX ?? 20, pitch: e.tiltY ?? 25 }),
      set: (tiltX, tiltY) => ({ tiltX: clamp(tiltX, -60, 60), tiltY }),
      pitch: [15, 75],
    })(el),
  ],
};

const solidTool = createBoxTool({ toolId: 'solid', size: () => ({ w: 180, h: 220 }), min: 40 });

function useSolidIcon() {
  const { solidKind } = useToolProps<{ solidKind: SolidKind }>('solid');
  return SOLID_OPTIONS.find((o) => o.value === solidKind)?.icon ?? Box;
}

/* ------------------------------------------------------------------------------------------------ */
/*                                          Coordinate plane                                         */
/* ------------------------------------------------------------------------------------------------ */

const planeFields: Field<PlaneElement>[] = [
  {
    key: 'planeKind',
    label: 'Eixos',
    type: 'choice',
    options: [
      { value: 'xy', label: 'Plano xy', icon: Grid2x2 },
      { value: 'xyz', label: 'Espaço xyz', icon: Axis3d },
    ],
  },
  {
    key: 'gridStep',
    label: 'Espaçamento',
    type: 'select',
    options: [20, 25, 30, 40, 50, 60].map((v) => ({ value: v, label: `${v} px` })),
  },
  { key: 'showGrid', label: 'Grade', type: 'toggle', icon: Hash },
  { key: 'showNumbers', label: 'Números', type: 'toggle', icon: Sigma },
  { key: 'fontSize', label: 'Tamanho dos números', type: 'number', min: 8, max: 28, advanced: true },
];

const planeElement: ElementDef<PlaneElement> = {
  type: 'plane',
  label: 'Plano cartesiano',
  icon: Grid2x2,
  render: PlaneView,
  styleKeys: ['stroke', 'strokeWidth', 'opacity'],
  fields: planeFields,
  handles: (el) =>
    el.planeKind === 'xyz'
      ? [
          orbitHandle<PlaneElement>({
            get: (e) => ({ yaw: e.yaw ?? 35, pitch: e.pitch ?? 25 }),
            set: (yaw, pitch) => ({ yaw, pitch }),
            pitch: [5, 85],
          })(el),
        ]
      : [],
};

const planeTool = createBoxTool({
  toolId: 'plane',
  size: (p) => ((p.planeKind as PlaneKind) === 'xyz' ? { w: 340, h: 340 } : { w: 320, h: 320 }),
  min: 120,
});

/* ------------------------------------------------------------------------------------------------ */
/*                                            Instruments                                            */
/* ------------------------------------------------------------------------------------------------ */

const instrumentsSnapper: PointSnapper = (p, phase) => {
  if (phase !== 'move') resetInstrumentLock();
  if (phase === 'end') return p;
  return snapToInstruments(p, useInstruments.getState());
};

const instrumentTool = (id: InstrumentName, label: string, icon: typeof Ruler, shortcut?: string) => ({
  id,
  label,
  icon,
  kind: 'aid' as const,
  shortcut,
  toggle: () => useInstruments.getState().toggle(id),
  useActive: () => useInstruments((s) => s[id].active),
});

/* ------------------------------------------------------------------------------------------------ */

export const mathPlugin: Plugin = definePlugin({
  id: 'math',
  name: 'Matemática',
  description: 'Sólidos geométricos, plano cartesiano, régua, transferidor, compasso e calculadora.',
  elements: [solidElement, planeElement],
  tools: [
    {
      id: 'solid',
      label: 'Sólido geométrico',
      icon: Box,
      useIcon: useSolidIcon,
      kind: 'create',
      handler: solidTool.handler,
      createAt: solidTool.createAt,
      defaultStyle: { stroke: '#1e293b', fill: 'rgba(37, 99, 235, 0.08)', strokeWidth: 2 },
      defaultProps: { solidKind: 'prism', sides: 4, tiltX: 20, tiltY: 25, showHiddenLines: true },
    },
    {
      id: 'plane',
      label: 'Plano cartesiano',
      icon: Grid2x2,
      kind: 'create',
      handler: planeTool.handler,
      createAt: planeTool.createAt,
      defaultStyle: { stroke: '#334155', strokeWidth: 1.5 },
      defaultProps: { planeKind: 'xy', gridStep: 40, showGrid: true, showNumbers: true, fontSize: 12, pitch: 25, yaw: 35 },
    },
    instrumentTool('ruler', 'Régua', Ruler),
    instrumentTool('protractor', 'Transferidor', ProtractorIcon),
    instrumentTool('compass', 'Compasso', DraftingCompass),
    {
      id: 'calculator',
      label: 'Calculadora',
      icon: CalculatorIcon,
      kind: 'aid',
      toggle: () => {
        const c = useCalculator.getState();
        c.set({ open: !c.open });
      },
      useActive: () => useCalculator((s) => s.open),
    },
  ],
  workspaces: [
    {
      id: 'math',
      label: 'Matemática',
      icon: Sigma,
      tools: ['solid', 'plane', 'ruler', 'protractor', 'compass', 'calculator'],
      order: 10,
    },
  ],
  panels: [
    { id: 'math.instruments', layer: 'page', component: GeometricInstruments },
    { id: 'math.calculator', layer: 'app', component: Calculator },
  ],
  snappers: [instrumentsSnapper],
});
