import { useBoard } from '../../store/board';
import { BASE_STYLE, uid } from '../../model/defaults';
import type { TextElement, ImageElement, Point } from '../../model/types';
import { boardApi } from '../../canvas/insert';
import type { ChemicalElement } from './elementsData';
import { CATEGORY_LABELS } from './elementsData';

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

/** Inserts a periodic table element tile / flashcard on the board. */
export function insertElementCard(el: ChemicalElement, at?: Point) {
  const w = 260;
  const h = 290;
  const pos = placeAtCenter(w, h, at);

  const shellsStr = el.shells.join(' · ');
  const markdown = [
    `# **${el.symbol}**`,
    `### ${el.name} · $Z=${el.z}$`,
    `---`,
    `- **Massa Atômica:** ${el.mass.toFixed(3)} u`,
    `- **Família:** ${CATEGORY_LABELS[el.category]}`,
    `- **Camadas (K-Q):** [ ${shellsStr} ]`,
    `- **Distribuição:** \`${el.config}\``,
    el.electronegativity ? `- **Eletronegatividade:** ${el.electronegativity}` : '',
    `> [!NOTE] Resumo`,
    `> ${el.summary}`,
  ]
    .filter(Boolean)
    .join('\n');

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
      fill: '#ffffff',
      stroke: '#cbd5e1',
      strokeWidth: 2,
    },
    text: markdown,
  };

  addAndSelect(textEl);
}

/** Inserts a chemical reaction on the whiteboard. */
export function insertReactionCard(reactionLaTeX: string, title?: string, at?: Point) {
  const w = 480;
  const h = 180;
  const pos = placeAtCenter(w, h, at);

  const cleanEq = reactionLaTeX.trim();
  const eqBlock = cleanEq.startsWith('\\ce{') ? `$$\\large ${cleanEq}$$` : `$$\\large \\ce{${cleanEq}}$$`;

  const markdown = [
    title ? `### ${title}\n` : '',
    eqBlock,
  ]
    .filter(Boolean)
    .join('\n');

  const textEl: TextElement = {
    id: uid(),
    type: 'text',
    ...pos,
    w,
    h,
    rotation: 0,
    style: {
      ...BASE_STYLE,
      fontSize: 18,
      fill: '#f8fafc',
      stroke: '#059669',
      strokeWidth: 2,
    },
    text: markdown,
  };

  addAndSelect(textEl);
}

/** Inserts an atomic Bohr model card / diagram. */
export function insertBohrModelCard(
  info: {
    z: number;
    symbol: string;
    name: string;
    protons: number;
    neutrons: number;
    electrons: number;
    a: number;
    q: number;
    shells: number[];
    isStable: boolean;
    svgDataUri?: string;
  },
  at?: Point
) {
  if (info.svgDataUri) {
    const w = 360;
    const h = 360;
    const pos = placeAtCenter(w, h, at);
    const imgEl: ImageElement = {
      id: uid(),
      type: 'image',
      ...pos,
      w,
      h,
      rotation: 0,
      style: { ...BASE_STYLE, strokeWidth: 0 },
      src: info.svgDataUri,
    };
    addAndSelect(imgEl);
    return;
  }

  const w = 320;
  const h = 300;
  const pos = placeAtCenter(w, h, at);

  const sign = info.q > 0 ? `+${info.q}` : info.q < 0 ? `${info.q}` : '';
  const chargeLabel = info.q === 0 ? 'Neutro' : info.q > 0 ? `Cátion (${sign})` : `Ânion (${sign})`;
  const notation = `$\\ce{^{${info.a}}_{${info.z}}${info.symbol}^{${sign}}}$`;

  const markdown = [
    `## Modelo Atômico: ${info.name}`,
    `Notação Isotópica: ${notation}`,
    `---`,
    `- **Prótons ($p^+$):** ${info.protons}`,
    `- **Nêutrons ($n^0$):** ${info.neutrons}`,
    `- **Elétrons ($e^-$):** ${info.electrons}`,
    `- **Número de Massa ($A$):** ${info.a}`,
    `- **Carga Líquida:** ${chargeLabel}`,
    `- **Estabilidade Nuclear:** ${info.isStable ? 'Estável' : 'Radioativo / Instável'}`,
    `- **Distribuição nas Camadas:** ${info.shells.map((n, i) => `${String.fromCharCode(65 + 10 + i)}:${n}`).join(' ')}`,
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
      fill: '#f0fdf4',
      stroke: '#10b981',
      strokeWidth: 2,
    },
    text: markdown,
  };

  addAndSelect(textEl);
}

/** Inserts an organic compound vector SVG on the whiteboard. */
export function insertCompoundSvg(svgDataUri: string, w = 320, h = 260, at?: Point) {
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

/** Inserts a lab glassware vector SVG on the whiteboard. */
export function insertGlasswareSvg(svgDataUri: string, w = 220, h = 260, at?: Point) {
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

/** Inserts a molar mass calculation breakdown card. */
export function insertMolarMassCard(
  formula: string,
  totalMass: number,
  breakdown: { symbol: string; name: string; count: number; mass: number; total: number; percent: number }[],
  at?: Point
) {
  const w = 420;
  const h = 320;
  const pos = placeAtCenter(w, h, at);

  const rows = breakdown
    .map(
      (b) =>
        `| **${b.symbol}** (${b.name}) | ${b.count} | ${b.mass.toFixed(2)} | ${b.total.toFixed(2)} g/mol | ${b.percent.toFixed(1)}% |`
    )
    .join('\n');

  const markdown = [
    `### Estequiometria: $\\ce{${formula}}$`,
    `**Massa Molar:** $\\mathbf{${totalMass.toFixed(2)}\\text{ g/mol}}$`,
    '',
    '| Elemento | Qtd | Massa Un. | Total | Teor (%) |',
    '| :--- | :---: | :---: | :---: | :---: |',
    rows,
    '',
    `> [!TIP] Relação Molar`,
    `> 1 mol de $\\ce{${formula}}$ equivale a **${totalMass.toFixed(2)} g** e contém $6{,}022 \\times 10^{23}$ entidades.`,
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
      fill: '#ffffff',
      stroke: '#0284c7',
      strokeWidth: 2,
    },
    text: markdown,
  };

  addAndSelect(textEl);
}
