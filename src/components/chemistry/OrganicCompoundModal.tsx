import { useState, useMemo } from 'react';
import { X, Plus, Atom, Search } from 'lucide-react';
import { insertCompoundSvg } from './insertChemistryElement';

interface OrganicCompoundModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type RenderStyle = 'skeletal' | 'structural' | 'condensed';

interface MoleculePreset {
  name: string;
  iupac: string;
  formula: string;
  molarMass: number;
  family: string;
  condensed: string;
  drawSkeletal: (w: number, h: number) => string;
  drawStructural: (w: number, h: number) => string;
}

// Coordinate helpers for vector SVG rendering
function line(x1: number, y1: number, x2: number, y2: number, sw = 3, stroke = '#0f172a') {
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round"/>`;
}

function doubleLine(x1: number, y1: number, x2: number, y2: number, sw = 2.5, gap = 4) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * gap;
  const ny = (dx / len) * gap;
  return `
    <line x1="${x1 + nx}" y1="${y1 + ny}" x2="${x2 + nx}" y2="${y2 + ny}" stroke="#0f172a" stroke-width="${sw}" stroke-linecap="round"/>
    <line x1="${x1 - nx}" y1="${y1 - ny}" x2="${x2 - nx}" y2="${y2 - ny}" stroke="#0f172a" stroke-width="${sw}" stroke-linecap="round"/>
  `;
}

function tripleLine(x1: number, y1: number, x2: number, y2: number, sw = 2, gap = 5) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * gap;
  const ny = (dx / len) * gap;
  return `
    <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#0f172a" stroke-width="${sw}" stroke-linecap="round"/>
    <line x1="${x1 + nx}" y1="${y1 + ny}" x2="${x2 + nx}" y2="${y2 + ny}" stroke="#0f172a" stroke-width="${sw}" stroke-linecap="round"/>
    <line x1="${x1 - nx}" y1="${y1 - ny}" x2="${x2 - nx}" y2="${y2 - ny}" stroke="#0f172a" stroke-width="${sw}" stroke-linecap="round"/>
  `;
}

function atomText(x: number, y: number, text: string, color = '#0f172a', size = 16) {
  return `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-weight="bold" font-family="system-ui, sans-serif" text-anchor="middle" dominant-baseline="central">${text}</text>`;
}

const PRESET_MOLECULES: MoleculePreset[] = [
  // 1. Etano
  {
    name: 'Etano',
    iupac: 'Etano',
    formula: 'C₂H₆',
    molarMass: 30.07,
    family: 'Hidrocarboneto (Alcano)',
    condensed: 'CH₃ - CH₃',
    drawSkeletal: (w, h) => {
      const cx = w / 2;
      const cy = h / 2;
      return line(cx - 50, cy + 25, cx + 50, cy - 25);
    },
    drawStructural: (w, h) => {
      const cx = w / 2;
      const cy = h / 2;
      return `
        ${line(cx - 35, cy, cx + 35, cy)}
        ${line(cx - 35, cy, cx - 35, cy - 45)}${line(cx - 35, cy, cx - 35, cy + 45)}${line(cx - 35, cy, cx - 80, cy)}
        ${line(cx + 35, cy, cx + 35, cy - 45)}${line(cx + 35, cy, cx + 35, cy + 45)}${line(cx + 35, cy, cx + 80, cy)}
        ${atomText(cx - 35, cy, 'C')}
        ${atomText(cx + 35, cy, 'C')}
        ${atomText(cx - 85, cy, 'H')}
        ${atomText(cx - 35, cy - 55, 'H')}
        ${atomText(cx - 35, cy + 55, 'H')}
        ${atomText(cx + 85, cy, 'H')}
        ${atomText(cx + 35, cy - 55, 'H')}
        ${atomText(cx + 35, cy + 55, 'H')}
      `;
    },
  },
  // 2. Eteno
  {
    name: 'Eteno (Etileno)',
    iupac: 'Eteno',
    formula: 'C₂H₄',
    molarMass: 28.05,
    family: 'Hidrocarboneto (Alceno)',
    condensed: 'CH₂ = CH₂',
    drawSkeletal: (w, h) => {
      const cx = w / 2;
      const cy = h / 2;
      return doubleLine(cx - 50, cy, cx + 50, cy);
    },
    drawStructural: (w, h) => {
      const cx = w / 2;
      const cy = h / 2;
      return `
        ${doubleLine(cx - 35, cy, cx + 35, cy)}
        ${line(cx - 35, cy, cx - 75, cy - 35)}
        ${line(cx - 35, cy, cx - 75, cy + 35)}
        ${line(cx + 35, cy, cx + 75, cy - 35)}
        ${line(cx + 35, cy, cx + 75, cy + 35)}
        ${atomText(cx - 35, cy, 'C')}
        ${atomText(cx + 35, cy, 'C')}
        ${atomText(cx - 85, cy - 42, 'H')}
        ${atomText(cx - 85, cy + 42, 'H')}
        ${atomText(cx + 85, cy - 42, 'H')}
        ${atomText(cx + 85, cy + 42, 'H')}
      `;
    },
  },
  // 3. Etino
  {
    name: 'Etino (Acetileno)',
    iupac: 'Etino',
    formula: 'C₂H₂',
    molarMass: 26.04,
    family: 'Hidrocarboneto (Alcino)',
    condensed: 'CH ≡ CH',
    drawSkeletal: (w, h) => {
      const cx = w / 2;
      const cy = h / 2;
      return tripleLine(cx - 50, cy, cx + 50, cy);
    },
    drawStructural: (w, h) => {
      const cx = w / 2;
      const cy = h / 2;
      return `
        ${tripleLine(cx - 30, cy, cx + 30, cy)}
        ${line(cx - 30, cy, cx - 75, cy)}
        ${line(cx + 30, cy, cx + 75, cy)}
        ${atomText(cx - 30, cy, 'C')}
        ${atomText(cx + 30, cy, 'C')}
        ${atomText(cx - 85, cy, 'H')}
        ${atomText(cx + 85, cy, 'H')}
      `;
    },
  },
  // 4. Benzeno
  {
    name: 'Benzeno',
    iupac: 'Benzeno',
    formula: 'C₆H₆',
    molarMass: 78.11,
    family: 'Aromático',
    condensed: 'C₆H₆ (anel com 3 duplas alternadas / ressonância)',
    drawSkeletal: (w, h) => {
      const cx = w / 2;
      const cy = h / 2;
      const r = 55;
      const pts = Array.from({ length: 6 }).map((_, i) => {
        const a = (Math.PI / 3) * i - Math.PI / 6;
        return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
      });
      const lines = pts.map((p, i) => {
        const next = pts[(i + 1) % 6];
        return line(p[0], p[1], next[0], next[1]);
      });
      // Resonance ring inside
      const ring = `<circle cx="${cx}" cy="${cy}" r="${r * 0.6}" fill="none" stroke="#0f172a" stroke-width="2.5"/>`;
      return lines.join('\n') + '\n' + ring;
    },
    drawStructural: (w, h) => {
      const cx = w / 2;
      const cy = h / 2;
      const r = 50;
      const hr = 85;
      const pts = Array.from({ length: 6 }).map((_, i) => {
        const a = (Math.PI / 3) * i - Math.PI / 6;
        return {
          cx: cx + r * Math.cos(a),
          cy: cy + r * Math.sin(a),
          hx: cx + hr * Math.cos(a),
          hy: cy + hr * Math.sin(a),
        };
      });
      const bLines: string[] = [];
      pts.forEach((p, i) => {
        const next = pts[(i + 1) % 6];
        if (i % 2 === 0) {
          bLines.push(doubleLine(p.cx, p.cy, next.cx, next.cy));
        } else {
          bLines.push(line(p.cx, p.cy, next.cx, next.cy));
        }
        bLines.push(line(p.cx, p.cy, p.hx, p.hy));
      });
      const atoms = pts.map((p) => `${atomText(p.cx, p.cy, 'C')}${atomText(p.hx, p.hy, 'H')}`);
      return bLines.join('\n') + '\n' + atoms.join('\n');
    },
  },
  // 5. Etanol
  {
    name: 'Etanol (Álcool Etílico)',
    iupac: 'Etanol',
    formula: 'C₂H₆O',
    molarMass: 46.07,
    family: 'Álcool',
    condensed: 'CH₃ - CH₂ - OH',
    drawSkeletal: (w, h) => {
      const cx = w / 2 - 20;
      const cy = h / 2;
      return `
        ${line(cx - 50, cy + 25, cx, cy - 10)}
        ${line(cx, cy - 10, cx + 50, cy + 25)}
        ${line(cx + 50, cy + 25, cx + 80, cy + 5)}
        ${atomText(cx + 100, cy - 2, 'OH', '#dc2626')}
      `;
    },
    drawStructural: (w, h) => {
      const cx = w / 2 - 25;
      const cy = h / 2;
      return `
        ${line(cx - 40, cy, cx + 20, cy)}
        ${line(cx + 20, cy, cx + 75, cy)}
        ${line(cx - 40, cy, cx - 40, cy - 40)}${line(cx - 40, cy, cx - 40, cy + 40)}${line(cx - 40, cy, cx - 80, cy)}
        ${line(cx + 20, cy, cx + 20, cy - 40)}${line(cx + 20, cy, cx + 20, cy + 40)}
        ${line(cx + 95, cy, cx + 125, cy)}
        ${atomText(cx - 40, cy, 'C')}
        ${atomText(cx + 20, cy, 'C')}
        ${atomText(cx + 85, cy, 'O', '#dc2626')}
        ${atomText(cx + 135, cy, 'H')}
        ${atomText(cx - 88, cy, 'H')}
        ${atomText(cx - 40, cy - 50, 'H')}${atomText(cx - 40, cy + 50, 'H')}
        ${atomText(cx + 20, cy - 50, 'H')}${atomText(cx + 20, cy + 50, 'H')}
      `;
    },
  },
  // 6. Propanona (Acetona)
  {
    name: 'Propanona (Acetona)',
    iupac: 'Propan-2-ona',
    formula: 'C₃H₆O',
    molarMass: 58.08,
    family: 'Cetona',
    condensed: 'CH₃ - CO - CH₃',
    drawSkeletal: (w, h) => {
      const cx = w / 2;
      const cy = h / 2 + 10;
      return `
        ${line(cx - 60, cy + 25, cx, cy - 15)}
        ${line(cx, cy - 15, cx + 60, cy + 25)}
        ${doubleLine(cx, cy - 15, cx, cy - 65)}
        ${atomText(cx, cy - 80, 'O', '#dc2626')}
      `;
    },
    drawStructural: (w, h) => {
      const cx = w / 2;
      const cy = h / 2 + 15;
      return `
        ${line(cx - 50, cy, cx, cy)}
        ${line(cx, cy, cx + 50, cy)}
        ${doubleLine(cx, cy, cx, cy - 45)}
        ${line(cx - 50, cy, cx - 85, cy)}
        ${line(cx - 50, cy, cx - 50, cy - 40)}${line(cx - 50, cy, cx - 50, cy + 40)}
        ${line(cx + 50, cy, cx + 85, cy)}
        ${line(cx + 50, cy, cx + 50, cy - 40)}${line(cx + 50, cy, cx + 50, cy + 40)}
        ${atomText(cx - 50, cy, 'C')}
        ${atomText(cx, cy, 'C')}
        ${atomText(cx + 50, cy, 'C')}
        ${atomText(cx, cy - 60, 'O', '#dc2626')}
        ${atomText(cx - 95, cy, 'H')}
        ${atomText(cx - 50, cy - 50, 'H')}${atomText(cx - 50, cy + 50, 'H')}
        ${atomText(cx + 95, cy, 'H')}
        ${atomText(cx + 50, cy - 50, 'H')}${atomText(cx + 50, cy + 50, 'H')}
      `;
    },
  },
  // 7. Ácido Acético
  {
    name: 'Ácido Acético (Vinagre)',
    iupac: 'Ácido Etanoico',
    formula: 'C₂H₄O₂',
    molarMass: 60.05,
    family: 'Ácido Carboxílico',
    condensed: 'CH₃ - COOH',
    drawSkeletal: (w, h) => {
      const cx = w / 2 - 20;
      const cy = h / 2 + 10;
      return `
        ${line(cx - 55, cy + 20, cx, cy - 15)}
        ${doubleLine(cx, cy - 15, cx, cy - 65)}
        ${line(cx, cy - 15, cx + 45, cy + 12)}
        ${atomText(cx, cy - 80, 'O', '#dc2626')}
        ${atomText(cx + 65, cy + 18, 'OH', '#dc2626')}
      `;
    },
    drawStructural: (w, h) => {
      const cx = w / 2 - 25;
      const cy = h / 2 + 15;
      return `
        ${line(cx - 45, cy, cx + 25, cy)}
        ${doubleLine(cx + 25, cy, cx + 25, cy - 45)}
        ${line(cx + 25, cy, cx + 70, cy)}
        ${line(cx + 90, cy, cx + 120, cy)}
        ${line(cx - 45, cy, cx - 80, cy)}
        ${line(cx - 45, cy, cx - 45, cy - 40)}${line(cx - 45, cy, cx - 45, cy + 40)}
        ${atomText(cx - 45, cy, 'C')}
        ${atomText(cx + 25, cy, 'C')}
        ${atomText(cx + 25, cy - 60, 'O', '#dc2626')}
        ${atomText(cx + 80, cy, 'O', '#dc2626')}
        ${atomText(cx + 130, cy, 'H')}
        ${atomText(cx - 90, cy, 'H')}
        ${atomText(cx - 45, cy - 50, 'H')}${atomText(cx - 45, cy + 50, 'H')}
      `;
    },
  },
  // 8. Metilamina
  {
    name: 'Metilamina',
    iupac: 'Metanamina',
    formula: 'CH₅N',
    molarMass: 31.06,
    family: 'Amina',
    condensed: 'CH₃ - NH₂',
    drawSkeletal: (w, h) => {
      const cx = w / 2;
      const cy = h / 2;
      return `
        ${line(cx - 50, cy + 20, cx + 15, cy - 15)}
        ${atomText(cx + 45, cy - 20, 'NH₂', '#2563eb')}
      `;
    },
    drawStructural: (w, h) => {
      const cx = w / 2 - 20;
      const cy = h / 2;
      return `
        ${line(cx - 35, cy, cx + 35, cy)}
        ${line(cx - 35, cy, cx - 75, cy)}
        ${line(cx - 35, cy, cx - 35, cy - 40)}${line(cx - 35, cy, cx - 35, cy + 40)}
        ${line(cx + 50, cy, cx + 80, cy - 30)}
        ${line(cx + 50, cy, cx + 80, cy + 30)}
        ${atomText(cx - 35, cy, 'C')}
        ${atomText(cx + 40, cy, 'N', '#2563eb')}
        ${atomText(cx - 85, cy, 'H')}
        ${atomText(cx - 35, cy - 50, 'H')}${atomText(cx - 35, cy + 50, 'H')}
        ${atomText(cx + 90, cy - 35, 'H')}${atomText(cx + 90, cy + 35, 'H')}
      `;
    },
  },
  // 9. Aspirina
  {
    name: 'Ácido Acetilsalicílico (Aspirina)',
    iupac: 'Ácido 2-acetoxibenzoico',
    formula: 'C₉H₈O₄',
    molarMass: 180.16,
    family: 'Éster & Ácido Carboxílico',
    condensed: 'C₆H₄(COOH)(OCOCH₃)',
    drawSkeletal: (w, h) => {
      const cx = w / 2 - 40;
      const cy = h / 2 + 10;
      const r = 45;
      const pts = Array.from({ length: 6 }).map((_, i) => {
        const a = (Math.PI / 3) * i - Math.PI / 6;
        return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
      });
      const lines = pts.map((p, i) => {
        const next = pts[(i + 1) % 6];
        return line(p[0], p[1], next[0], next[1]);
      });
      const ring = `<circle cx="${cx}" cy="${cy}" r="${r * 0.6}" fill="none" stroke="#0f172a" stroke-width="2.5"/>`;

      // COOH branch on carbon 1
      const c1 = pts[0];
      const cooh = `
        ${line(c1[0], c1[1], c1[0] + 35, c1[1] - 25)}
        ${doubleLine(c1[0] + 35, c1[1] - 25, c1[0] + 35, c1[1] - 65)}
        ${line(c1[0] + 35, c1[1] - 25, c1[0] + 70, c1[1] - 10)}
        ${atomText(c1[0] + 35, c1[1] - 78, 'O', '#dc2626')}
        ${atomText(c1[0] + 90, c1[1] - 8, 'OH', '#dc2626')}
      `;

      // OCOCH3 branch on carbon 2
      const c2 = pts[1];
      const ester = `
        ${line(c2[0], c2[1], c2[0] + 35, c2[1] + 20)}
        ${atomText(c2[0] + 45, c2[1] + 25, 'O', '#dc2626')}
        ${line(c2[0] + 55, c2[1] + 25, c2[0] + 85, c2[1] + 10)}
        ${doubleLine(c2[0] + 85, c2[1] + 10, c2[0] + 85, c2[1] - 25)}
        ${line(c2[0] + 85, c2[1] + 10, c2[0] + 115, c2[1] + 25)}
        ${atomText(c2[0] + 85, c2[1] - 38, 'O', '#dc2626')}
      `;
      return lines.join('\n') + '\n' + ring + '\n' + cooh + '\n' + ester;
    },
    drawStructural: (w, h) => {
      // Return skeletal fallback if structural is too complex
      const cx = w / 2;
      const cy = h / 2;
      return `<text x="${cx}" y="${cy}" text-anchor="middle" font-size="14" fill="#64748b">Estrutura complexa: recomendada visualização em linha (bastão)</text>`;
    },
  },
];

export function OrganicCompoundModal({ isOpen, onClose }: OrganicCompoundModalProps) {
  const [selectedIdx, setSelectedIdx] = useState<number>(3); // Benzeno default
  const [renderStyle, setRenderStyle] = useState<RenderStyle>('skeletal');
  const [search, setSearch] = useState('');

  const currentMolecule = PRESET_MOLECULES[selectedIdx] ?? PRESET_MOLECULES[0];

  const filteredMolecules = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return PRESET_MOLECULES;
    return PRESET_MOLECULES.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.iupac.toLowerCase().includes(q) ||
        m.family.toLowerCase().includes(q) ||
        m.formula.toLowerCase().includes(q)
    );
  }, [search]);

  if (!isOpen) return null;

  const w = 480;
  const h = 340;

  // Generate complete SVG code
  const svgBody =
    renderStyle === 'skeletal'
      ? currentMolecule.drawSkeletal(w, h)
      : renderStyle === 'structural'
      ? currentMolecule.drawStructural(w, h)
      : `<text x="${w / 2}" y="${h / 2}" font-size="22" font-weight="bold" font-family="monospace" text-anchor="middle" fill="#0f172a">${currentMolecule.condensed}</text>`;

  const fullSvg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
      <rect width="${w}" height="${h}" rx="12" fill="#ffffff" stroke="#e2e8f0" stroke-width="2"/>
      <text x="24" y="32" font-size="16" font-weight="bold" fill="#0f172a" font-family="sans-serif">${currentMolecule.name} (${currentMolecule.formula})</text>
      <text x="24" y="52" font-size="12" fill="#64748b" font-family="sans-serif">${currentMolecule.family} · ${currentMolecule.molarMass.toFixed(2)} g/mol</text>
      ${svgBody}
    </svg>
  `;

  const handleInsert = () => {
    const dataUri = `data:image/svg+xml;utf8,${encodeURIComponent(fullSvg)}`;
    insertCompoundSvg(dataUri, 380, 270);
    onClose();
  };

  return (
    <div className="chem-modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="chem-modal-container organic-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="chem-modal-header">
          <div className="chem-modal-header-title">
            <span className="chem-badge-icon" style={{ backgroundColor: '#fef3c7', color: '#d97706' }}>
              <Atom size={18} />
            </span>
            <div>
              <h2>Renderizador de Compostos & Química Orgânica</h2>
              <p>Visualize estruturas em bastão (skeletal), plana e condensada de moléculas e funções orgânicas</p>
            </div>
          </div>
          <button type="button" className="chem-modal-close" onClick={onClose} title="Fechar (Esc)">
            <X size={20} />
          </button>
        </div>

        <div className="organic-modal-body">
          {/* Left Column: Preset Selector & Search */}
          <div className="organic-left-col">
            <div className="chem-search-wrap">
              <Search size={16} className="chem-search-icon" />
              <input
                type="text"
                placeholder="Buscar composto ou função..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="chem-search-input"
              />
            </div>

            <div className="organic-presets-list">
              {filteredMolecules.map((mol) => {
                const originalIndex = PRESET_MOLECULES.indexOf(mol);
                const isSelected = selectedIdx === originalIndex;
                return (
                  <button
                    key={mol.name}
                    type="button"
                    className={`organic-preset-card ${isSelected ? 'active' : ''}`}
                    onClick={() => setSelectedIdx(originalIndex)}
                  >
                    <div className="preset-card-top">
                      <strong className="preset-name">{mol.name}</strong>
                      <span className="preset-formula">{mol.formula}</span>
                    </div>
                    <span className="preset-family">{mol.family}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Interactive Molecule Viewer & Controls */}
          <div className="organic-right-col">
            {/* View Mode Tabs */}
            <div className="organic-tabs-bar">
              <span className="organic-tabs-label">Representação:</span>
              <button
                type="button"
                className={`chem-pill-btn ${renderStyle === 'skeletal' ? 'active' : ''}`}
                onClick={() => setRenderStyle('skeletal')}
              >
                Fórmula de Linha (Bastão)
              </button>
              <button
                type="button"
                className={`chem-pill-btn ${renderStyle === 'structural' ? 'active' : ''}`}
                onClick={() => setRenderStyle('structural')}
              >
                Estrutural Plana (Lewis)
              </button>
              <button
                type="button"
                className={`chem-pill-btn ${renderStyle === 'condensed' ? 'active' : ''}`}
                onClick={() => setRenderStyle('condensed')}
              >
                Condensada
              </button>
            </div>

            {/* SVG Canvas Preview */}
            <div className="organic-preview-canvas">
              <div
                className="organic-svg-wrap"
                dangerouslySetInnerHTML={{ __html: fullSvg }}
              />
            </div>

            {/* Molecule Info Footer */}
            <div className="organic-details-card">
              <div className="details-grid">
                <div>
                  <span className="details-label">Nome IUPAC:</span>
                  <strong>{currentMolecule.iupac}</strong>
                </div>
                <div>
                  <span className="details-label">Fórmula Molecular:</span>
                  <strong>{currentMolecule.formula}</strong>
                </div>
                <div>
                  <span className="details-label">Massa Molar:</span>
                  <strong>{currentMolecule.molarMass.toFixed(2)} g/mol</strong>
                </div>
                <div>
                  <span className="details-label">Função Orgânica:</span>
                  <strong>{currentMolecule.family}</strong>
                </div>
              </div>

              <button
                type="button"
                className="chem-insert-btn"
                onClick={handleInsert}
                title="Inserir estrutura no quadro"
              >
                <Plus size={18} />
                <span>Inserir Molécula no Quadro</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
