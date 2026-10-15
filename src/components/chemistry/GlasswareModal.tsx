import { useState } from 'react';
import { X, Plus, Droplet } from 'lucide-react';
import { insertGlasswareSvg } from './insertChemistryElement';

interface GlasswareModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type GlasswareType = 'beaker' | 'erlenmeyer' | 'test-tube' | 'flask' | 'cylinder' | 'bunsen';

interface SolutionPreset {
  label: string;
  color: string;
  fillOpacity: number;
}

const SOLUTIONS: SolutionPreset[] = [
  { label: 'Água / Incolor', color: '#60a5fa', fillOpacity: 0.25 },
  { label: 'Sulfato de Cobre (CuSO₄) - Azul Real', color: '#2563eb', fillOpacity: 0.65 },
  { label: 'Permanganato de Potássio (KMnO₄) - Violeta', color: '#9333ea', fillOpacity: 0.75 },
  { label: 'Fenolftaleína Básica - Rosa Choque', color: '#ec4899', fillOpacity: 0.7 },
  { label: 'Dicromato de Potássio (K₂Cr₂O₇) - Laranja', color: '#ea580c', fillOpacity: 0.75 },
  { label: 'Cromato de Potássio (K₂CrO₄) - Amarelo', color: '#eab308', fillOpacity: 0.7 },
  { label: 'Cloreto de Níquel (NiCl₂) - Verde Esmeralda', color: '#16a34a', fillOpacity: 0.7 },
  { label: 'Solução Concentrada - Vermelho Carmesim', color: '#dc2626', fillOpacity: 0.8 },
];

export function GlasswareModal({ isOpen, onClose }: GlasswareModalProps) {
  const [glassType, setGlassType] = useState<GlasswareType>('erlenmeyer');
  const [fillLevel, setFillLevel] = useState<number>(50); // 0 to 100%
  const [solutionIdx, setSolutionIdx] = useState<number>(1); // CuSO4 default

  if (!isOpen) return null;

  const currentSolution = SOLUTIONS[solutionIdx] ?? SOLUTIONS[0];

  // SVG rendering dimensions
  const w = 320;
  const h = 380;
  const cx = w / 2;

  // Render SVG glassware
  const renderGlassSvg = (): string => {
    const stroke = '#334155';
    const glassFill = 'rgba(241, 245, 249, 0.4)';
    const liquidColor = currentSolution.color;
    const liquidOpacity = currentSolution.fillOpacity;

    let paths = '';

    switch (glassType) {
      case 'beaker': {
        // Cylindrical with spout at top left
        const bx = 70;
        const by = 80;
        const bw = 180;
        const bh = 240;
        const liquidH = (bh - 20) * (fillLevel / 100);
        const liquidY = by + bh - liquidH;

        paths = `
          <!-- Glass Body -->
          <path d="M ${bx - 12} ${by} L ${bx} ${by} L ${bx} ${by + bh - 10} Q ${bx} ${by + bh} ${bx + 10} ${by + bh} L ${bx + bw - 10} ${by + bh} Q ${bx + bw} ${by + bh} ${bx + bw} ${by + bh - 10} L ${bx + bw} ${by} L ${bx + bw + 6} ${by}" fill="${glassFill}" stroke="${stroke}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
          
          <!-- Liquid -->
          ${
            fillLevel > 0
              ? `<path d="M ${bx + 3} ${liquidY} Q ${bx + bw / 2} ${liquidY + 4} ${bx + bw - 3} ${liquidY} L ${bx + bw - 3} ${by + bh - 8} Q ${bx + bw} ${by + bh - 3} ${bx + bw - 10} ${by + bh - 3} L ${bx + 10} ${by + bh - 3} Q ${bx} ${by + bh - 3} ${bx + 3} ${by + bh - 8} Z" fill="${liquidColor}" opacity="${liquidOpacity}"/>`
              : ''
          }

          <!-- Graduation Marks (mL) -->
          <line x1="${bx + 20}" y1="${by + bh * 0.25}" x2="${bx + 45}" y2="${by + bh * 0.25}" stroke="#64748b" stroke-width="2"/>
          <text x="${bx + 52}" y="${by + bh * 0.25 + 4}" fill="#64748b" font-size="11" font-family="sans-serif">200 mL</text>
          
          <line x1="${bx + 20}" y1="${by + bh * 0.5}" x2="${bx + 45}" y2="${by + bh * 0.5}" stroke="#64748b" stroke-width="2"/>
          <text x="${bx + 52}" y="${by + bh * 0.5 + 4}" fill="#64748b" font-size="11" font-family="sans-serif">150 mL</text>
          
          <line x1="${bx + 20}" y1="${by + bh * 0.75}" x2="${bx + 45}" y2="${by + bh * 0.75}" stroke="#64748b" stroke-width="2"/>
          <text x="${bx + 52}" y="${by + bh * 0.75 + 4}" fill="#64748b" font-size="11" font-family="sans-serif">100 mL</text>
        `;
        break;
      }

      case 'erlenmeyer': {
        // Conical flask
        const topW = 50;
        const botW = 200;
        const topY = 70;
        const neckH = 50;
        const bodyH = 200;
        const botY = topY + neckH + bodyH;
        const leftX = cx - botW / 2;
        const rightX = cx + botW / 2;

        const liquidH = bodyH * (fillLevel / 100);
        const liquidY = botY - liquidH;
        // Interpolate width at liquid level
        const frac = 1 - fillLevel / 100;
        const curW = topW + (botW - topW) * (1 - frac * 0.85);
        const curLeft = cx - curW / 2;
        const curRight = cx + curW / 2;

        paths = `
          <!-- Glass Body -->
          <path d="
            M ${cx - topW / 2 - 4} ${topY}
            L ${cx + topW / 2 + 4} ${topY}
            M ${cx - topW / 2} ${topY}
            L ${cx - topW / 2} ${topY + neckH}
            L ${leftX} ${botY - 10}
            Q ${leftX} ${botY} ${leftX + 15} ${botY}
            L ${rightX - 15} ${botY}
            Q ${rightX} ${botY} ${rightX} ${botY - 10}
            L ${cx + topW / 2} ${topY + neckH}
            L ${cx + topW / 2} ${topY}
          " fill="${glassFill}" stroke="${stroke}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>

          <!-- Liquid -->
          ${
            fillLevel > 0
              ? `<path d="
              M ${curLeft} ${liquidY}
              Q ${cx} ${liquidY + 3} ${curRight} ${liquidY}
              L ${rightX - 4} ${botY - 8}
              Q ${rightX} ${botY - 3} ${rightX - 15} ${botY - 3}
              L ${leftX + 15} ${botY - 3}
              Q ${leftX} ${botY - 3} ${leftX + 4} ${botY - 8}
              Z
            " fill="${liquidColor}" opacity="${liquidOpacity}"/>`
              : ''
          }

          <!-- Graduation Marks -->
          <line x1="${cx - 30}" y1="${botY - bodyH * 0.3}" x2="${cx - 5}" y2="${botY - bodyH * 0.3}" stroke="#64748b" stroke-width="2"/>
          <text x="${cx + 2}" y="${botY - bodyH * 0.3 + 4}" fill="#64748b" font-size="11" font-family="sans-serif">100 mL</text>

          <line x1="${cx - 24}" y1="${botY - bodyH * 0.6}" x2="${cx - 5}" y2="${botY - bodyH * 0.6}" stroke="#64748b" stroke-width="2"/>
          <text x="${cx + 2}" y="${botY - bodyH * 0.6 + 4}" fill="#64748b" font-size="11" font-family="sans-serif">200 mL</text>
        `;
        break;
      }

      case 'test-tube': {
        const tw = 48;
        const th = 260;
        const tx = cx - tw / 2;
        const ty = 60;
        const liquidH = (th - 30) * (fillLevel / 100);
        const liquidY = ty + th - liquidH;

        paths = `
          <!-- Rim -->
          <ellipse cx="${cx}" cy="${ty}" rx="${tw / 2 + 5}" ry="6" fill="none" stroke="${stroke}" stroke-width="4"/>
          <!-- Body with U-shaped bottom -->
          <path d="
            M ${tx} ${ty}
            L ${tx} ${ty + th - tw / 2}
            A ${tw / 2} ${tw / 2} 0 0 0 ${tx + tw} ${ty + th - tw / 2}
            L ${tx + tw} ${ty}
          " fill="${glassFill}" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>

          <!-- Liquid -->
          ${
            fillLevel > 0
              ? `<path d="
              M ${tx + 2} ${liquidY}
              Q ${cx} ${liquidY + 3} ${tx + tw - 2} ${liquidY}
              L ${tx + tw - 2} ${ty + th - tw / 2}
              A ${tw / 2 - 2} ${tw / 2 - 2} 0 0 1 ${tx + 2} ${ty + th - tw / 2}
              Z
            " fill="${liquidColor}" opacity="${liquidOpacity}"/>`
              : ''
          }
        `;
        break;
      }

      case 'flask': {
        // Round bottom / volumetric flask
        const topW = 34;
        const r = 85;
        const sphereCY = 230;

        paths = `
          <!-- Rim -->
          <line x1="${cx - topW / 2 - 4}" y1="50" x2="${cx + topW / 2 + 4}" y2="50" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>
          <!-- Neck -->
          <line x1="${cx - topW / 2}" y1="50" x2="${cx - topW / 2}" y2="155" stroke="${stroke}" stroke-width="4"/>
          <line x1="${cx + topW / 2}" y1="50" x2="${cx + topW / 2}" y2="155" stroke="${stroke}" stroke-width="4"/>
          <!-- Sphere Body -->
          <circle cx="${cx}" cy="${sphereCY}" r="${r}" fill="${glassFill}" stroke="${stroke}" stroke-width="4"/>
          
          <!-- Liquid in Sphere -->
          ${
            fillLevel > 0
              ? `<clipPath id="flaskClip"><circle cx="${cx}" cy="${sphereCY}" r="${r - 3}"/></clipPath>
                 <rect x="${cx - r}" y="${sphereCY + r - (2 * r * fillLevel) / 100}" width="${2 * r}" height="${2 * r}" fill="${liquidColor}" opacity="${liquidOpacity}" clip-path="url(#flaskClip)"/>`
              : ''
          }
          <!-- Calibration line on neck -->
          <line x1="${cx - topW / 2 + 4}" y1="100" x2="${cx + topW / 2 - 4}" y2="100" stroke="#ef4444" stroke-width="2"/>
        `;
        break;
      }

      case 'cylinder': {
        // Graduated cylinder
        const cw = 60;
        const ch = 280;
        const cxLeft = cx - cw / 2;
        const cyTop = 60;
        const liquidH = (ch - 20) * (fillLevel / 100);
        const liquidY = cyTop + ch - liquidH;

        paths = `
          <!-- Base -->
          <polygon points="${cx - 55},${cyTop + ch + 15} ${cx + 55},${cyTop + ch + 15} ${cx + 40},${cyTop + ch} ${cx - 40},${cyTop + ch}" fill="${glassFill}" stroke="${stroke}" stroke-width="4"/>
          <!-- Body -->
          <path d="M ${cxLeft - 8} ${cyTop} L ${cxLeft} ${cyTop} L ${cxLeft} ${cyTop + ch} L ${cxLeft + cw} ${cyTop + ch} L ${cxLeft + cw} ${cyTop} L ${cxLeft + cw + 4} ${cyTop}" fill="${glassFill}" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>
          
          <!-- Liquid -->
          ${
            fillLevel > 0
              ? `<rect x="${cxLeft + 2}" y="${liquidY}" width="${cw - 4}" height="${liquidH}" fill="${liquidColor}" opacity="${liquidOpacity}"/>`
              : ''
          }

          <!-- Many Fine Graduation Marks -->
          ${[20, 40, 60, 80, 100].map((val, i) => {
            const y = cyTop + ch - (ch - 30) * ((i + 1) / 5);
            return `
              <line x1="${cxLeft + 6}" y1="${y}" x2="${cxLeft + 22}" y2="${y}" stroke="#64748b" stroke-width="2"/>
              <text x="${cxLeft + 26}" y="${y + 4}" fill="#64748b" font-size="9" font-family="sans-serif">${val}</text>
            `;
          }).join('\n')}
        `;
        break;
      }

      case 'bunsen': {
        // Bunsen burner with base and flame
        const by = 260;
        paths = `
          <!-- Heavy Hexagonal / Oval Base -->
          <ellipse cx="${cx}" cy="${by + 40}" rx="65" ry="18" fill="#475569" stroke="${stroke}" stroke-width="4"/>
          <rect x="${cx - 14}" y="${by - 120}" width="28" height="150" fill="#94a3b8" stroke="${stroke}" stroke-width="4"/>
          <!-- Air Hole Collar -->
          <rect x="${cx - 18}" y="${by - 30}" width="36" height="24" rx="4" fill="#334155" stroke="${stroke}" stroke-width="2"/>
          <circle cx="${cx}" cy="${by - 18}" r="5" fill="#0f172a"/>
          <!-- Gas Hose Connector -->
          <path d="M ${cx + 14} ${by + 10} Q ${cx + 60} ${by + 20} ${cx + 80} ${by + 45}" fill="none" stroke="#dc2626" stroke-width="8" stroke-linecap="round"/>

          <!-- Dynamic Flame -->
          <path d="
            M ${cx - 10} ${by - 120}
            C ${cx - 24} ${by - 170}, ${cx - 15} ${by - 210}, ${cx} ${by - 240}
            C ${cx + 15} ${by - 210}, ${cx + 24} ${by - 170}, ${cx + 10} ${by - 120}
            Z
          " fill="#38bdf8" opacity="0.85"/>
          <path d="
            M ${cx - 6} ${by - 120}
            C ${cx - 14} ${by - 150}, ${cx - 8} ${by - 180}, ${cx} ${by - 200}
            C ${cx + 8} ${by - 180}, ${cx + 14} ${by - 150}, ${cx + 6} ${by - 120}
            Z
          " fill="#60a5fa" opacity="0.95"/>
          <ellipse cx="${cx}" cy="${by - 125}" rx="5" ry="3" fill="#ffffff"/>
        `;
        break;
      }
    }

    return `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
        ${paths}
      </svg>
    `;
  };

  const handleInsert = () => {
    const svgCode = renderGlassSvg();
    const dataUri = `data:image/svg+xml;utf8,${encodeURIComponent(svgCode)}`;
    insertGlasswareSvg(dataUri, 220, 260);
    onClose();
  };

  return (
    <div className="chem-modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="chem-modal-container glassware-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="chem-modal-header">
          <div className="chem-modal-header-title">
            <span className="chem-badge-icon" style={{ backgroundColor: '#e0f2fe', color: '#0369a1' }}>
              <Droplet size={18} />
            </span>
            <div>
              <h2>Vidrarias de Laboratório & Experimentos</h2>
              <p>Personalize béqueres, erlenmeyers, tubos de ensaio e bicos de Bunsen para desenhar procedimentos experimentais</p>
            </div>
          </div>
          <button type="button" className="chem-modal-close" onClick={onClose} title="Fechar (Esc)">
            <X size={20} />
          </button>
        </div>

        <div className="glassware-modal-body">
          {/* Left Column: Glassware Selector & Liquid Controls */}
          <div className="glassware-controls-col">
            <span className="glassware-group-label">Tipo de Vidraria:</span>
            <div className="glassware-type-grid">
              <button
                type="button"
                className={`glassware-type-btn ${glassType === 'beaker' ? 'active' : ''}`}
                onClick={() => setGlassType('beaker')}
              >
                Béquer
              </button>
              <button
                type="button"
                className={`glassware-type-btn ${glassType === 'erlenmeyer' ? 'active' : ''}`}
                onClick={() => setGlassType('erlenmeyer')}
              >
                Erlenmeyer
              </button>
              <button
                type="button"
                className={`glassware-type-btn ${glassType === 'test-tube' ? 'active' : ''}`}
                onClick={() => setGlassType('test-tube')}
              >
                Tubo de Ensaio
              </button>
              <button
                type="button"
                className={`glassware-type-btn ${glassType === 'flask' ? 'active' : ''}`}
                onClick={() => setGlassType('flask')}
              >
                Balão Volumétrico
              </button>
              <button
                type="button"
                className={`glassware-type-btn ${glassType === 'cylinder' ? 'active' : ''}`}
                onClick={() => setGlassType('cylinder')}
              >
                Proveta Graduada
              </button>
              <button
                type="button"
                className={`glassware-type-btn ${glassType === 'bunsen' ? 'active' : ''}`}
                onClick={() => setGlassType('bunsen')}
              >
                Bico de Bunsen
              </button>
            </div>

            {glassType !== 'bunsen' && (
              <>
                {/* Fill Level Slider */}
                <div className="glassware-slider-wrap">
                  <div className="slider-header">
                    <span className="glassware-group-label">Nível da Solução:</span>
                    <strong>{fillLevel}%</strong>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={fillLevel}
                    onChange={(e) => setFillLevel(Number(e.target.value))}
                    className="chem-range-slider"
                  />
                  <div className="slider-quick-buttons">
                    <button type="button" onClick={() => setFillLevel(0)}>Vazio (0%)</button>
                    <button type="button" onClick={() => setFillLevel(25)}>25%</button>
                    <button type="button" onClick={() => setFillLevel(50)}>50%</button>
                    <button type="button" onClick={() => setFillLevel(75)}>75%</button>
                    <button type="button" onClick={() => setFillLevel(90)}>Cheio</button>
                  </div>
                </div>

                {/* Solution Colors */}
                <span className="glassware-group-label">Cor da Solução / Reagente:</span>
                <div className="solution-colors-list">
                  {SOLUTIONS.map((sol, idx) => (
                    <button
                      key={sol.label}
                      type="button"
                      className={`solution-color-row ${solutionIdx === idx ? 'active' : ''}`}
                      onClick={() => setSolutionIdx(idx)}
                    >
                      <span className="sol-color-preview" style={{ backgroundColor: sol.color }} />
                      <span className="sol-label">{sol.label}</span>
                    </button>
                  ))}
                </div>
              </>
            )}

            <button
              type="button"
              className="chem-insert-btn"
              onClick={handleInsert}
              style={{ marginTop: 'auto', width: '100%', justifyContent: 'center' }}
            >
              <Plus size={18} />
              <span>Inserir Vidraria no Quadro</span>
            </button>
          </div>

          {/* Right Column: Visualizer Preview */}
          <div className="glassware-preview-col">
            <div
              className="glassware-svg-container"
              dangerouslySetInnerHTML={{ __html: renderGlassSvg() }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
