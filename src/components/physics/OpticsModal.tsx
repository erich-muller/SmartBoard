import { useState, useMemo } from 'react';
import { X, Plus, Sun, Eye, Compass } from 'lucide-react';
import { insertPhysicsSvg } from './insertPhysicsElement';

interface OpticsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type OpticsTab = 'bench' | 'discrete';
type OpticalDevice = 'concave-mirror' | 'convex-mirror' | 'plane-mirror' | 'converging-lens' | 'diverging-lens';
type DiscreteKind = 'mirror-plane' | 'mirror-concave' | 'mirror-convex' | 'lens-converging' | 'lens-diverging' | 'prism';

export function OpticsModal({ isOpen, onClose }: OpticsModalProps) {
  const [tab, setTab] = useState<OpticsTab>('bench');

  // --- Interactive Bench State ---
  const [device, setDevice] = useState<OpticalDevice>('concave-mirror');
  const [objectP, setObjectP] = useState<number>(180); // Distance p from optical center (40 to 280)
  const [objectH, setObjectH] = useState<number>(50); // Height ho (20 to 80)
  const [focalLength, setFocalLength] = useState<number>(90); // Focal distance f (50 to 130)

  // --- Discrete Optics Shapes State ---
  const [discreteKind, setDiscreteKind] = useState<DiscreteKind>('mirror-concave');
  const [discreteLength, setDiscreteLength] = useState<number>(200);

  // Real-time Gauss Equation & Image Classification (declared before any conditional return)
  const opticsCalc = useMemo(() => {
    const f =
      device === 'concave-mirror' || device === 'converging-lens'
        ? focalLength
        : device === 'convex-mirror' || device === 'diverging-lens'
        ? -focalLength
        : Infinity; // Plane mirror

    if (device === 'plane-mirror') {
      return {
        pPrime: -objectP,
        hPrime: objectH,
        magnification: 1,
        nature: 'Virtual' as const,
        orientation: 'Direita' as const,
        size: 'Igual' as const,
        isImproper: false,
        summary: 'Imagem Virtual, Direita e de Mesmo Tamanho (simétrica ao espelho)',
      };
    }

    // Check improper (object placed exactly at focus)
    if (Math.abs(objectP - f) < 1.5) {
      return {
        pPrime: Infinity,
        hPrime: Infinity,
        magnification: Infinity,
        nature: 'Imprópria' as const,
        orientation: '—' as const,
        size: 'Infinita' as const,
        isImproper: true,
        summary: 'Objeto no Foco: Imagem Imprópria (Raios refletidos/refratados paralelos)',
      };
    }

    // Gauss formula: 1/f = 1/p + 1/p' => p' = (p * f) / (p - f)
    const pPrime = (objectP * f) / (objectP - f);
    const magnification = -pPrime / objectP;
    const hPrime = magnification * objectH;

    const nature = pPrime > 0 ? ('Real' as const) : ('Virtual' as const);
    const orientation = hPrime > 0 ? ('Direita' as const) : ('Invertida' as const);
    const absMag = Math.abs(magnification);
    const size = absMag > 1.05 ? ('Maior' as const) : absMag < 0.95 ? ('Menor' as const) : ('Igual' as const);

    let posDesc = '';
    if (device === 'concave-mirror') {
      const c = 2 * f;
      if (objectP > c + 5) posDesc = 'além do Centro de Curvatura (C)';
      else if (Math.abs(objectP - c) <= 5) posDesc = 'sobre o Centro de Curvatura (C)';
      else if (objectP > f + 5) posDesc = 'entre o Centro (C) e o Foco (F)';
      else posDesc = 'entre o Foco (F) e o Vértice (V)';
    }

    return {
      pPrime,
      hPrime,
      magnification,
      nature,
      orientation,
      size,
      isImproper: false,
      summary: `Imagem ${nature}, ${orientation} e ${size}${posDesc ? ` (Objeto ${posDesc})` : ''}`,
    };
  }, [device, objectP, objectH, focalLength]);

  if (!isOpen) return null;

  // SVG Renderer for Interactive Bench
  const renderBenchSvg = (): string => {
    const sw = 500;
    const sh = 340;
    const axisY = 170;
    const vertexX = 350; // Device position along optical axis
    const stroke = '#0f172a';

    const p = objectP;
    const ho = objectH;
    const f = focalLength;
    const objX = vertexX - p;
    const objTopY = axisY - ho;

    let deviceSvg = '';
    let raysSvg = '';
    let imageSvg = '';

    if (device === 'plane-mirror') {
      const myTop = 50;
      const myBot = 290;
      deviceSvg = `
        <!-- Plane mirror vertical line -->
        <line x1="${vertexX}" y1="${myTop}" x2="${vertexX}" y2="${myBot}" stroke="${stroke}" stroke-width="4"/>
        <!-- Rear hatching on right side -->
        ${Array.from({ length: 18 })
          .map((_, i) => `<line x1="${vertexX}" y1="${myTop + 10 + i * 13}" x2="${vertexX + 12}" y2="${myTop + 5 + i * 13}" stroke="#94a3b8" stroke-width="2"/>`)
          .join('\n')}
      `;

      // Real and Virtual Rays for Plane Mirror
      const imgX = vertexX + p;
      const imgTopY = axisY - ho;

      raysSvg = `
        <!-- Ray 1: Horizontal to mirror and reflects back -->
        <line x1="${objX}" y1="${objTopY}" x2="${vertexX}" y2="${objTopY}" stroke="#ea580c" stroke-width="2.5"/>
        <line x1="${vertexX}" y1="${objTopY}" x2="${objX - 30}" y2="${objTopY}" stroke="#ea580c" stroke-width="2"/>
        <line x1="${vertexX}" y1="${objTopY}" x2="${imgX}" y2="${objTopY}" stroke="#ea580c" stroke-width="2" stroke-dasharray="4 4"/>

        <!-- Ray 2: Towards vertex and reflects symmetrically -->
        <line x1="${objX}" y1="${objTopY}" x2="${vertexX}" y2="${axisY}" stroke="#2563eb" stroke-width="2.5"/>
        <line x1="${vertexX}" y1="${axisY}" x2="${objX}" y2="${axisY + ho}" stroke="#2563eb" stroke-width="2"/>
        <line x1="${vertexX}" y1="${axisY}" x2="${imgX}" y2="${imgTopY}" stroke="#2563eb" stroke-width="2" stroke-dasharray="4 4"/>
      `;

      imageSvg = `
        <line x1="${imgX}" y1="${axisY}" x2="${imgX}" y2="${imgTopY}" stroke="#9333ea" stroke-width="3.5" stroke-dasharray="4 4"/>
        <polygon points="${imgX},${imgTopY} ${imgX - 5},${imgTopY + 12} ${imgX + 5},${imgTopY + 12}" fill="#9333ea"/>
        <text x="${imgX}" y="${imgTopY - 10}" font-size="12" font-weight="bold" fill="#9333ea" text-anchor="middle" font-family="sans-serif">Imagem Virtual</text>
      `;
    } else if (device === 'concave-mirror' || device === 'convex-mirror') {
      const isConcave = device === 'concave-mirror';
      const focusX = isConcave ? vertexX - f : vertexX + f;
      const centerX = isConcave ? vertexX - 2 * f : vertexX + 2 * f;

      // Arc
      const arcSweep = isConcave ? '0' : '1';
      deviceSvg = `
        <path d="M ${vertexX} 50 A 240 240 0 0 ${arcSweep} ${vertexX} 290" fill="none" stroke="${stroke}" stroke-width="4.5"/>
        <!-- Rear hatching -->
        ${Array.from({ length: 15 })
          .map((_, i) => {
            const hy = 60 + i * 16;
            const hx = vertexX + (isConcave ? 2 : -2);
            const hx2 = isConcave ? hx + 12 : hx - 12;
            return `<line x1="${hx}" y1="${hy}" x2="${hx2}" y2="${hy - 6}" stroke="#94a3b8" stroke-width="2"/>`;
          })
          .join('\n')}

        <!-- Points V, F, C -->
        <circle cx="${vertexX}" cy="${axisY}" r="3.5" fill="${stroke}"/>
        <text x="${vertexX}" y="${axisY + 18}" font-size="12" font-weight="bold" fill="${stroke}" text-anchor="middle" font-family="sans-serif">V</text>

        ${
          focusX >= 20 && focusX <= sw - 20
            ? `<circle cx="${focusX}" cy="${axisY}" r="3.5" fill="${stroke}"/>
               <text x="${focusX}" y="${axisY + 18}" font-size="12" font-weight="bold" fill="${stroke}" text-anchor="middle" font-family="sans-serif">F</text>`
            : ''
        }

        ${
          centerX >= 20 && centerX <= sw - 20
            ? `<circle cx="${centerX}" cy="${axisY}" r="3.5" fill="${stroke}"/>
               <text x="${centerX}" y="${axisY + 18}" font-size="12" font-weight="bold" fill="${stroke}" text-anchor="middle" font-family="sans-serif">C</text>`
            : ''
        }
      `;

      if (!opticsCalc.isImproper) {
        const pPrime = opticsCalc.pPrime;
        const hPrime = opticsCalc.hPrime;
        const imgX = isConcave ? vertexX - pPrime : vertexX + pPrime;
        const imgTopY = axisY - hPrime;

        if (isConcave) {
          // Ray 1: Parallel to axis, reflects through focus F
          raysSvg = `
            <line x1="${objX}" y1="${objTopY}" x2="${vertexX}" y2="${objTopY}" stroke="#ea580c" stroke-width="2.5"/>
            <line x1="${vertexX}" y1="${objTopY}" x2="${imgX}" y2="${imgTopY}" stroke="#ea580c" stroke-width="2"/>
            <!-- Ray 2: Towards vertex, reflects symmetrically -->
            <line x1="${objX}" y1="${objTopY}" x2="${vertexX}" y2="${axisY}" stroke="#2563eb" stroke-width="2.5"/>
            <line x1="${vertexX}" y1="${axisY}" x2="${imgX}" y2="${imgTopY}" stroke="#2563eb" stroke-width="2"/>
          `;

          if (p < f) {
            // Virtual image behind mirror: dashed extensions
            raysSvg += `
              <line x1="${vertexX}" y1="${objTopY}" x2="${imgX}" y2="${imgTopY}" stroke="#ea580c" stroke-width="2" stroke-dasharray="4 4"/>
              <line x1="${vertexX}" y1="${axisY}" x2="${imgX}" y2="${imgTopY}" stroke="#2563eb" stroke-width="2" stroke-dasharray="4 4"/>
            `;
          }
        } else {
          // Convex mirror: reflected ray diverges, extension passes through F
          raysSvg = `
            <line x1="${objX}" y1="${objTopY}" x2="${vertexX}" y2="${objTopY}" stroke="#ea580c" stroke-width="2.5"/>
            <line x1="${vertexX}" y1="${objTopY}" x2="${vertexX - 70}" y2="${objTopY - 50}" stroke="#ea580c" stroke-width="2"/>
            <line x1="${vertexX}" y1="${objTopY}" x2="${focusX}" y2="${axisY}" stroke="#ea580c" stroke-width="2" stroke-dasharray="4 4"/>

            <line x1="${objX}" y1="${objTopY}" x2="${vertexX}" y2="${axisY}" stroke="#2563eb" stroke-width="2.5"/>
            <line x1="${vertexX}" y1="${axisY}" x2="${vertexX - 70}" y2="${axisY + ho}" stroke="#2563eb" stroke-width="2"/>
            <line x1="${vertexX}" y1="${axisY}" x2="${imgX}" y2="${imgTopY}" stroke="#2563eb" stroke-width="2" stroke-dasharray="4 4"/>
          `;
        }

        // Image Arrow
        const isReal = opticsCalc.nature === 'Real';
        imageSvg = `
          <line x1="${imgX}" y1="${axisY}" x2="${imgX}" y2="${imgTopY}" stroke="${isReal ? '#dc2626' : '#9333ea'}" stroke-width="3.5" ${isReal ? '' : 'stroke-dasharray="4 4"'}/>
          <polygon points="${imgX},${imgTopY} ${imgX - 5},${imgTopY + (hPrime > 0 ? 10 : -10)} ${imgX + 5},${imgTopY + (hPrime > 0 ? 10 : -10)}" fill="${isReal ? '#dc2626' : '#9333ea'}"/>
          <text x="${imgX}" y="${hPrime > 0 ? imgTopY - 8 : imgTopY + 18}" font-size="11" font-weight="bold" fill="${isReal ? '#dc2626' : '#9333ea'}" text-anchor="middle" font-family="sans-serif">${isReal ? 'Imagem Real' : 'Imagem Virtual'}</text>
        `;
      }
    } else {
      // Lenses (Converging or Diverging)
      const isConv = device === 'converging-lens';
      const lensX = 250;
      const objLX = lensX - p;
      const f1 = lensX - f;
      const f2 = lensX + f;

      deviceSvg = `
        <!-- Lens Axis Line -->
        <line x1="${lensX}" y1="50" x2="${lensX}" y2="290" stroke="${stroke}" stroke-width="3.5"/>
        <!-- Converging / Diverging Arrow tips -->
        ${
          isConv
            ? `
          <polygon points="${lensX},45 ${lensX - 10},65 ${lensX + 10},65" fill="${stroke}"/>
          <polygon points="${lensX},295 ${lensX - 10},275 ${lensX + 10},275" fill="${stroke}"/>
        `
            : `
          <polygon points="${lensX},65 ${lensX - 10},45 ${lensX + 10},45" fill="${stroke}"/>
          <polygon points="${lensX},275 ${lensX - 10},295 ${lensX + 10},295" fill="${stroke}"/>
        `
        }

        <circle cx="${lensX}" cy="${axisY}" r="3.5" fill="${stroke}"/>
        <text x="${lensX}" y="${axisY + 18}" font-size="12" font-weight="bold" fill="${stroke}" text-anchor="middle" font-family="sans-serif">O</text>

        <circle cx="${f1}" cy="${axisY}" r="3.5" fill="${stroke}"/>
        <text x="${f1}" y="${axisY + 18}" font-size="12" font-weight="bold" fill="${stroke}" text-anchor="middle" font-family="sans-serif">F₁</text>

        <circle cx="${f2}" cy="${axisY}" r="3.5" fill="${stroke}"/>
        <text x="${f2}" y="${axisY + 18}" font-size="12" font-weight="bold" fill="${stroke}" text-anchor="middle" font-family="sans-serif">F₂</text>
      `;

      if (!opticsCalc.isImproper) {
        const pPrime = opticsCalc.pPrime;
        const hPrime = opticsCalc.hPrime;
        const imgX = lensX + pPrime;
        const imgTopY = axisY - hPrime;

        raysSvg = `
          <!-- Ray 1: Parallel to axis, refracts through F2 -->
          <line x1="${objLX}" y1="${objTopY}" x2="${lensX}" y2="${objTopY}" stroke="#ea580c" stroke-width="2.5"/>
          <line x1="${lensX}" y1="${objTopY}" x2="${imgX}" y2="${imgTopY}" stroke="#ea580c" stroke-width="2"/>

          <!-- Ray 2: Through optical center, passes without deflection -->
          <line x1="${objLX}" y1="${objTopY}" x2="${imgX}" y2="${imgTopY}" stroke="#2563eb" stroke-width="2.5"/>
        `;

        if (!isConv || p < f) {
          raysSvg += `
            <line x1="${lensX}" y1="${objTopY}" x2="${imgX}" y2="${imgTopY}" stroke="#ea580c" stroke-width="2" stroke-dasharray="4 4"/>
          `;
        }

        const isReal = opticsCalc.nature === 'Real';
        imageSvg = `
          <line x1="${imgX}" y1="${axisY}" x2="${imgX}" y2="${imgTopY}" stroke="${isReal ? '#dc2626' : '#9333ea'}" stroke-width="3.5" ${isReal ? '' : 'stroke-dasharray="4 4"'}/>
          <polygon points="${imgX},${imgTopY} ${imgX - 5},${imgTopY + (hPrime > 0 ? 10 : -10)} ${imgX + 5},${imgTopY + (hPrime > 0 ? 10 : -10)}" fill="${isReal ? '#dc2626' : '#9333ea'}"/>
          <text x="${imgX}" y="${hPrime > 0 ? imgTopY - 8 : imgTopY + 18}" font-size="11" font-weight="bold" fill="${isReal ? '#dc2626' : '#9333ea'}" text-anchor="middle" font-family="sans-serif">${isReal ? 'Imagem Real' : 'Imagem Virtual'}</text>
        `;
      }
    }

    const realObjX = device.includes('lens') ? 250 - p : objX;
    return `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${sw} ${sh}" width="${sw}" height="${sh}">
        <!-- Optical Principal Axis -->
        <line x1="20" y1="${axisY}" x2="${sw - 20}" y2="${axisY}" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="5 5"/>

        ${deviceSvg}
        ${raysSvg}

        <!-- Object Arrow (Green) -->
        <line x1="${realObjX}" y1="${axisY}" x2="${realObjX}" y2="${objTopY}" stroke="#16a34a" stroke-width="3.5"/>
        <polygon points="${realObjX},${objTopY} ${realObjX - 6},${objTopY + 12} ${realObjX + 6},${objTopY + 12}" fill="#16a34a"/>
        <text x="${realObjX}" y="${objTopY - 8}" font-size="12" font-weight="bold" fill="#16a34a" text-anchor="middle" font-family="sans-serif">Objeto</text>

        ${imageSvg}

        <!-- Bottom Pedagogical Diagnostic Badge -->
        <rect x="20" y="300" width="${sw - 40}" height="30" rx="6" fill="#f8fafc" stroke="#e2e8f0"/>
        <text x="${sw / 2}" y="320" font-size="12" font-weight="bold" fill="#0f172a" text-anchor="middle" font-family="sans-serif">
          ${opticsCalc.summary}
        </text>
      </svg>
    `;
  };

  // SVG Renderer for Discrete Mirror / Lens Elements
  const renderDiscreteSvg = (): { svg: string; w: number; h: number } => {
    const len = discreteLength;
    const stroke = '#0f172a';

    switch (discreteKind) {
      case 'mirror-plane': {
        const svgW = 60;
        const svgH = len + 40;
        const x = 30;
        const hatches = Array.from({ length: Math.floor(len / 14) })
          .map((_, i) => `<line x1="${x}" y1="${20 + i * 14}" x2="${x + 12}" y2="${20 + i * 14 - 6}" stroke="#94a3b8" stroke-width="2"/>`)
          .join('\n');

        const svg = `
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgW} ${svgH}" width="${svgW}" height="${svgH}">
            <line x1="${x}" y1="15" x2="${x}" y2="${len + 25}" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>
            ${hatches}
          </svg>
        `;
        return { svg, w: svgW, h: svgH };
      }

      case 'mirror-concave': {
        const svgW = 120;
        const svgH = len + 40;
        const cy = svgH / 2;
        const vx = 90;
        const r = 260;

        const hatches = Array.from({ length: 12 })
          .map((_, i) => `<line x1="${vx}" y1="${25 + i * 18}" x2="${vx + 14}" y2="${25 + i * 18 - 8}" stroke="#94a3b8" stroke-width="2"/>`)
          .join('\n');

        const svg = `
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgW} ${svgH}" width="${svgW}" height="${svgH}">
            <path d="M ${vx} 20 A ${r} ${r} 0 0 0 ${vx} ${len + 20}" fill="none" stroke="${stroke}" stroke-width="4.5" stroke-linecap="round"/>
            ${hatches}
            <!-- Axis line and Vertex -->
            <line x1="10" y1="${cy}" x2="${vx}" y2="${cy}" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="4 4"/>
            <circle cx="${vx}" cy="${cy}" r="3.5" fill="${stroke}"/>
            <text x="${vx - 14}" y="${cy - 6}" font-size="11" font-weight="bold" fill="${stroke}" font-family="sans-serif">V</text>
          </svg>
        `;
        return { svg, w: svgW, h: svgH };
      }

      case 'mirror-convex': {
        const svgW = 120;
        const svgH = len + 40;
        const cy = svgH / 2;
        const vx = 40;
        const r = 260;

        const hatches = Array.from({ length: 12 })
          .map((_, i) => `<line x1="${vx}" y1="${25 + i * 18}" x2="${vx - 14}" y2="${25 + i * 18 - 8}" stroke="#94a3b8" stroke-width="2"/>`)
          .join('\n');

        const svg = `
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgW} ${svgH}" width="${svgW}" height="${svgH}">
            <path d="M ${vx} 20 A ${r} ${r} 0 0 1 ${vx} ${len + 20}" fill="none" stroke="${stroke}" stroke-width="4.5" stroke-linecap="round"/>
            ${hatches}
            <line x1="${vx}" y1="${cy}" x2="${svgW - 10}" y2="${cy}" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="4 4"/>
            <circle cx="${vx}" cy="${cy}" r="3.5" fill="${stroke}"/>
            <text x="${vx + 10}" y="${cy - 6}" font-size="11" font-weight="bold" fill="${stroke}" font-family="sans-serif">V</text>
          </svg>
        `;
        return { svg, w: svgW, h: svgH };
      }

      case 'lens-converging': {
        const svgW = 60;
        const svgH = len + 40;
        const x = 30;

        const svg = `
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgW} ${svgH}" width="${svgW}" height="${svgH}">
            <line x1="${x}" y1="20" x2="${x}" y2="${len + 20}" stroke="${stroke}" stroke-width="3.5"/>
            <polygon points="${x},12 ${x - 10},30 ${x + 10},30" fill="${stroke}"/>
            <polygon points="${x},${len + 28} ${x - 10},${len + 10} ${x + 10},${len + 10}" fill="${stroke}"/>
          </svg>
        `;
        return { svg, w: svgW, h: svgH };
      }

      case 'lens-diverging': {
        const svgW = 60;
        const svgH = len + 40;
        const x = 30;

        const svg = `
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgW} ${svgH}" width="${svgW}" height="${svgH}">
            <line x1="${x}" y1="20" x2="${x}" y2="${len + 20}" stroke="${stroke}" stroke-width="3.5"/>
            <polygon points="${x},30 ${x - 10},12 ${x + 10},12" fill="${stroke}"/>
            <polygon points="${x},${len + 10} ${x - 10},${len + 28} ${x + 10},${len + 28}" fill="${stroke}"/>
          </svg>
        `;
        return { svg, w: svgW, h: svgH };
      }

      case 'prism': {
        const svgW = 180;
        const svgH = 160;
        const svg = `
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgW} ${svgH}" width="${svgW}" height="${svgH}">
            <polygon points="90,20 25,140 155,140" fill="rgba(241, 245, 249, 0.5)" stroke="${stroke}" stroke-width="3.5" stroke-linejoin="round"/>
            <text x="90" y="85" font-size="13" font-weight="bold" fill="#0284c7" text-anchor="middle" font-family="sans-serif">Prisma 60°</text>
          </svg>
        `;
        return { svg, w: svgW, h: svgH };
      }
    }
  };

  const handleInsert = () => {
    let result: { svg: string; w: number; h: number };
    if (tab === 'bench') {
      result = { svg: renderBenchSvg(), w: 500, h: 340 };
    } else {
      result = renderDiscreteSvg();
    }
    const dataUri = `data:image/svg+xml;utf8,${encodeURIComponent(result.svg)}`;
    insertPhysicsSvg(dataUri, result.w, result.h);
    onClose();
  };

  return (
    <div className="chem-modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="chem-modal-container optics-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="chem-modal-header">
          <div className="chem-modal-header-title">
            <span className="chem-badge-icon" style={{ backgroundColor: '#fff7ed', color: '#ea580c' }}>
              <Sun size={18} />
            </span>
            <div>
              <h2>Sala Óptica & Espelhos Interativos</h2>
              <p>Interaja com o objeto e espelhos em tempo real ou insira componentes ópticos isolados</p>
            </div>
          </div>
          <button type="button" className="chem-modal-close" onClick={onClose} title="Fechar (Esc)">
            <X size={20} />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="chem-controls-bar">
          <div className="chem-viewmode-group" style={{ width: '100%' }}>
            <button
              type="button"
              className={`chem-pill-btn ${tab === 'bench' ? 'active' : ''}`}
              onClick={() => setTab('bench')}
            >
              <Eye size={14} /> Sala Óptica Interativa (Raios em Tempo Real)
            </button>
            <button
              type="button"
              className={`chem-pill-btn ${tab === 'discrete' ? 'active' : ''}`}
              onClick={() => setTab('discrete')}
            >
              <Compass size={14} /> Espelhos & Lentes Isolados
            </button>
          </div>
        </div>

        <div className="glassware-modal-body">
          {/* Controls Column */}
          <div className="glassware-controls-col" style={{ width: '330px', minWidth: '330px' }}>
            {tab === 'bench' ? (
              <>
                <span className="glassware-group-label">Elemento Óptico:</span>
                <div className="glassware-type-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
                  <button
                    type="button"
                    className={`glassware-type-btn ${device === 'concave-mirror' ? 'active' : ''}`}
                    onClick={() => setDevice('concave-mirror')}
                  >
                    Espelho Côncavo
                  </button>
                  <button
                    type="button"
                    className={`glassware-type-btn ${device === 'convex-mirror' ? 'active' : ''}`}
                    onClick={() => setDevice('convex-mirror')}
                  >
                    Espelho Convexo
                  </button>
                  <button
                    type="button"
                    className={`glassware-type-btn ${device === 'plane-mirror' ? 'active' : ''}`}
                    onClick={() => setDevice('plane-mirror')}
                  >
                    Espelho Plano
                  </button>
                  <button
                    type="button"
                    className={`glassware-type-btn ${device === 'converging-lens' ? 'active' : ''}`}
                    onClick={() => setDevice('converging-lens')}
                  >
                    Lente Convergente
                  </button>
                  <button
                    type="button"
                    className={`glassware-type-btn ${device === 'diverging-lens' ? 'active' : ''}`}
                    onClick={() => setDevice('diverging-lens')}
                    style={{ gridColumn: 'span 2' }}
                  >
                    Lente Divergente
                  </button>
                </div>

                {/* Object Distance Slider */}
                <div className="glassware-slider-wrap">
                  <div className="slider-header">
                    <span className="glassware-group-label" style={{ margin: 0 }}>Posição do Objeto (p):</span>
                    <strong style={{ color: '#16a34a' }}>{objectP} px</strong>
                  </div>
                  <input
                    type="range"
                    min="35"
                    max="270"
                    value={objectP}
                    onChange={(e) => setObjectP(Number(e.target.value))}
                    className="chem-range-slider"
                  />
                  <div className="slider-quick-buttons">
                    <button type="button" onClick={() => setObjectP(focalLength * 2 + 30)}>Além de C</button>
                    <button type="button" onClick={() => setObjectP(focalLength * 2)}>No Centro (C)</button>
                    <button type="button" onClick={() => setObjectP(focalLength * 1.5)}>Entre C e F</button>
                    <button type="button" onClick={() => setObjectP(focalLength / 2)}>Entre F e V</button>
                  </div>
                </div>

                {/* Focal Distance Slider */}
                {device !== 'plane-mirror' && (
                  <div className="glassware-slider-wrap">
                    <div className="slider-header">
                      <span className="glassware-group-label" style={{ margin: 0 }}>Distância Focal (f):</span>
                      <strong>{focalLength} px</strong>
                    </div>
                    <input
                      type="range"
                      min="50"
                      max="130"
                      value={focalLength}
                      onChange={(e) => setFocalLength(Number(e.target.value))}
                      className="chem-range-slider"
                    />
                  </div>
                )}

                {/* Object Height */}
                <div className="glassware-slider-wrap">
                  <div className="slider-header">
                    <span className="glassware-group-label" style={{ margin: 0 }}>Altura do Objeto (h):</span>
                    <strong>{objectH} px</strong>
                  </div>
                  <input
                    type="range"
                    min="25"
                    max="75"
                    value={objectH}
                    onChange={(e) => setObjectH(Number(e.target.value))}
                    className="chem-range-slider"
                  />
                </div>
              </>
            ) : (
              <>
                <span className="glassware-group-label">Componente Óptico Isolado:</span>
                <div className="glassware-type-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
                  <button
                    type="button"
                    className={`glassware-type-btn ${discreteKind === 'mirror-concave' ? 'active' : ''}`}
                    onClick={() => setDiscreteKind('mirror-concave')}
                  >
                    Espelho Côncavo
                  </button>
                  <button
                    type="button"
                    className={`glassware-type-btn ${discreteKind === 'mirror-convex' ? 'active' : ''}`}
                    onClick={() => setDiscreteKind('mirror-convex')}
                  >
                    Espelho Convexo
                  </button>
                  <button
                    type="button"
                    className={`glassware-type-btn ${discreteKind === 'mirror-plane' ? 'active' : ''}`}
                    onClick={() => setDiscreteKind('mirror-plane')}
                  >
                    Espelho Plano
                  </button>
                  <button
                    type="button"
                    className={`glassware-type-btn ${discreteKind === 'lens-converging' ? 'active' : ''}`}
                    onClick={() => setDiscreteKind('lens-converging')}
                  >
                    Lente Biconvexa
                  </button>
                  <button
                    type="button"
                    className={`glassware-type-btn ${discreteKind === 'lens-diverging' ? 'active' : ''}`}
                    onClick={() => setDiscreteKind('lens-diverging')}
                  >
                    Lente Bicôncava
                  </button>
                  <button
                    type="button"
                    className={`glassware-type-btn ${discreteKind === 'prism' ? 'active' : ''}`}
                    onClick={() => setDiscreteKind('prism')}
                  >
                    Prisma Óptico
                  </button>
                </div>

                {discreteKind !== 'prism' && (
                  <div className="glassware-slider-wrap">
                    <div className="slider-header">
                      <span className="glassware-group-label" style={{ margin: 0 }}>Comprimento da Abertura:</span>
                      <strong>{discreteLength} px</strong>
                    </div>
                    <input
                      type="range"
                      min="120"
                      max="320"
                      value={discreteLength}
                      onChange={(e) => setDiscreteLength(Number(e.target.value))}
                      className="chem-range-slider"
                    />
                  </div>
                )}
              </>
            )}

            <button
              type="button"
              className="chem-insert-btn"
              onClick={handleInsert}
              style={{ marginTop: 'auto', width: '100%', justifyContent: 'center' }}
            >
              <Plus size={18} />
              <span>{tab === 'bench' ? 'Inserir Traçado no Quadro' : 'Inserir Componente Óptico'}</span>
            </button>
          </div>

          {/* Right Column: Visualizer Preview */}
          <div className="glassware-preview-col" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div
              className="glassware-svg-container"
              style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', minHeight: '320px' }}
              dangerouslySetInnerHTML={{
                __html: tab === 'bench' ? renderBenchSvg() : renderDiscreteSvg().svg,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
