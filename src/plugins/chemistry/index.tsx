import './chemistry.css';
import { Atom, Beaker, FlaskConical, FlaskRound, Palette, Ruler, Table2, Tag, TestTube, Type, Weight } from 'lucide-react';
import type { ElementDef, Field, Plugin, ToolHandler } from '../../sdk/types';
import { definePlugin } from '../../sdk/define';
import { createBoxTool } from '../../sdk/tools';
import { centeredBox, insertElement, makeElement, makeElementFromTool, resolveToolStyle, useToolProps } from '../../sdk/api';
import { useBoard } from '../../store/board';
import type { Point } from '../../model/types';
import { AtomView } from './AtomView';
import { ElementCardView, EquationView, GlasswareView } from './views';
import { VESSELS, formatVolume, model, roundVolume } from './glassware';
import { getElementByZ } from './elementsData';
import { ELEMENT_DRAG_MIME, createPeriodicTablePanel, usePeriodicTable } from './PeriodicTable';
import { CylinderIcon, ElementTileIcon, VolumetricFlaskIcon } from './icons';
import type { AtomElement, ElementCardElement, EquationElement, GlasswareElement, Vessel } from './types';

/* ------------------------------------------------------------------------------------------------ */
/*                                             Glassware                                             */
/* ------------------------------------------------------------------------------------------------ */

const VESSEL_ICONS: Record<Vessel, typeof Beaker> = {
  beaker: Beaker,
  erlenmeyer: FlaskConical,
  'round-flask': FlaskRound,
  volumetric: VolumetricFlaskIcon,
  cylinder: CylinderIcon,
  'test-tube': TestTube,
};

const ALL_CAPACITIES = [...new Set(Object.values(VESSELS).flatMap((v) => v.capacities))].sort((a, b) => a - b);
const defaultVolume = (capacity: number) => roundVolume(capacity * 0.4, capacity);

const vesselField: Field<GlasswareElement> = {
  key: 'vessel',
  label: 'Vidraria',
  type: 'choice',
  options: (Object.keys(VESSELS) as Vessel[]).map((v) => ({ value: v, label: VESSELS[v].label, icon: VESSEL_ICONS[v] })),
};

const capacityField: Field<GlasswareElement> = {
  key: 'capacity',
  label: 'Capacidade',
  type: 'select',
  options: ALL_CAPACITIES.map((c) => ({ value: c, label: formatVolume(c) })),
};

const glasswareFields: Field<GlasswareElement>[] = [
  {
    ...vesselField,
    // Take the new vessel's proportions (same height and center) and a capacity it is made in,
    // keeping the same fill ratio.
    apply: (el, v) => {
      const spec = VESSELS[v as Vessel];
      const w = Math.round((el.h * spec.w) / spec.h);
      const capacity = spec.capacities.includes(el.capacity) ? el.capacity : spec.capacity;
      return {
        vessel: v as Vessel,
        x: el.x + (el.w - w) / 2,
        w,
        capacity,
        volume: roundVolume((el.volume / el.capacity) * capacity, capacity),
      };
    },
  },
  {
    ...capacityField,
    apply: (el, v) => {
      const capacity = Number(v);
      return { capacity, volume: roundVolume((el.volume / el.capacity) * capacity, capacity) };
    },
  },
  {
    key: 'volume',
    label: 'Volume',
    type: 'number',
    min: 0,
    step: 1,
    unit: 'mL',
    apply: (el, v) => ({ volume: Math.max(0, Math.min(model(el).max, Number(v) || 0)) }),
  },
  { key: 'liquid', label: 'Líquido', type: 'color', icon: Palette },
  { key: 'showScale', label: 'Graduação', type: 'toggle', icon: Ruler },
];

const glasswareElement: ElementDef<GlasswareElement> = {
  type: 'glassware',
  label: 'Vidraria',
  icon: Beaker,
  render: GlasswareView,
  styleKeys: ['stroke', 'strokeWidth', 'opacity'],
  fields: glasswareFields,
  handles: (el) => {
    const m = model(el);
    const volume = Math.max(0, Math.min(el.volume, m.max));
    return [
      {
        id: 'level',
        x: m.g.cx,
        y: m.heightOf(volume),
        title: 'Arraste para ajustar o volume',
        label: formatVolume(volume),
        cursor: 'ns-resize',
        drag: ({ el: s, local }) => {
          const ms = model(s);
          const y = Math.max(ms.g.top, Math.min(ms.g.bottom, local.y));
          return { volume: Math.min(ms.max, roundVolume(ms.volumeAt(y), s.capacity)) };
        },
      },
    ];
  },
};

const glasswareTool = createBoxTool({
  toolId: 'glassware',
  size: (p) => VESSELS[p.vessel as Vessel] ?? VESSELS.beaker,
  min: 24,
});

function useGlasswareIcon() {
  const { vessel } = useToolProps<{ vessel: Vessel }>('glassware');
  return VESSEL_ICONS[vessel] ?? Beaker;
}

/* ------------------------------------------------------------------------------------------------ */
/*                                                Atom                                               */
/* ------------------------------------------------------------------------------------------------ */

const neutronsFor = (z: number) => Math.max(0, Math.round(getElementByZ(z)?.mass ?? z * 2) - z);

const atomFields: Field<AtomElement>[] = [
  {
    key: 'protons',
    label: 'Prótons',
    type: 'number',
    min: 1,
    max: 118,
    // Keep the atom neutral and the most common isotope unless the user changed them.
    apply: (el, v) => {
      const z = Math.max(1, Math.min(118, Number(v) || 1));
      const patch: Partial<AtomElement> = { protons: z };
      if (el.electrons === el.protons) patch.electrons = z;
      if (el.neutrons === neutronsFor(el.protons)) patch.neutrons = neutronsFor(z);
      return patch;
    },
  },
  { key: 'neutrons', label: 'Nêutrons', type: 'number', min: 0, max: 200 },
  { key: 'electrons', label: 'Elétrons', type: 'number', min: 0, max: 118 },
  { key: 'showLabels', label: 'Legendas', type: 'toggle', icon: Tag },
];

const atomElement: ElementDef<AtomElement> = {
  type: 'atom',
  label: 'Átomo',
  icon: Atom,
  render: AtomView,
  styleKeys: ['opacity'],
  resize: 'aspect',
  fields: atomFields,
};

const atomTool = createBoxTool({ toolId: 'atom', size: () => ({ w: 260, h: 260 }), aspect: 'locked', min: 80 });

const atomProps = (z: number) => ({ protons: z, neutrons: neutronsFor(z), electrons: z, showLabels: true });

/* ------------------------------------------------------------------------------------------------ */
/*                                            Element card                                           */
/* ------------------------------------------------------------------------------------------------ */

const cardFields: Field<ElementCardElement>[] = [
  { key: 'z', label: 'Número atômico', type: 'number', min: 1, max: 118 },
  { key: 'showName', label: 'Nome', type: 'toggle', icon: Type },
  { key: 'showMass', label: 'Massa atômica', type: 'toggle', icon: Weight },
  { key: 'colored', label: 'Cor da família', type: 'toggle', icon: Palette },
];

const cardElement: ElementDef<ElementCardElement> = {
  type: 'element-card',
  label: 'Elemento químico',
  icon: ElementTileIcon,
  render: ElementCardView,
  styleKeys: ['stroke', 'fill', 'textColor', 'strokeWidth', 'opacity'],
  resize: 'aspect',
  fields: cardFields,
};

const cardTool = createBoxTool({ toolId: 'element-card', size: () => ({ w: 110, h: 128 }), aspect: 'locked', min: 40 });

/* ------------------------------------------------------------------------------------------------ */
/*                                             Equation                                              */
/* ------------------------------------------------------------------------------------------------ */

const equationElement: ElementDef<EquationElement> = {
  type: 'equation',
  label: 'Equação química',
  icon: FlaskConical,
  render: EquationView,
  styleKeys: ['textColor', 'fontSize', 'opacity'],
  resize: 'aspect',
  editable: { isEmpty: (el) => !el.equation.trim() },
  fields: [{ key: 'equation', label: 'Equação', type: 'text', placeholder: '2H2 + O2 -> 2H2O' }],
  scale: (el, sx) => ({ style: { ...el.style, fontSize: Math.max(8, +(el.style.fontSize * sx).toFixed(1)) } }),
};

function createEquation(p: Point, equation = ''): EquationElement {
  const style = resolveToolStyle('equation');
  return makeElement<EquationElement>('equation', { x: p.x, y: p.y - style.fontSize * 0.7, w: 40, h: style.fontSize * 1.4 }, style, {
    equation,
  });
}

/** Click to place an equation and type it right away (mhchem syntax). */
const equationHandler: ToolHandler = {
  onDown() {},
  onMove() {},
  onUp(ctx, e) {
    const s = useBoard.getState();
    const docBefore = s.doc;
    const el = createEquation(ctx.toPage(e));
    s.addElements([el], { history: false });
    s.setTool('select');
    s.setSelection([el.id]);
    requestAnimationFrame(() => useBoard.getState().beginEdit(el.id, docBefore));
  },
};

/* ------------------------------------------------------------------------------------------------ */

const insertCardAt = (z: number, at?: Point) => insertElement(makeElementFromTool('element-card', centeredBox(110, 128, at), { z }));
const insertAtom = (z: number) => insertElement(makeElementFromTool('atom', centeredBox(260, 260), atomProps(z)));

export const chemistryPlugin: Plugin = definePlugin({
  id: 'chemistry',
  name: 'Química',
  description: 'Vidrarias graduadas, átomos, elementos, equações e tabela periódica.',
  elements: [glasswareElement, atomElement, cardElement, equationElement],
  tools: [
    {
      id: 'glassware',
      label: 'Vidraria',
      icon: Beaker,
      useIcon: useGlasswareIcon,
      kind: 'create',
      handler: glasswareTool.handler,
      createAt: glasswareTool.createAt,
      fields: [
        {
          ...(vesselField as Field),
          apply: (_props, v) => {
            const capacity = VESSELS[v as Vessel].capacity;
            return { capacity, volume: defaultVolume(capacity) };
          },
        },
        { ...(capacityField as Field), apply: (_props, v) => ({ volume: defaultVolume(Number(v)) }) },
        glasswareFields[3] as Field,
        glasswareFields[4] as Field,
      ],
      defaultStyle: { stroke: '#334155', strokeWidth: 2 },
      defaultProps: { vessel: 'beaker', capacity: 250, volume: 100, liquid: '#38bdf8', showScale: true },
    },
    {
      id: 'atom',
      label: 'Modelo atômico',
      icon: Atom,
      kind: 'create',
      handler: atomTool.handler,
      createAt: atomTool.createAt,
      defaultProps: atomProps(6),
    },
    {
      id: 'element-card',
      label: 'Elemento químico',
      icon: ElementTileIcon,
      kind: 'create',
      handler: cardTool.handler,
      createAt: cardTool.createAt,
      defaultStyle: { stroke: '#334155', fill: '#ffffff', textColor: '#0f172a', strokeWidth: 1.5 },
      defaultProps: { z: 6, showName: true, showMass: true, colored: true },
    },
    {
      id: 'equation',
      label: 'Equação química',
      icon: FlaskConical,
      kind: 'create',
      handler: equationHandler,
      createAt: (p) => createEquation(p, '2H2 + O2 -> 2H2O'),
      cursor: 'text',
      fields: [],
      defaultStyle: { fontSize: 28, textColor: '#0f172a' },
    },
    {
      id: 'periodic-table',
      label: 'Tabela periódica',
      icon: Table2,
      kind: 'aid',
      toggle: () => usePeriodicTable.getState().toggle(),
      useActive: () => usePeriodicTable((s) => s.open),
    },
  ],
  workspaces: [
    {
      id: 'chemistry',
      label: 'Química',
      icon: FlaskConical,
      tools: ['glassware', 'atom', 'element-card', 'equation', 'periodic-table', 'calculator'],
      order: 30,
    },
  ],
  panels: [{ id: 'chemistry.periodic-table', layer: 'app', component: createPeriodicTablePanel({ insertCard: insertCardAt, insertAtom }) }],
  dropHandlers: [
    (data, at) => {
      const z = Number(data.getData(ELEMENT_DRAG_MIME));
      if (!z) return false;
      insertCardAt(z, at);
      return true;
    },
  ],
});
