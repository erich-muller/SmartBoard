import { useState, useMemo } from 'react';
import { X, Sparkles, Plus, Minus, RotateCcw, CheckCircle, ShieldAlert } from 'lucide-react';
import { ELEMENTS, getElementByZ } from './elementsData';
import { insertBohrModelCard } from './insertChemistryElement';

interface AtomModelModalProps {
  isOpen: boolean;
  onClose: () => void;
}

// Shell max capacities
const SHELL_CAPACITIES = [2, 8, 18, 32, 32, 18, 8];
const SHELL_NAMES = ['K', 'L', 'M', 'N', 'O', 'P', 'Q'];

// Common element presets for fast chemistry demonstration
const PRESETS = [
  { label: '¹H (Prótio)', z: 1, n: 0, e: 1 },
  { label: '²H (Deutério)', z: 1, n: 1, e: 1 },
  { label: '⁴He (Hélio)', z: 2, n: 2, e: 2 },
  { label: '⁷Li (Lítio)', z: 3, n: 4, e: 3 },
  { label: '¹²C (Carbono-12)', z: 6, n: 6, e: 6 },
  { label: '¹⁴C (Radiocarbono)', z: 6, n: 8, e: 6 },
  { label: '¹⁴N (Nitrogênio)', z: 7, n: 7, e: 7 },
  { label: '¹⁶O (Oxigênio)', z: 8, n: 8, e: 8 },
  { label: 'Na⁺ (Cátion Sódio)', z: 11, n: 12, e: 10 },
  { label: 'Cl⁻ (Ânion Cloreto)', z: 17, n: 18, e: 18 },
  { label: '⁵⁶Fe (Ferro)', z: 26, n: 30, e: 26 },
  { label: '²³⁸U (Urânio)', z: 92, n: 146, e: 92 },
];

export function AtomModelModal({ isOpen, onClose }: AtomModelModalProps) {
  const [protons, setProtons] = useState<number>(6);
  const [neutrons, setNeutrons] = useState<number>(6);
  const [electrons, setElectrons] = useState<number>(6);

  // Derived properties
  const element = useMemo(() => getElementByZ(protons) ?? ELEMENTS[5], [protons]);
  const massNumber = protons + neutrons;
  const netCharge = protons - electrons;

  // Nuclear stability heuristic:
  // For Z <= 20, stable if N/Z is between ~0.8 and 1.25 (Hydrogen-1 has N=0, exception)
  // For 20 < Z <= 82, stable if N/Z is between ~1.2 and 1.55
  // For Z > 82, all isotopes are radioactive / unstable.
  const stabilityInfo = useMemo(() => {
    if (protons === 1 && neutrons === 0) return { stable: true, desc: 'Isótopo mais abundante do Hidrogênio (prótio), perfeitamente estável.' };
    if (protons === 1 && neutrons === 1) return { stable: true, desc: 'Deutério (hidrogênio pesado), estável.' };
    if (protons === 1 && neutrons === 2) return { stable: false, desc: 'Trítio: instável, emissor beta com meia-vida de 12,3 anos.' };
    if (protons > 82) {
      return { stable: false, desc: `Elementos além do Chumbo (Z > 82) não possuem isótopos estáveis (radioativo).` };
    }
    if (neutrons === 0) {
      return { stable: false, desc: 'Núcleo instável por repulsão coulombiana desmedida (falta de nêutrons).' };
    }

    const ratio = neutrons / protons;
    if (protons <= 20) {
      if (ratio >= 0.85 && ratio <= 1.25) {
        return { stable: true, desc: `Relação N/Z = ${ratio.toFixed(2)}. Núcleo estável (cinturão de estabilidade).` };
      }
      return {
        stable: false,
        desc: ratio < 0.85 ? `Déficit de nêutrons (N/Z = ${ratio.toFixed(2)}): instável.` : `Excesso de nêutrons (N/Z = ${ratio.toFixed(2)}): decaimento β⁻.`,
      };
    } else {
      if (ratio >= 1.2 && ratio <= 1.55) {
        return { stable: true, desc: `Relação N/Z = ${ratio.toFixed(2)}. Núcleo estável para núcleos intermediários.` };
      }
      return {
        stable: false,
        desc: ratio < 1.2 ? `Deficiência de nêutrons (N/Z = ${ratio.toFixed(2)}): instável.` : `Excesso de nêutrons (N/Z = ${ratio.toFixed(2)}): emissor de radiação.`,
      };
    }
  }, [protons, neutrons]);

  // Distribute electrons in shells
  const shells = useMemo(() => {
    let remaining = electrons;
    const res: number[] = [];
    for (let i = 0; i < SHELL_CAPACITIES.length; i++) {
      if (remaining <= 0) break;
      const cap = SHELL_CAPACITIES[i];
      const count = Math.min(remaining, cap);
      res.push(count);
      remaining -= count;
    }
    return res;
  }, [electrons]);

  if (!isOpen) return null;

  // Charge label
  const chargeLabel =
    netCharge === 0
      ? 'Átomo Neutro'
      : netCharge > 0
      ? `Cátion (+${netCharge})`
      : `Ânion (${netCharge})`;

  const chargeColor =
    netCharge === 0 ? '#10b981' : netCharge > 0 ? '#ef4444' : '#3b82f6';

  // Generate SVG string for insertion or download
  const generateSvg = (): string => {
    const size = 400;
    const cx = size / 2;
    const cy = size / 2;
    const maxRadius = 175;
    const shellCount = Math.max(1, shells.length);
    const radiusStep = maxRadius / (shellCount + 1);

    // Shell circles & electrons
    const shellElements: string[] = [];
    shells.forEach((electronCount, sIdx) => {
      const r = (sIdx + 1) * radiusStep + 25;
      shellElements.push(
        `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="4 4" opacity="0.6"/>`
      );
      // Place electrons along the circle
      for (let e = 0; e < electronCount; e++) {
        const angle = (2 * Math.PI * e) / electronCount - Math.PI / 2;
        const ex = cx + r * Math.cos(angle);
        const ey = cy + r * Math.sin(angle);
        shellElements.push(
          `<circle cx="${ex}" cy="${ey}" r="5" fill="#0284c7" stroke="#ffffff" stroke-width="1.5"/>`
        );
      }
    });

    // Nucleus
    const nucleusRadius = 24;
    const nucleus = `
      <circle cx="${cx}" cy="${cy}" r="${nucleusRadius}" fill="#f59e0b" opacity="0.25"/>
      <circle cx="${cx}" cy="${cy}" r="${nucleusRadius * 0.75}" fill="#ef4444"/>
      <text x="${cx}" y="${cy + 4}" text-anchor="middle" fill="#ffffff" font-size="12" font-weight="bold" font-family="sans-serif">${element.symbol}</text>
    `;

    const title = `<text x="20" y="30" fill="#0f172a" font-size="16" font-weight="bold" font-family="sans-serif">${element.name} (${element.symbol})</text>`;
    const sub = `<text x="20" y="50" fill="#64748b" font-size="12" font-family="sans-serif">p⁺: ${protons} | n⁰: ${neutrons} | e⁻: ${electrons} | Carga: ${netCharge >= 0 ? '+' : ''}${netCharge}</text>`;

    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
        <rect width="${size}" height="${size}" rx="16" fill="#f8fafc" stroke="#e2e8f0" stroke-width="2"/>
        ${title}
        ${sub}
        ${shellElements.join('\n')}
        ${nucleus}
      </svg>
    `;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  };

  const handleInsert = () => {
    const svgUri = generateSvg();
    insertBohrModelCard({
      z: protons,
      symbol: element.symbol,
      name: element.name,
      protons,
      neutrons,
      electrons,
      a: massNumber,
      q: netCharge,
      shells,
      isStable: stabilityInfo.stable,
      svgDataUri: svgUri,
    });
    onClose();
  };

  return (
    <div className="chem-modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="chem-modal-container atom-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="chem-modal-header">
          <div className="chem-modal-header-title">
            <span className="chem-badge-icon" style={{ backgroundColor: '#e0f2fe', color: '#0284c7' }}>
              <Sparkles size={18} />
            </span>
            <div>
              <h2>Simulador de Modelos Atômicos (Bohr)</h2>
              <p>Manipule prótons, nêutrons e elétrons para explorar a estrutura atômica, isótopos e íons</p>
            </div>
          </div>
          <button type="button" className="chem-modal-close" onClick={onClose} title="Fechar (Esc)">
            <X size={20} />
          </button>
        </div>

        {/* Quick Presets */}
        <div className="atom-presets-bar">
          <span className="atom-presets-title">Isótopos & Íons Comuns:</span>
          <div className="atom-presets-scroll">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                className="atom-preset-chip"
                onClick={() => {
                  setProtons(p.z);
                  setNeutrons(p.n);
                  setElectrons(p.e);
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Modal Content: Visualizer Left + Controls Right */}
        <div className="atom-modal-body">
          {/* Left Canvas: Rutherford-Bohr Visualizer */}
          <div className="atom-visualizer-card">
            <svg className="atom-svg" viewBox="0 0 440 440">
              <defs>
                <radialGradient id="nucleusGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
                </radialGradient>
                <filter id="electronGlow" x="-50%" y="-50%" width="200%" height="200%">
                  <feDropShadow dx="0" dy="0" stdDeviation="2" floodColor="#0284c7" floodOpacity="0.8" />
                </filter>
              </defs>

              <rect width="440" height="440" rx="16" fill="var(--bg-canvas-subtle, #f8fafc)" />

              {/* Shell Orbit Circles */}
              {shells.map((count, sIdx) => {
                const maxR = 190;
                const shellCount = Math.max(1, shells.length);
                const step = (maxR - 40) / shellCount;
                const r = 40 + (sIdx + 1) * step;
                return (
                  <g key={`shell-${sIdx}`}>
                    {/* Shell orbit line */}
                    <circle
                      cx="220"
                      cy="220"
                      r={r}
                      fill="none"
                      stroke="#94a3b8"
                      strokeWidth="1.5"
                      strokeDasharray="4 4"
                      opacity="0.65"
                    />
                    {/* Shell label pill */}
                    <text
                      x={220 + r + 4}
                      y="223"
                      fill="#64748b"
                      fontSize="10"
                      fontFamily="sans-serif"
                      fontWeight="600"
                    >
                      {SHELL_NAMES[sIdx]} ({count}e⁻)
                    </text>

                    {/* Electrons along the shell orbit */}
                    {Array.from({ length: count }).map((_, eIdx) => {
                      const angle = (2 * Math.PI * eIdx) / count - Math.PI / 2;
                      const ex = 220 + r * Math.cos(angle);
                      const ey = 220 + r * Math.sin(angle);
                      return (
                        <circle
                          key={`e-${sIdx}-${eIdx}`}
                          cx={ex}
                          cy={ey}
                          r="6"
                          fill="#0284c7"
                          stroke="#ffffff"
                          strokeWidth="2"
                          filter="url(#electronGlow)"
                        >
                          <title>Elétron (e⁻) na camada {SHELL_NAMES[sIdx]}</title>
                        </circle>
                      );
                    })}
                  </g>
                );
              })}

              {/* Central Nucleus with Protons and Neutrons */}
              <circle cx="220" cy="220" r="45" fill="url(#nucleusGlow)" />
              <circle cx="220" cy="220" r="32" fill="#ef4444" stroke="#dc2626" strokeWidth="2" opacity="0.9" />

              {/* Nucleus Content Symbol */}
              <text
                x="220"
                y="218"
                textAnchor="middle"
                fill="#ffffff"
                fontSize="18"
                fontWeight="bold"
                fontFamily="sans-serif"
              >
                {element.symbol}
              </text>
              <text
                x="220"
                y="233"
                textAnchor="middle"
                fill="#fee2e2"
                fontSize="10"
                fontFamily="sans-serif"
              >
                Z={protons} · A={massNumber}
              </text>
            </svg>

            {/* Live Isotope Notation Display */}
            <div className="atom-notation-banner">
              <span className="atom-notation-label">Notação Nuclear:</span>
              <div className="atom-notation-formula">
                <span className="atom-sub-sup">
                  <sup className="atom-sup">{massNumber}</sup>
                  <sub className="atom-sub">{protons}</sub>
                </span>
                <span className="atom-notation-sym">{element.symbol}</span>
                {netCharge !== 0 && (
                  <sup className="atom-charge-sup" style={{ color: chargeColor }}>
                    {netCharge > 0 ? (netCharge === 1 ? '+' : `${netCharge}+`) : (netCharge === -1 ? '-' : `${Math.abs(netCharge)}-`)}
                  </sup>
                )}
              </div>
            </div>
          </div>

          {/* Right Controls: Steppers & Properties */}
          <div className="atom-controls-panel">
            {/* Particle Steppers */}
            <div className="atom-steppers-group">
              {/* Protons */}
              <div className="atom-stepper-card proton-card">
                <div className="stepper-header">
                  <span className="particle-badge proton-badge">p⁺</span>
                  <div>
                    <strong>Prótons (Z)</strong>
                    <span className="stepper-hint">Define o elemento químico</span>
                  </div>
                </div>
                <div className="stepper-controls">
                  <button
                    type="button"
                    className="stepper-btn"
                    onClick={() => setProtons((p) => Math.max(1, p - 1))}
                    disabled={protons <= 1}
                  >
                    <Minus size={16} />
                  </button>
                  <span className="stepper-val">{protons}</span>
                  <button
                    type="button"
                    className="stepper-btn"
                    onClick={() => setProtons((p) => Math.min(118, p + 1))}
                    disabled={protons >= 118}
                  >
                    <Plus size={16} />
                  </button>
                </div>
              </div>

              {/* Neutrons */}
              <div className="atom-stepper-card neutron-card">
                <div className="stepper-header">
                  <span className="particle-badge neutron-badge">n⁰</span>
                  <div>
                    <strong>Nêutrons (N)</strong>
                    <span className="stepper-hint">Define o isótopo e estabilidade</span>
                  </div>
                </div>
                <div className="stepper-controls">
                  <button
                    type="button"
                    className="stepper-btn"
                    onClick={() => setNeutrons((n) => Math.max(0, n - 1))}
                    disabled={neutrons <= 0}
                  >
                    <Minus size={16} />
                  </button>
                  <span className="stepper-val">{neutrons}</span>
                  <button
                    type="button"
                    className="stepper-btn"
                    onClick={() => setNeutrons((n) => Math.min(180, n + 1))}
                  >
                    <Plus size={16} />
                  </button>
                </div>
              </div>

              {/* Electrons */}
              <div className="atom-stepper-card electron-card">
                <div className="stepper-header">
                  <span className="particle-badge electron-badge">e⁻</span>
                  <div>
                    <strong>Elétrons (e⁻)</strong>
                    <span className="stepper-hint">Define a carga líquida e íons</span>
                  </div>
                </div>
                <div className="stepper-controls">
                  <button
                    type="button"
                    className="stepper-btn"
                    onClick={() => setElectrons((e) => Math.max(0, e - 1))}
                    disabled={electrons <= 0}
                  >
                    <Minus size={16} />
                  </button>
                  <span className="stepper-val">{electrons}</span>
                  <button
                    type="button"
                    className="stepper-btn"
                    onClick={() => setElectrons((e) => Math.min(118, e + 1))}
                    disabled={electrons >= 118}
                  >
                    <Plus size={16} />
                  </button>
                </div>
              </div>
            </div>

            {/* Chemistry Analysis Cards */}
            <div className="atom-analysis-cards">
              {/* Element & Charge Status */}
              <div className="atom-stat-grid">
                <div className="atom-stat-item">
                  <span className="stat-label">Elemento:</span>
                  <strong className="stat-val">{element.name} ({element.symbol})</strong>
                </div>
                <div className="atom-stat-item">
                  <span className="stat-label">Número de Massa (A):</span>
                  <strong className="stat-val">{massNumber} u</strong>
                </div>
                <div className="atom-stat-item">
                  <span className="stat-label">Estado de Carga:</span>
                  <strong className="stat-val" style={{ color: chargeColor }}>
                    {chargeLabel}
                  </strong>
                </div>
                <div className="atom-stat-item">
                  <span className="stat-label">Elétrons de Valência:</span>
                  <strong className="stat-val">
                    {shells[shells.length - 1] ?? 0} (Camada {SHELL_NAMES[shells.length - 1] ?? 'K'})
                  </strong>
                </div>
              </div>

              {/* Nuclear Stability feedback */}
              <div className={`atom-stability-card ${stabilityInfo.stable ? 'is-stable' : 'is-unstable'}`}>
                <div className="stability-header">
                  {stabilityInfo.stable ? (
                    <>
                      <CheckCircle size={18} className="text-emerald-600" />
                      <strong>Núcleo Estável</strong>
                    </>
                  ) : (
                    <>
                      <ShieldAlert size={18} className="text-rose-600" />
                      <strong>Núcleo Instável (Radioativo)</strong>
                    </>
                  )}
                </div>
                <p className="stability-desc">{stabilityInfo.desc}</p>
              </div>

              {/* Action Buttons */}
              <div className="atom-action-row">
                <button
                  type="button"
                  className="atom-reset-btn"
                  onClick={() => {
                    setProtons(6);
                    setNeutrons(6);
                    setElectrons(6);
                  }}
                  title="Restaurar Carbono Neutro"
                >
                  <RotateCcw size={16} />
                  <span>Resetar</span>
                </button>

                <button
                  type="button"
                  className="chem-insert-btn"
                  onClick={handleInsert}
                  title="Inserir modelo atômico no quadro"
                >
                  <Plus size={18} />
                  <span>Inserir Modelo no Quadro</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
