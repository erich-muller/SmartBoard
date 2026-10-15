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
  opacity: number;
}

const COLOR_PRESETS: SolutionPreset[] = [
  { label: 'Azul (CuSO₄)', color: '#2563eb', opacity: 0.7 },
  { label: 'Incolor / Água', color: '#60a5fa', opacity: 0.25 },
  { label: 'Violeta (KMnO₄)', color: '#9333ea', opacity: 0.8 },
  { label: 'Rosa (Fenolftaleína)', color: '#ec4899', opacity: 0.7 },
  { label: 'Laranja (Dicromato)', color: '#ea580c', opacity: 0.75 },
  { label: 'Amarelo (Cromato)', color: '#eab308', opacity: 0.75 },
  { label: 'Verde (Cloreto Ni)', color: '#16a34a', opacity: 0.7 },
  { label: 'Vermelho Carmesim', color: '#dc2626', opacity: 0.8 },
  { label: 'Castanho / Iodo', color: '#78350f', opacity: 0.8 },
  { label: 'Âmbar / Ferro', color: '#d97706', opacity: 0.75 },
];

export function GlasswareModal({ isOpen, onClose }: GlasswareModalProps) {
  const [glassType, setGlassType] = useState<GlasswareType>('erlenmeyer');
  const [fillLevel, setFillLevel] = useState<number>(50); // 0 to 100%
  const [liquidColor, setLiquidColor] = useState<string>('#2563eb');
  const [liquidOpacity, setLiquidOpacity] = useState<number>(0.7);

  if (!isOpen) return null;

  // SVG rendering dimensions
  const w = 320;
  const h = 380;
  const cx = w / 2;

  // Render SVG glassware
  const renderGlassSvg = (): string => {
    const stroke = '#334155';
    const glassFill = 'rgba(241, 245, 249, 0.4)';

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

        const liquidH = (bodyH + neckH * 0.7) * (fillLevel / 100);
        const liquidY = botY - liquidH;

        paths = `
          <defs>
            <clipPath id="erlenmeyerClip">
              <path d="
                M ${cx - topW / 2 + 2} ${topY + 2}
                L ${cx - topW / 2 + 2} ${topY + neckH}
                L ${leftX + 2} ${botY - 10}
                Q ${leftX + 2} ${botY - 2} ${leftX + 15} ${botY - 2}
                L ${rightX - 15} ${botY - 2}
                Q ${rightX - 2} ${botY - 2} ${rightX - 2} ${botY - 10}
                L ${cx + topW / 2 - 2} ${topY + neckH}
                L ${cx + topW / 2 - 2} ${topY + 2}
                Z
              "/>
            </clipPath>
          </defs>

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

          <!-- Liquid perfectly conforming to conical walls via clipPath -->
          ${
            fillLevel > 0
              ? `<rect x="${leftX - 10}" y="${liquidY}" width="${botW + 20}" height="${botY - liquidY + 5}" fill="${liquidColor}" opacity="${liquidOpacity}" clip-path="url(#erlenmeyerClip)"/>
                 <line x1="${leftX}" y1="${liquidY}" x2="${rightX}" y2="${liquidY}" stroke="${liquidColor}" stroke-width="2.5" clip-path="url(#erlenmeyerClip)"/>`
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
        // Exact geometric intersection between neck vertical line x = cx ± (topW/2) and sphere
        const dy = Math.sqrt(r * r - (topW / 2) * (topW / 2));
        const neckEndY = sphereCY - dy; // ~146.7, exactly on the sphere surface
        const totalH = (sphereCY + r) - 50;
        const liquidH = totalH * (fillLevel / 100);
        const liquidY = (sphereCY + r) - liquidH;

        paths = `
          <defs>
            <clipPath id="flaskInnerClip">
              <path d="
                M ${cx - topW / 2 + 2} 52
                L ${cx - topW / 2 + 2} ${neckEndY}
                A ${r - 2} ${r - 2} 0 1 0 ${cx + topW / 2 - 2} ${neckEndY}
                L ${cx + topW / 2 - 2} 52
                Z
              "/>
            </clipPath>
          </defs>

          <!-- Rim -->
          <line x1="${cx - topW / 2 - 4}" y1="50" x2="${cx + topW / 2 + 4}" y2="50" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>
          
          <!-- Unified Neck and Sphere Body (No lines cutting into sphere!) -->
          <path d="
            M ${cx - topW / 2} 50
            L ${cx - topW / 2} ${neckEndY}
            A ${r} ${r} 0 1 0 ${cx + topW / 2} ${neckEndY}
            L ${cx + topW / 2} 50
          " fill="${glassFill}" stroke="${stroke}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
          
          <!-- Liquid in Sphere & Neck without artifacts -->
          ${
            fillLevel > 0
              ? `<rect x="${cx - r - 5}" y="${liquidY}" width="${2 * r + 10}" height="${sphereCY + r - liquidY + 5}" fill="${liquidColor}" opacity="${liquidOpacity}" clip-path="url(#flaskInnerClip)"/>
                 <line x1="${cx - r}" y1="${liquidY}" x2="${cx + r}" y2="${liquidY}" stroke="${liquidColor}" stroke-width="2.5" clip-path="url(#flaskInnerClip)"/>`
              : ''
          }
          <!-- Calibration line on neck -->
          <line x1="${cx - topW / 2 + 4}" y1="100" x2="${cx + topW / 2 - 4}" y2="100" stroke="#ef4444" stroke-width="2"/>
          <text x="${cx + topW / 2 + 6}" y="104" fill="#ef4444" font-size="10" font-family="sans-serif">250 mL</text>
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

                {/* Free Color Picker, Hex Input & Opacity Slider */}
                <div className="glassware-color-section">
                  <div className="slider-header" style={{ marginBottom: '8px' }}>
                    <span className="glassware-group-label" style={{ margin: 0 }}>Cor do Reagente:</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <input
                        type="color"
                        value={liquidColor}
                        onChange={(e) => setLiquidColor(e.target.value)}
                        className="chem-color-picker-input"
                        title="Seletor livre de cores"
                      />
                      <input
                        type="text"
                        value={liquidColor}
                        onChange={(e) => setLiquidColor(e.target.value)}
                        className="chem-hex-input"
                        maxLength={7}
                        placeholder="#2563eb"
                      />
                    </div>
                  </div>

                  {/* Opacity Slider */}
                  <div className="slider-header" style={{ marginTop: '10px' }}>
                    <span className="glassware-group-label" style={{ margin: 0 }}>Opacidade / Concentração:</span>
                    <strong>{Math.round(liquidOpacity * 100)}%</strong>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="100"
                    value={Math.round(liquidOpacity * 100)}
                    onChange={(e) => setLiquidOpacity(Number(e.target.value) / 100)}
                    className="chem-range-slider"
                  />

                  {/* Quick-pick Palette */}
                  <div className="glassware-group-label" style={{ marginTop: '12px', marginBottom: '6px', fontSize: '11px' }}>
                    Paleta Rápida de Soluções:
                  </div>
                  <div className="solution-swatches-grid">
                    {COLOR_PRESETS.map((sol) => {
                      const isSelected = liquidColor.toLowerCase() === sol.color.toLowerCase();
                      return (
                        <button
                          key={sol.label}
                          type="button"
                          className={`solution-swatch-chip ${isSelected ? 'active' : ''}`}
                          onClick={() => {
                            setLiquidColor(sol.color);
                            setLiquidOpacity(sol.opacity);
                          }}
                          title={`${sol.label} (${sol.color})`}
                        >
                          <span className="sol-color-preview" style={{ backgroundColor: sol.color }} />
                          <span className="sol-swatch-name">{sol.label}</span>
                        </button>
                      );
                    })}
                  </div>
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
