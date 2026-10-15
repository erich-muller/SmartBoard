import { useBoard } from '../../store/board';
import { BASE_STYLE, uid } from '../../model/defaults';
import type { TextElement, ImageElement, Point } from '../../model/types';
import { boardApi } from '../../canvas/insert';

function placeAtCenter(w: number, h: number, at?: Point) {
  const c = at ?? boardApi.viewportCenter();
  return { x: Math.round(c.x - w / 2), y: Math.round(c.y - h / 2) };
}

function addAndSelect(el: TextElement | ImageElement) {
  const s = useBoard.getState();
  s.addElements([el], { select: true });
  s.setTool('select');
  s.setSelection([el.id]);
}

/** Inserts a vector SVG diagram (mechanics, circuits, optics, waves) onto the canvas. */
export function insertPhysicsSvg(
  svgDataUri: string,
  w = 360,
  h = 280,
  at?: Point
) {
  const pos = placeAtCenter(w, h, at);
  const imgEl: ImageElement = {
    id: uid(),
    type: 'image',
    ...pos,
    w,
    h,
    rotation: 0,
    style: { ...BASE_STYLE, strokeWidth: 0 },
    src: svgDataUri,
  };
  addAndSelect(imgEl);
}

/** Inserts a step-by-step physics formula resolution card on the whiteboard. */
export function insertPhysicsResolutionCard(
  title: string,
  category: string,
  givenData: { label: string; value: string }[],
  formulaLatex: string,
  steps: string[],
  resultLatex: string,
  at?: Point
) {
  const w = 440;
  const h = 320;
  const pos = placeAtCenter(w, h, at);

  const dataLines = givenData
    .map((d) => `- **${d.label}:** $${d.value}$`)
    .join('\n');

  const stepLines = steps
    .map((s, i) => `${i + 1}. ${s}`)
    .join('\n');

  const markdown = [
    `### ${title}`,
    `*${category}*`,
    `---`,
    `**Dados do Problema:**`,
    dataLines,
    '',
    `**Fórmula Aplicada:**`,
    `$$${formulaLatex}$$`,
    '',
    `**Desenvolvimento:**`,
    stepLines,
    '',
    `> [!SUCCESS] Resposta Final`,
    `> $$${resultLatex}$$`,
  ].join('\n');

  const textEl: TextElement = {
    id: uid(),
    type: 'text',
    ...pos,
    w,
    h,
    rotation: 0,
    style: {
      ...BASE_STYLE,
      fontSize: 16,
      fill: '#f0f9ff',
      stroke: '#0284c7',
      strokeWidth: 2,
    },
    text: markdown,
  };

  addAndSelect(textEl);
}
