import { useState } from 'react';
import { X, Plus, Sun } from 'lucide-react';
import { insertPhysicsSvg } from './insertPhysicsElement';

interface OpticsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type OpticsApparatus =
  | 'plane-mirror'
  | 'concave-mirror'
  | 'convex-mirror'
  | 'converging-lens'
  | 'diverging-lens'
  | 'snell-refraction'
  | 'prism-dispersion';

export function OpticsModal({ isOpen, onClose }: OpticsModalProps) {
  const [apparatus, setApparatus] = useState<OpticsApparatus>('concave-mirror');
  const [showRays, setShowRays] = useState<boolean>(true);

  if (!isOpen) return null;

  const w = 460;
  const h = 340;

  const renderOpticsSvg = (): string => {
    let body = '';

    switch (apparatus) {
      case 'plane-mirror': {
        const my = 220;
        body = `
          <!-- Mirror line and rear hatching -->
          <line x1="50" y1="${my}" x2="410" y2="${my}" stroke="#0f172a" stroke-width="4"/>
          <!-- Hatching on bottom of mirror -->
          ${Array.from({ length: 24 })
            .map((_, i) => `<line x1="${60 + i * 14}" y1="${my}" x2="${50 + i * 14}" y2="${my + 12}" stroke="#94a3b8" stroke-width="2"/>`)
            .join('\n')}

          <!-- Normal Line -->
          <line x1="230" y1="50" x2="230" y2="${my}" stroke="#64748b" stroke-width="2" stroke-dasharray="4 4"/>
          <text x="238" y="70" font-size="13" font-weight="bold" fill="#64748b" font-family="sans-serif">Normal (N)</text>

          <!-- Incident Light Ray -->
          <line x1="100" y1="90" x2="230" y2="${my}" stroke="#ea580c" stroke-width="3"/>
          <!-- Incident arrow -->
          <polygon points="165,155 155,145 160,165" fill="#ea580c"/>
          <text x="120" y="145" font-size="13" font-weight="bold" fill="#ea580c" font-family="sans-serif">Raio Incidente</text>

          <!-- Reflected Light Ray -->
          <line x1="230" y1="${my}" x2="360" y2="90" stroke="#ea580c" stroke-width="3"/>
          <polygon points="295,155 300,165 305,145" fill="#ea580c"/>
          <text x="305" y="145" font-size="13" font-weight="bold" fill="#ea580c" font-family="sans-serif">Raio Refletido</text>

          <!-- Angle arcs (i and r) -->
          <path d="M 230 180 A 40 40 0 0 0 200 190" fill="none" stroke="#2563eb" stroke-width="2"/>
          <text x="210" y="175" font-size="13" font-weight="bold" fill="#2563eb" font-family="sans-serif">i</text>

          <path d="M 230 180 A 40 40 0 0 1 260 190" fill="none" stroke="#2563eb" stroke-width="2"/>
          <text x="245" y="175" font-size="13" font-weight="bold" fill="#2563eb" font-family="sans-serif">r</text>

          <text x="230" y="300" font-size="13" font-weight="bold" fill="#0f172a" text-anchor="middle" font-family="sans-serif">1ª e 2ª Lei da Reflexão: i = r (mesmo plano)</text>
        `;
        break;
      }

      case 'concave-mirror': {
        const cy = 170;
        const vx = 380;
        const fx = 280;
        const cx = 180;
        const ox = 120; // Object position

        body = `
          <!-- Principal Axis -->
          <line x1="40" y1="${cy}" x2="420" y2="${cy}" stroke="#64748b" stroke-width="2"/>

          <!-- Concave Mirror Arc -->
          <path d="M 370 70 A 240 240 0 0 0 370 270" fill="none" stroke="#0f172a" stroke-width="5"/>
          <!-- Rear Hatching -->
          ${Array.from({ length: 11 })
            .map((_, i) => `<line x1="373" y1="${75 + i * 18}" x2="385" y2="${70 + i * 18}" stroke="#94a3b8" stroke-width="2"/>`)
            .join('\n')}

          <!-- Points: C, F, V -->
          <circle cx="${cx}" cy="${cy}" r="4" fill="#0f172a"/>
          <text x="${cx}" y="${cy + 22}" font-size="14" font-weight="bold" fill="#0f172a" text-anchor="middle" font-family="sans-serif">C</text>

          <circle cx="${fx}" cy="${cy}" r="4" fill="#0f172a"/>
          <text x="${fx}" y="${cy + 22}" font-size="14" font-weight="bold" fill="#0f172a" text-anchor="middle" font-family="sans-serif">F</text>

          <circle cx="${vx - 10}" cy="${cy}" r="4" fill="#0f172a"/>
          <text x="${vx - 10}" y="${cy + 22}" font-size="14" font-weight="bold" fill="#0f172a" text-anchor="middle" font-family="sans-serif">V</text>

          <!-- Real Object Arrow -->
          <line x1="${ox}" y1="${cy}" x2="${ox}" y2="${cy - 60}" stroke="#16a34a" stroke-width="4"/>
          <polygon points="${ox},${cy - 60} ${ox - 6},${cy - 50} ${ox + 6},${cy - 50}" fill="#16a34a"/>
          <text x="${ox - 10}" y="${cy - 65}" font-size="13" font-weight="bold" fill="#16a34a" font-family="sans-serif">Objeto</text>

          ${
            showRays
              ? `
            <!-- Ray 1: Parallel to axis, reflects through focus F -->
            <line x1="${ox}" y1="${cy - 60}" x2="370" y2="${cy - 60}" stroke="#ea580c" stroke-width="2"/>
            <line x1="370" y1="${cy - 60}" x2="160" y2="${cy + 80}" stroke="#ea580c" stroke-width="2"/>

            <!-- Ray 2: Through center C, reflects back on itself -->
            <line x1="${ox}" y1="${cy - 60}" x2="370" y2="${cy + 130}" stroke="#ea580c" stroke-width="2"/>

            <!-- Real Inverted Image -->
            <line x1="225" y1="${cy}" x2="225" y2="${cy + 36}" stroke="#dc2626" stroke-width="3"/>
            <polygon points="225,${cy + 36} 220,${cy + 26} 230,${cy + 26}" fill="#dc2626"/>
            <text x="232" y="${cy + 40}" font-size="12" font-weight="bold" fill="#dc2626" font-family="sans-serif">Imagem Real</text>
          `
              : ''
          }

          <text x="230" y="320" font-size="12" fill="#64748b" text-anchor="middle" font-family="sans-serif">Espelho Côncavo: Objeto além de C → Imagem real, invertida e menor</text>
        `;
        break;
      }

      case 'convex-mirror': {
        const cy = 170;
        const vx = 240;
        const fx = 320;
        const cx = 400;

        body = `
          <!-- Principal Axis -->
          <line x1="40" y1="${cy}" x2="420" y2="${cy}" stroke="#64748b" stroke-width="2"/>

          <!-- Convex Mirror Arc -->
          <path d="M 230 70 A 240 240 0 0 1 230 270" fill="none" stroke="#0f172a" stroke-width="5"/>
          <!-- Rear Hatching on right side -->
          ${Array.from({ length: 11 })
            .map((_, i) => `<line x1="233" y1="${75 + i * 18}" x2="245" y2="${70 + i * 18}" stroke="#94a3b8" stroke-width="2"/>`)
            .join('\n')}

          <!-- Points: V, F, C -->
          <circle cx="${vx - 10}" cy="${cy}" r="4" fill="#0f172a"/>
          <text x="${vx - 10}" y="${cy + 22}" font-size="14" font-weight="bold" fill="#0f172a" text-anchor="middle" font-family="sans-serif">V</text>

          <circle cx="${fx}" cy="${cy}" r="4" fill="#0f172a"/>
          <text x="${fx}" y="${cy + 22}" font-size="14" font-weight="bold" fill="#0f172a" text-anchor="middle" font-family="sans-serif">F</text>

          <circle cx="${cx}" cy="${cy}" r="4" fill="#0f172a"/>
          <text x="${cx}" y="${cy + 22}" font-size="14" font-weight="bold" fill="#0f172a" text-anchor="middle" font-family="sans-serif">C</text>

          <!-- Object Arrow on left -->
          <line x1="100" y1="${cy}" x2="100" y2="${cy - 70}" stroke="#16a34a" stroke-width="4"/>
          <polygon points="100,${cy - 70} 94,${cy - 60} 106,${cy - 60}" fill="#16a34a"/>
          <text x="75" y="${cy - 75}" font-size="13" font-weight="bold" fill="#16a34a" font-family="sans-serif">Objeto</text>

          <!-- Virtual Image -->
          <line x1="270" y1="${cy}" x2="270" y2="${cy - 30}" stroke="#dc2626" stroke-width="3" stroke-dasharray="3 3"/>
          <polygon points="270,${cy - 30} 265,${cy - 22} 275,${cy - 22}" fill="#dc2626"/>
          <text x="280" y="${cy - 32}" font-size="12" font-weight="bold" fill="#dc2626" font-family="sans-serif">Imagem Virtual</text>

          <text x="230" y="320" font-size="12" fill="#64748b" text-anchor="middle" font-family="sans-serif">Espelho Convexo: Imagem sempre virtual, direita e menor (retrovisores)</text>
        `;
        break;
      }

      case 'converging-lens': {
        const cx = 230;
        const cy = 170;
        const f = 90;

        body = `
          <!-- Optical Axis -->
          <line x1="40" y1="${cy}" x2="420" y2="${cy}" stroke="#64748b" stroke-width="2"/>

          <!-- Converging Lens Symbol (Double arrow vertical) -->
          <line x1="${cx}" y1="50" x2="${cx}" y2="290" stroke="#0284c7" stroke-width="4"/>
          <!-- Top Arrow -->
          <polygon points="${cx},50 ${cx - 8},65 ${cx + 8},65" fill="#0284c7"/>
          <!-- Bottom Arrow -->
          <polygon points="${cx},290 ${cx - 8},275 ${cx + 8},275" fill="#0284c7"/>

          <!-- Foci: F, F' -->
          <circle cx="${cx - f}" cy="${cy}" r="4" fill="#0f172a"/>
          <text x="${cx - f}" y="${cy + 22}" font-size="14" font-weight="bold" fill="#0f172a" text-anchor="middle" font-family="sans-serif">F</text>

          <circle cx="${cx + f}" cy="${cy}" r="4" fill="#0f172a"/>
          <text x="${cx + f}" y="${cy + 22}" font-size="14" font-weight="bold" fill="#0f172a" text-anchor="middle" font-family="sans-serif">F'</text>

          <!-- Object -->
          <line x1="${cx - f * 1.6}" y1="${cy}" x2="${cx - f * 1.6}" y2="${cy - 60}" stroke="#16a34a" stroke-width="4"/>
          <polygon points="${cx - f * 1.6},${cy - 60} ${cx - f * 1.6 - 6},${cy - 50} ${cx - f * 1.6 + 6},${cy - 50}" fill="#16a34a"/>

          ${
            showRays
              ? `
            <!-- Parallel ray -> through F' -->
            <line x1="${cx - f * 1.6}" y1="${cy - 60}" x2="${cx}" y2="${cy - 60}" stroke="#ea580c" stroke-width="2"/>
            <line x1="${cx}" y1="${cy - 60}" x2="${cx + f * 2}" y2="${cy + 75}" stroke="#ea580c" stroke-width="2"/>

            <!-- Central ray -> straight through center -->
            <line x1="${cx - f * 1.6}" y1="${cy - 60}" x2="${cx + f * 2}" y2="${cy + 75}" stroke="#ea580c" stroke-width="2"/>

            <!-- Real Inverted Image -->
            <line x1="${cx + f * 1.8}" y1="${cy}" x2="${cx + f * 1.8}" y2="${cy + 68}" stroke="#dc2626" stroke-width="3"/>
            <polygon points="${cx + f * 1.8},${cy + 68} ${cx + f * 1.8 - 6},${cy + 58} ${cx + f * 1.8 + 6},${cy + 58}" fill="#dc2626"/>
            <text x="${cx + f * 1.8 + 8}" y="${cy + 70}" font-size="12" font-weight="bold" fill="#dc2626" font-family="sans-serif">Imagem Real</text>
          `
              : ''
          }

          <text x="230" y="320" font-size="12" fill="#64748b" text-anchor="middle" font-family="sans-serif">Lente Convergente (Biconvexa / Bordas Finas)</text>
        `;
        break;
      }

      case 'diverging-lens': {
        const cx = 230;
        const cy = 170;
        body = `
          <!-- Optical Axis -->
          <line x1="40" y1="${cy}" x2="420" y2="${cy}" stroke="#64748b" stroke-width="2"/>

          <!-- Diverging Lens Symbol (Inverted arrows vertical) -->
          <line x1="${cx}" y1="50" x2="${cx}" y2="290" stroke="#0284c7" stroke-width="4"/>
          <!-- Top Arrow Inverted -->
          <polygon points="${cx},65 ${cx - 8},50 ${cx + 8},50" fill="#0284c7"/>
          <!-- Bottom Arrow Inverted -->
          <polygon points="${cx},275 ${cx - 8},290 ${cx + 8},290" fill="#0284c7"/>

          <circle cx="${cx - 80}" cy="${cy}" r="4" fill="#0f172a"/>
          <text x="${cx - 80}" y="${cy + 22}" font-size="14" font-weight="bold" fill="#0f172a" text-anchor="middle" font-family="sans-serif">F'</text>

          <circle cx="${cx + 80}" cy="${cy}" r="4" fill="#0f172a"/>
          <text x="${cx + 80}" y="${cy + 22}" font-size="14" font-weight="bold" fill="#0f172a" text-anchor="middle" font-family="sans-serif">F</text>

          <text x="230" y="320" font-size="12" fill="#64748b" text-anchor="middle" font-family="sans-serif">Lente Divergente (Bicôncava / Bordas Espessas) → Imagem sempre virtual e menor</text>
        `;
        break;
      }

      case 'snell-refraction': {
        const cy = 170;
        body = `
          <!-- Interface between Medium 1 (air) and Medium 2 (water/glass) -->
          <line x1="40" y1="${cy}" x2="420" y2="${cy}" stroke="#1e293b" stroke-width="3"/>
          <rect x="40" y="${cy}" width="380" height="120" fill="#e0f2fe" opacity="0.6"/>

          <text x="60" y="${cy - 20}" font-size="13" font-weight="bold" fill="#475569" font-family="sans-serif">Meio 1: Ar (n₁ ≈ 1.0)</text>
          <text x="60" y="${cy + 30}" font-size="13" font-weight="bold" fill="#0369a1" font-family="sans-serif">Meio 2: Água / Vidro (n₂ > n₁)</text>

          <!-- Normal Line -->
          <line x1="230" y1="40" x2="230" y2="290" stroke="#64748b" stroke-width="2" stroke-dasharray="4 4"/>
          <text x="238" y="60" font-size="13" font-weight="bold" fill="#64748b" font-family="sans-serif">Normal</text>

          <!-- Incident Ray (Air) -->
          <line x1="90" y1="60" x2="230" y2="${cy}" stroke="#ea580c" stroke-width="3"/>
          <polygon points="160,115 150,105 155,125" fill="#ea580c"/>

          <!-- Refracted Ray (Water - bends closer to normal) -->
          <line x1="230" y1="${cy}" x2="310" y2="280" stroke="#ea580c" stroke-width="3"/>
          <polygon points="270,225 275,235 280,215" fill="#ea580c"/>

          <!-- Angle Arcs -->
          <text x="200" y="${cy - 25}" font-size="14" font-weight="bold" fill="#2563eb" font-family="sans-serif">θ₁</text>
          <text x="245" y="${cy + 35}" font-size="14" font-weight="bold" fill="#2563eb" font-family="sans-serif">θ₂</text>

          <text x="230" y="320" font-size="13" font-weight="bold" fill="#0f172a" text-anchor="middle" font-family="sans-serif">Lei de Snell-Descartes: n₁ · sen(θ₁) = n₂ · sen(θ₂)</text>
        `;
        break;
      }

      case 'prism-dispersion': {
        const cx = 200;
        const cy = 160;
        body = `
          <!-- Glass Prism Triangle -->
          <polygon points="${cx - 80},${cy + 90} ${cx + 80},${cy + 90} ${cx},${cy - 80}" fill="#f1f5f9" stroke="#0284c7" stroke-width="3"/>

          <!-- Incident White Light Ray -->
          <line x1="40" y1="${cy + 50}" x2="${cx - 40}" y2="${cy + 15}" stroke="#94a3b8" stroke-width="4"/>
          <text x="50" y="${cy + 35}" font-size="13" font-weight="bold" fill="#64748b" font-family="sans-serif">Luz Branca</text>

          <!-- Dispersed Colors Spectrum -->
          <!-- Red (bends least) -->
          <line x1="${cx - 40}" y1="${cy + 15}" x2="${cx + 30}" y2="${cy + 25}" stroke="#ef4444" stroke-width="2"/>
          <line x1="${cx + 30}" y1="${cy + 25}" x2="420" y2="${cy - 10}" stroke="#ef4444" stroke-width="2.5"/>
          <text x="425" y="${cy - 6}" font-size="11" font-weight="bold" fill="#ef4444" font-family="sans-serif">Vermelho</text>

          <!-- Orange -->
          <line x1="${cx + 30}" y1="${cy + 28}" x2="420" y2="${cy + 10}" stroke="#f97316" stroke-width="2"/>

          <!-- Yellow -->
          <line x1="${cx + 30}" y1="${cy + 32}" x2="420" y2="${cy + 30}" stroke="#eab308" stroke-width="2"/>

          <!-- Green -->
          <line x1="${cx + 30}" y1="${cy + 36}" x2="420" y2="${cy + 50}" stroke="#10b981" stroke-width="2"/>

          <!-- Blue -->
          <line x1="${cx + 30}" y1="${cy + 40}" x2="420" y2="${cy + 70}" stroke="#3b82f6" stroke-width="2"/>

          <!-- Violet (bends most) -->
          <line x1="${cx - 40}" y1="${cy + 15}" x2="${cx + 30}" y2="${cy + 44}" stroke="#8b5cf6" stroke-width="2"/>
          <line x1="${cx + 30}" y1="${cy + 44}" x2="420" y2="${cy + 90}" stroke="#8b5cf6" stroke-width="2.5"/>
          <text x="425" y="${cy + 94}" font-size="11" font-weight="bold" fill="#8b5cf6" font-family="sans-serif">Violeta</text>

          <text x="230" y="320" font-size="12" fill="#64748b" text-anchor="middle" font-family="sans-serif">Dispersão Luminosa (Índice de refração depende da frequência)</text>
        `;
        break;
      }
    }

    return `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
        <rect width="${w}" height="${h}" rx="12" fill="#ffffff" stroke="#e2e8f0" stroke-width="2"/>
        ${body}
      </svg>
    `;
  };

  const handleInsert = () => {
    const svgCode = renderOpticsSvg();
    const dataUri = `data:image/svg+xml;utf8,${encodeURIComponent(svgCode)}`;
    insertPhysicsSvg(dataUri, 400, 300);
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
              <h2>Óptica Geométrica & Raios Luminosos</h2>
              <p>Espelhos planos, esféricos, lentes delgadas, refração pela Lei de Snell e prisma de dispersão</p>
            </div>
          </div>
          <button type="button" className="chem-modal-close" onClick={onClose} title="Fechar (Esc)">
            <X size={20} />
          </button>
        </div>

        <div className="mechanics-modal-body">
          {/* Left Column: Optics Systems */}
          <div className="mechanics-left-col">
            <span className="glassware-group-label">Sistema Óptico:</span>
            <div className="mechanics-grid-types">
              <button
                type="button"
                className={`apparatus-btn ${apparatus === 'concave-mirror' ? 'active' : ''}`}
                onClick={() => setApparatus('concave-mirror')}
              >
                Espelho Côncavo
              </button>
              <button
                type="button"
                className={`apparatus-btn ${apparatus === 'convex-mirror' ? 'active' : ''}`}
                onClick={() => setApparatus('convex-mirror')}
              >
                Espelho Convexo
              </button>
              <button
                type="button"
                className={`apparatus-btn ${apparatus === 'plane-mirror' ? 'active' : ''}`}
                onClick={() => setApparatus('plane-mirror')}
              >
                Espelho Plano
              </button>
              <button
                type="button"
                className={`apparatus-btn ${apparatus === 'converging-lens' ? 'active' : ''}`}
                onClick={() => setApparatus('converging-lens')}
              >
                Lente Convergente
              </button>
              <button
                type="button"
                className={`apparatus-btn ${apparatus === 'diverging-lens' ? 'active' : ''}`}
                onClick={() => setApparatus('diverging-lens')}
              >
                Lente Divergente
              </button>
              <button
                type="button"
                className={`apparatus-btn ${apparatus === 'snell-refraction' ? 'active' : ''}`}
                onClick={() => setApparatus('snell-refraction')}
              >
                Refração (Snell)
              </button>
              <button
                type="button"
                className={`apparatus-btn ${apparatus === 'prism-dispersion' ? 'active' : ''}`}
                onClick={() => setApparatus('prism-dispersion')}
              >
                Prisma Óptico
              </button>
            </div>

            <div className="mechanics-options-box" style={{ marginTop: '12px' }}>
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={showRays}
                  onChange={(e) => setShowRays(e.target.checked)}
                />
                <span>Mostrar Raios Notáveis & Imagem</span>
              </label>
            </div>

            <button
              type="button"
              className="chem-insert-btn"
              onClick={handleInsert}
              style={{ marginTop: 'auto', width: '100%', justifyContent: 'center' }}
            >
              <Plus size={18} />
              <span>Inserir Diagrama no Quadro</span>
            </button>
          </div>

          {/* Right Column: Visualizer Preview */}
          <div className="mechanics-right-col">
            <div
              className="mechanics-svg-preview"
              dangerouslySetInnerHTML={{ __html: renderOpticsSvg() }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
