import {
  ArrowRight, Circle, Eraser, Globe, Hand, Hexagon, Highlighter, Image as ImageIcon, Lasso, Minus,
  MousePointer2, MoveHorizontal, Pencil, Spline, Square, SquareDashed, Triangle, Type,
} from 'lucide-react';
import type { ElementDef, Field, Plugin, VertexSpec } from '../../sdk/types';
import { definePlugin } from '../../sdk/define';
import { useBoard } from '../../store/board';
import { generateRegularPolygon, refitBox, scaleNodes, scalePoint } from '../../lib/curves';
import { resolveToolProps, useToolProps } from '../../sdk/api';
import { selectHandler } from '../../interaction/select';
import { handHandler } from '../../interaction/hand';
import { CurveView, EmbedView, ImageView, PolygonView, ShapeView, StrokeView, TextView } from './views';
import { TextInspector } from './TextInspector';
import { EmbedInspector } from './EmbedInspector';
import { EmbedDialog, EMBED_DIALOG } from './EmbedDialog';
import { createPenTool, PEN_THINNING } from './pen';
import { eraserHandler } from './eraser';
import { textHandler } from './text';
import { createShapeAt, onShapeKindChange, shapeHandler, type ShapeToolKind } from './shape';
import { dropMedia, pickImageFile } from './insert';
import { RightTriangleIcon, TaperedStrokeIcon, UniformStrokeIcon } from './icons';
import {
  isLinearShape, type CurveElement, type EmbedElement, type ImageElement, type PolygonElement, type ShapeElement,
  type StrokeElement, type TextElement,
} from './types';

/* ------------------------------------------------------------------------------------------------ */
/*                                             Elements                                              */
/* ------------------------------------------------------------------------------------------------ */

const SHAPE_ICONS: Record<ShapeToolKind, typeof Square> = {
  rect: Square,
  ellipse: Circle,
  triangle: Triangle,
  'right-triangle': RightTriangleIcon,
  line: Minus,
  arrow: ArrowRight,
  'double-arrow': MoveHorizontal,
  polygon: Hexagon,
  curve: Spline,
};

const SHAPE_LABELS: Record<ShapeToolKind, string> = {
  rect: 'Retângulo',
  ellipse: 'Elipse',
  triangle: 'Triângulo',
  'right-triangle': 'Triângulo retângulo',
  line: 'Linha',
  arrow: 'Seta',
  'double-arrow': 'Seta dupla',
  polygon: 'Polígono regular',
  curve: 'Curva',
};

const option = (k: ShapeToolKind) => ({ value: k, label: SHAPE_LABELS[k], icon: SHAPE_ICONS[k] });
const CLOSED_SHAPES: ShapeToolKind[] = ['rect', 'ellipse', 'triangle', 'right-triangle'];
const LINE_SHAPES: ShapeToolKind[] = ['line', 'arrow', 'double-arrow'];

const VECTOR_STYLE = ['stroke', 'fill', 'strokeWidth', 'dash', 'opacity'] as const;

/** Double-clicking a basic shape converts it to editable vertices. */
function convertShapeToVertices(el: ShapeElement) {
  const s = useBoard.getState();
  s.pushHistory();
  if (isLinearShape(el.shape)) {
    s.updateElements([el.id], {
      type: 'bezier',
      closed: false,
      nodes: [{ x: 0, y: el.h / 2 }, { x: el.w, y: el.h / 2 }],
      shape: undefined,
    });
  } else {
    const points =
      el.shape === 'rect'
        ? [{ x: 0, y: 0 }, { x: el.w, y: 0 }, { x: el.w, y: el.h }, { x: 0, y: el.h }]
        : el.shape === 'triangle'
          ? [{ x: el.w / 2, y: 0 }, { x: el.w, y: el.h }, { x: 0, y: el.h }]
          : el.shape === 'right-triangle'
            ? [{ x: 0, y: 0 }, { x: el.w, y: el.h }, { x: 0, y: el.h }]
            : generateRegularPolygon(16, el.w, el.h);
    s.updateElements([el.id], { type: 'polygon', points, sides: points.length, isRegular: false, shape: undefined });
  }
  s.setVertexEditId(el.id);
}

const shapeElement: ElementDef<ShapeElement> = {
  type: 'shape',
  label: 'Forma',
  render: ShapeView,
  styleKeys: [...VECTOR_STYLE],
  resizeHandles: (el) => (isLinearShape(el.shape) ? ['e', 'w'] : ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']),
  // A closed shape can become another closed shape, a line another line.
  fields: [
    {
      key: 'shape',
      label: 'Forma',
      type: 'choice',
      options: CLOSED_SHAPES.map(option),
      visible: (v) => !isLinearShape(v.shape as ShapeElement['shape']),
    },
    {
      key: 'shape',
      label: 'Forma',
      type: 'choice',
      options: LINE_SHAPES.map(option),
      visible: (v) => isLinearShape(v.shape as ShapeElement['shape']),
    },
  ],
  onDoubleClick: convertShapeToVertices,
};

const polygonVertices: VertexSpec<PolygonElement> = {
  get: (el) => el.points,
  set: (_el, points) => ({ points, sides: points.length, isRegular: false }),
  closed: () => true,
  min: 3,
  snapRightAngles: true,
  normalize: (el) => {
    const fit = refitBox(el, el.points);
    return fit && { ...fit.box, points: el.points.map((p) => ({ x: +(p.x - fit.dx).toFixed(2), y: +(p.y - fit.dy).toFixed(2) })) };
  },
};

const polygonElement: ElementDef<PolygonElement> = {
  type: 'polygon',
  label: 'Polígono',
  render: PolygonView,
  styleKeys: [...VECTOR_STYLE],
  fields: [
    {
      key: 'sides',
      label: 'Lados',
      type: 'number',
      min: 3,
      max: 24,
      apply: (el, v) => {
        const sides = Number(v);
        return { sides, isRegular: true, points: generateRegularPolygon(sides, el.w, el.h) };
      },
    },
  ],
  vertices: polygonVertices,
  scale: (el, sx, sy) => ({ points: el.points.map((p) => scalePoint(p, sx, sy)) }),
  outline: (el) => el.points,
};

const curveVertices: VertexSpec<CurveElement> = {
  get: (el) => el.nodes,
  set: (el, pts) => ({ nodes: pts.map((p, i) => ({ ...el.nodes[i], x: p.x, y: p.y })) }),
  closed: (el) => el.closed,
  min: 2,
  normalize: (el) => {
    const fit = refitBox(el, el.nodes);
    return fit && { ...fit.box, nodes: el.nodes.map((n) => ({ ...n, x: +(n.x - fit.dx).toFixed(2), y: +(n.y - fit.dy).toFixed(2) })) };
  },
};

const curveElement: ElementDef<CurveElement> = {
  type: 'bezier',
  label: 'Curva',
  render: CurveView,
  styleKeys: [...VECTOR_STYLE],
  fields: [{ key: 'closed', label: 'Fechada', type: 'toggle', icon: SquareDashed }],
  vertices: curveVertices,
  scale: (el, sx, sy) => ({ nodes: scaleNodes(el.nodes, sx, sy) }),
  outline: (el) => el.nodes,
};

const TRACE_FIELD: Field<StrokeElement> = {
  key: 'thinning',
  label: 'Traço',
  type: 'choice',
  options: [
    { value: PEN_THINNING, label: 'Variável', icon: TaperedStrokeIcon },
    { value: 0, label: 'Constante', icon: UniformStrokeIcon },
  ],
};

const strokeElement: ElementDef<StrokeElement> = {
  type: 'stroke',
  label: 'Traço',
  render: StrokeView,
  fields: [TRACE_FIELD],
  styleKeys: ['stroke', 'strokeWidth', 'opacity'],
  erasable: true,
  outline: (el) => {
    const sx = el.baseW ? el.w / el.baseW : 1;
    const sy = el.baseH ? el.h / el.baseH : 1;
    return el.points.filter((_, i) => i % 4 === 0).map(([x, y]) => ({ x: x * sx, y: y * sy }));
  },
};

const textElement: ElementDef<TextElement> = {
  type: 'text',
  label: 'Texto',
  render: TextView,
  styleKeys: ['textColor', 'fontSize', 'fill', 'stroke', 'strokeWidth', 'opacity'],
  resize: 'text',
  autoHeight: true,
  editable: { isEmpty: (el) => !el.text.trim() },
  scale: (el, sx, _sy, { corner }) =>
    corner ? { style: { ...el.style, fontSize: Math.max(6, +(el.style.fontSize * sx).toFixed(1)) } } : {},
  inspector: TextInspector,
};

const imageElement: ElementDef<ImageElement> = {
  type: 'image',
  label: 'Imagem',
  render: ImageView,
  styleKeys: ['stroke', 'strokeWidth', 'opacity'],
  resize: 'aspect',
};

const embedElement: ElementDef<EmbedElement> = {
  type: 'embed',
  label: 'Página incorporada',
  render: EmbedView,
  styleKeys: [],
  interactive: true,
  inspector: EmbedInspector,
};

/* ------------------------------------------------------------------------------------------------ */
/*                                               Tools                                               */
/* ------------------------------------------------------------------------------------------------ */

const shapeToolFields: Field[] = [
  {
    key: 'kind',
    label: 'Forma',
    type: 'choice',
    options: (Object.keys(SHAPE_LABELS) as ShapeToolKind[]).map(option),
    apply: () => {
      onShapeKindChange();
      return {};
    },
  },
  { key: 'sides', label: 'Lados', type: 'number', min: 3, max: 24, visible: (v) => v.kind === 'polygon' },
];

const setShapeKind = (kind: ShapeToolKind) => {
  const s = useBoard.getState();
  s.setToolProps('shape', { kind });
  s.setTool('shape');
};

export const basicPlugin: Plugin = definePlugin({
  id: 'basic',
  name: 'Essencial',
  description: 'Seleção, caneta, formas, texto, imagens e páginas incorporadas.',
  required: true,
  elements: [strokeElement, shapeElement, polygonElement, curveElement, textElement, imageElement, embedElement],
  tools: [
    {
      id: 'select',
      label: 'Selecionar',
      icon: MousePointer2,
      useIcon: () => (useToolProps('select').mode === 'lasso' ? Lasso : MousePointer2),
      kind: 'navigate',
      shortcut: 'v',
      handler: selectHandler,
      defaultProps: { mode: 'box' },
      fields: [
        {
          key: 'mode',
          label: 'Modo de seleção',
          type: 'choice',
          options: [
            { value: 'box', label: 'Retângulo', icon: MousePointer2 },
            { value: 'lasso', label: 'Laço', icon: Lasso },
          ],
        },
      ],
      styleKeys: [],
    },
    { id: 'hand', label: 'Mover tela', icon: Hand, kind: 'navigate', shortcut: 'm', handler: handHandler, cursor: 'grab', styleKeys: [] },
    {
      id: 'pen',
      label: 'Caneta',
      icon: Pencil,
      kind: 'draw',
      shortcut: 'p',
      handler: createPenTool('pen'),
      element: 'stroke',
      defaultProps: { thinning: PEN_THINNING },
      styleKeys: ['stroke', 'strokeWidth', 'opacity'],
      defaultStyle: { strokeWidth: 4 },
      cursor: 'crosshair',
    },
    {
      id: 'highlighter',
      label: 'Marca-texto',
      icon: Highlighter,
      kind: 'draw',
      shortcut: 'h',
      handler: createPenTool('highlighter'),
      element: 'stroke',
      fields: [],
      styleKeys: ['stroke', 'strokeWidth', 'opacity'],
      defaultStyle: { stroke: '#fde047', strokeWidth: 22, opacity: 0.45 },
      cursor: 'crosshair',
    },
    {
      id: 'eraser',
      label: 'Borracha',
      icon: Eraser,
      kind: 'draw',
      shortcut: 'e',
      handler: eraserHandler,
      styleKeys: ['strokeWidth'],
      defaultStyle: { strokeWidth: 24 },
      cursor: 'none',
    },
    {
      id: 'text',
      label: 'Texto',
      icon: Type,
      kind: 'create',
      shortcut: 't',
      handler: textHandler,
      element: 'text',
      fields: [],
      defaultStyle: { fontSize: 24, fill: 'transparent', strokeWidth: 0 },
      cursor: 'text',
    },
    {
      id: 'shape',
      label: 'Formas',
      icon: Square,
      useIcon: () => SHAPE_ICONS[(useToolProps('shape').kind as ShapeToolKind) ?? 'rect'] ?? Square,
      kind: 'create',
      shortcut: 'r',
      handler: shapeHandler,
      element: 'shape',
      fields: shapeToolFields,
      styleKeys: [...VECTOR_STYLE],
      defaultProps: { kind: 'rect', sides: 5 },
      defaultStyle: { stroke: '#2563eb', strokeWidth: 3 },
      createAt: createShapeAt,
      cursor: 'crosshair',
    },
    { id: 'image', label: 'Imagem', icon: ImageIcon, kind: 'create', run: pickImageFile },
    { id: 'embed', label: 'Incorporar página', icon: Globe, kind: 'create', run: () => useBoard.getState().setDialog(EMBED_DIALOG) },
  ],
  workspaces: [{ id: 'general', label: 'Geral', icon: Pencil, tools: [], order: 0 }],
  panels: [{ id: 'basic.embed-dialog', layer: 'app', component: EmbedDialog }],
  dropHandlers: [dropMedia],
  commands: [
    {
      id: 'basic.lasso',
      label: 'Seleção em laço',
      shortcut: 'l',
      run: () => {
        const s = useBoard.getState();
        s.setToolProps('select', { mode: resolveToolProps('select').mode === 'lasso' ? 'box' : 'lasso' });
        s.setTool('select');
      },
    },
    { id: 'basic.polygon', label: 'Polígono regular', shortcut: 'n', run: () => setShapeKind('polygon') },
    { id: 'basic.curve', label: 'Curva', shortcut: 'b', run: () => setShapeKind('curve') },
  ],
});
