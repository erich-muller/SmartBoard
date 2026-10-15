import { useState } from 'react';
import { X, Plus, Waves } from 'lucide-react';
import { insertPhysicsSvg } from './insertPhysicsElement';

interface WavesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type WaveType =
  | 'sine-wave'
  | 'standing-h1'
  | 'standing-h2'
  | 'standing-h3'
  | 'interference-constructive'
  | 'interference-destructive'
  | 'sound-longitudinal';

export function WavesModal({ isOpen, onClose }: WavesModalProps) {
  const [waveType, setWaveType] = useState<WaveType>('sine-wave');
  const [amplitude, setAmplitude] = useState<number>(45);

  if (!isOpen) return null;

  const w = 460;
  const h = 340;
  const cy = 170;

  const renderWaveSvg = (): string => {
    let body = '';

    switch (waveType) {
      case 'sine-wave': {
        const numPeriods = 2;
        const totalW = 360;
        const startX = 50;
        const wavelength = totalW / numPeriods;

        // Generate sine path
        let d = `M ${startX} ${cy}`;
        const steps = 180;
        for (let i = 0; i <= steps; i++) {
          const x = startX + (i / steps) * totalW;
          const theta = (i / steps) * numPeriods * 2 * Math.PI;
          const y = cy - amplitude * Math.sin(theta);
          d += ` L ${x} ${y}`;
        }

        body = `
          <!-- Center Equilibrium Axis -->
          <line x1="30" y1="${cy}" x2="430" y2="${cy}" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="4 4"/>

          <!-- Wave Curve -->
          <path d="${d}" fill="none" stroke="#2563eb" stroke-width="3" stroke-linecap="round"/>

          <!-- Amplitude Markings -->
          <line x1="${startX + wavelength * 0.25}" y1="${cy}" x2="${startX + wavelength * 0.25}" y2="${cy - amplitude}" stroke="#ef4444" stroke-width="2"/>
          <text x="${startX + wavelength * 0.25 + 8}" y="${cy - amplitude / 2 + 4}" font-size="13" font-weight="bold" fill="#ef4444" font-family="sans-serif">A (Amplitude)</text>

          <!-- Crest & Trough text -->
          <text x="${startX + wavelength * 0.25}" y="${cy - amplitude - 12}" font-size="12" font-weight="bold" fill="#2563eb" text-anchor="middle" font-family="sans-serif">Crista</text>
          <text x="${startX + wavelength * 0.75}" y="${cy + amplitude + 22}" font-size="12" font-weight="bold" fill="#2563eb" text-anchor="middle" font-family="sans-serif">Vale</text>

          <!-- Wavelength Lambda mark between two crests -->
          <line x1="${startX + wavelength * 0.25}" y1="${cy - amplitude - 24}" x2="${startX + wavelength * 1.25}" y2="${cy - amplitude - 24}" stroke="#16a34a" stroke-width="2"/>
          <line x1="${startX + wavelength * 0.25}" y1="${cy - amplitude - 30}" x2="${startX + wavelength * 0.25}" y2="${cy - amplitude - 18}" stroke="#16a34a" stroke-width="2"/>
          <line x1="${startX + wavelength * 1.25}" y1="${cy - amplitude - 30}" x2="${startX + wavelength * 1.25}" y2="${cy - amplitude - 18}" stroke="#16a34a" stroke-width="2"/>
          <text x="${startX + wavelength * 0.75}" y="${cy - amplitude - 32}" font-size="13" font-weight="bold" fill="#16a34a" text-anchor="middle" font-family="sans-serif">λ (Comprimento de onda)</text>

          <text x="230" y="320" font-size="12" fill="#64748b" text-anchor="middle" font-family="sans-serif">Equação Fundamental: v = λ · f | Período: T = 1 / f</text>
        `;
        break;
      }

      case 'standing-h1': {
        const startX = 60;
        const endX = 400;
        const L = endX - startX;

        let d1 = `M ${startX} ${cy}`;
        let d2 = `M ${startX} ${cy}`;
        for (let i = 0; i <= 100; i++) {
          const x = startX + (i / 100) * L;
          const theta = (i / 100) * Math.PI;
          d1 += ` L ${x} ${cy - amplitude * Math.sin(theta)}`;
          d2 += ` L ${x} ${cy + amplitude * Math.sin(theta)}`;
        }

        body = `
          <!-- End Wall Supports -->
          <line x1="${startX}" y1="${cy - 40}" x2="${startX}" y2="${cy + 40}" stroke="#0f172a" stroke-width="5"/>
          <line x1="${endX}" y1="${cy - 40}" x2="${endX}" y2="${cy + 40}" stroke="#0f172a" stroke-width="5"/>

          <!-- Nodes and Antinodes -->
          <path d="${d1}" fill="none" stroke="#2563eb" stroke-width="3"/>
          <path d="${d2}" fill="none" stroke="#2563eb" stroke-width="2" stroke-dasharray="4 4" opacity="0.6"/>

          <circle cx="${startX}" cy="${cy}" r="5" fill="#ef4444"/>
          <text x="${startX}" y="${cy + 22}" font-size="12" font-weight="bold" fill="#ef4444" text-anchor="middle" font-family="sans-serif">Nó</text>

          <circle cx="${endX}" cy="${cy}" r="5" fill="#ef4444"/>
          <text x="${endX}" y="${cy + 22}" font-size="12" font-weight="bold" fill="#ef4444" text-anchor="middle" font-family="sans-serif">Nó</text>

          <text x="${(startX + endX) / 2}" y="${cy - amplitude - 12}" font-size="12" font-weight="bold" fill="#16a34a" text-anchor="middle" font-family="sans-serif">Ventre (Antinó)</text>

          <text x="230" y="315" font-size="13" font-weight="bold" fill="#0f172a" text-anchor="middle" font-family="sans-serif">1º Harmônico (Fundamental): L = λ / 2 → f₁ = v / (2L)</text>
        `;
        break;
      }

      case 'standing-h2': {
        const startX = 60;
        const endX = 400;
        const L = endX - startX;

        let d1 = `M ${startX} ${cy}`;
        let d2 = `M ${startX} ${cy}`;
        for (let i = 0; i <= 100; i++) {
          const x = startX + (i / 100) * L;
          const theta = (i / 100) * 2 * Math.PI;
          d1 += ` L ${x} ${cy - amplitude * Math.sin(theta)}`;
          d2 += ` L ${x} ${cy + amplitude * Math.sin(theta)}`;
        }

        body = `
          <!-- End Wall Supports -->
          <line x1="${startX}" y1="${cy - 40}" x2="${startX}" y2="${cy + 40}" stroke="#0f172a" stroke-width="5"/>
          <line x1="${endX}" y1="${cy - 40}" x2="${endX}" y2="${cy + 40}" stroke="#0f172a" stroke-width="5"/>

          <path d="${d1}" fill="none" stroke="#2563eb" stroke-width="3"/>
          <path d="${d2}" fill="none" stroke="#2563eb" stroke-width="2" stroke-dasharray="4 4" opacity="0.6"/>

          <!-- Nodes: Start, Middle, End -->
          <circle cx="${startX}" cy="${cy}" r="4" fill="#ef4444"/>
          <circle cx="${(startX + endX) / 2}" cy="${cy}" r="4" fill="#ef4444"/>
          <circle cx="${endX}" cy="${cy}" r="4" fill="#ef4444"/>
          <text x="${(startX + endX) / 2}" y="${cy + 22}" font-size="12" font-weight="bold" fill="#ef4444" text-anchor="middle" font-family="sans-serif">Nó Central</text>

          <text x="230" y="315" font-size="13" font-weight="bold" fill="#0f172a" text-anchor="middle" font-family="sans-serif">2º Harmônico: L = λ → f₂ = 2 · f₁</text>
        `;
        break;
      }

      case 'standing-h3': {
        const startX = 60;
        const endX = 400;
        const L = endX - startX;

        let d1 = `M ${startX} ${cy}`;
        let d2 = `M ${startX} ${cy}`;
        for (let i = 0; i <= 120; i++) {
          const x = startX + (i / 120) * L;
          const theta = (i / 120) * 3 * Math.PI;
          d1 += ` L ${x} ${cy - amplitude * Math.sin(theta)}`;
          d2 += ` L ${x} ${cy + amplitude * Math.sin(theta)}`;
        }

        body = `
          <line x1="${startX}" y1="${cy - 40}" x2="${startX}" y2="${cy + 40}" stroke="#0f172a" stroke-width="5"/>
          <line x1="${endX}" y1="${cy - 40}" x2="${endX}" y2="${cy + 40}" stroke="#0f172a" stroke-width="5"/>

          <path d="${d1}" fill="none" stroke="#2563eb" stroke-width="3"/>
          <path d="${d2}" fill="none" stroke="#2563eb" stroke-width="2" stroke-dasharray="4 4" opacity="0.6"/>

          <text x="230" y="315" font-size="13" font-weight="bold" fill="#0f172a" text-anchor="middle" font-family="sans-serif">3º Harmônico: L = 3λ / 2 → 3 Ventres e 4 Nós</text>
        `;
        break;
      }

      case 'interference-constructive': {
        body = `
          <!-- Wave 1 Pulse -->
          <path d="M 60 110 Q 110 50 160 110" fill="none" stroke="#2563eb" stroke-width="3"/>
          <text x="110" y="130" font-size="12" fill="#2563eb" text-anchor="middle" font-family="sans-serif">Pulso 1 (+A) →</text>

          <text x="230" y="105" font-size="20" font-weight="bold" fill="#64748b" text-anchor="middle" font-family="sans-serif">+</text>

          <!-- Wave 2 Pulse -->
          <path d="M 300 110 Q 350 50 400 110" fill="none" stroke="#2563eb" stroke-width="3"/>
          <text x="350" y="130" font-size="12" fill="#2563eb" text-anchor="middle" font-family="sans-serif">← Pulso 2 (+A)</text>

          <!-- Superposition Result -->
          <line x1="60" y1="230" x2="400" y2="230" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="4 4"/>
          <path d="M 170 230 Q 230 140 290 230" fill="none" stroke="#16a34a" stroke-width="4"/>
          <text x="230" y="130" font-size="14" font-weight="bold" fill="#16a34a" text-anchor="middle" font-family="sans-serif">Superposição Construtiva (Amplitude = 2A)</text>

          <text x="230" y="315" font-size="12" fill="#64748b" text-anchor="middle" font-family="sans-serif">Pulsos em concordância de fase somam suas amplitudes no encontro</text>
        `;
        break;
      }

      case 'interference-destructive': {
        body = `
          <!-- Wave 1 Pulse (Up) -->
          <path d="M 60 110 Q 110 60 160 110" fill="none" stroke="#2563eb" stroke-width="3"/>
          <text x="110" y="135" font-size="12" fill="#2563eb" text-anchor="middle" font-family="sans-serif">Pulso 1 (+A) →</text>

          <text x="230" y="110" font-size="20" font-weight="bold" fill="#64748b" text-anchor="middle" font-family="sans-serif">+</text>

          <!-- Wave 2 Pulse (Down) -->
          <path d="M 300 110 Q 350 160 400 110" fill="none" stroke="#ef4444" stroke-width="3"/>
          <text x="350" y="85" font-size="12" fill="#ef4444" text-anchor="middle" font-family="sans-serif">← Pulso 2 (-A)</text>

          <!-- Flat line at superposition -->
          <line x1="60" y1="230" x2="400" y2="230" stroke="#94a3b8" stroke-width="2"/>
          <circle cx="230" cy="230" r="4" fill="#0f172a"/>
          <text x="230" y="255" font-size="14" font-weight="bold" fill="#0f172a" text-anchor="middle" font-family="sans-serif">Superposição Destrutiva (Amplitude = 0)</text>

          <text x="230" y="315" font-size="12" fill="#64748b" text-anchor="middle" font-family="sans-serif">Pulsos em oposição de fase se anulam momentaneamente no encontro</text>
        `;
        break;
      }

      case 'sound-longitudinal': {
        // Density bars for compression and rarefaction
        body = `
          <text x="230" y="60" font-size="15" font-weight="bold" fill="#0f172a" text-anchor="middle" font-family="sans-serif">Onda Sonora Longitudinal (Pressão no Ar)</text>
          
          <!-- Compressions and Rarefactions -->
          ${Array.from({ length: 40 }).map((_, i) => {
            const x = 50 + i * 9;
            // Density sine
            const dens = Math.sin((i / 40) * 4 * Math.PI);
            const opacity = 0.2 + 0.7 * ((dens + 1) / 2);
            return `<line x1="${x}" y1="100" x2="${x}" y2="200" stroke="#2563eb" stroke-width="3" opacity="${opacity}"/>`;
          }).join('\n')}

          <text x="90" y="235" font-size="13" font-weight="bold" fill="#1e40af" text-anchor="middle" font-family="sans-serif">Compressão</text>
          <text x="180" y="235" font-size="13" font-weight="bold" fill="#64748b" text-anchor="middle" font-family="sans-serif">Rarefação</text>
          <text x="270" y="235" font-size="13" font-weight="bold" fill="#1e40af" text-anchor="middle" font-family="sans-serif">Compressão</text>
          <text x="360" y="235" font-size="13" font-weight="bold" fill="#64748b" text-anchor="middle" font-family="sans-serif">Rarefação</text>

          <text x="230" y="315" font-size="12" fill="#64748b" text-anchor="middle" font-family="sans-serif">As partículas oscilam paralelamente à direção de propagação da onda</text>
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
    const svgCode = renderWaveSvg();
    const dataUri = `data:image/svg+xml;utf8,${encodeURIComponent(svgCode)}`;
    insertPhysicsSvg(dataUri, 420, 300);
    onClose();
  };

  return (
    <div className="chem-modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="chem-modal-container waves-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="chem-modal-header">
          <div className="chem-modal-header-title">
            <span className="chem-badge-icon" style={{ backgroundColor: '#eff6ff', color: '#2563eb' }}>
              <Waves size={18} />
            </span>
            <div>
              <h2>Ondulatória, Harmônicos & Acústica</h2>
              <p>Ondas senoidais, cristas, vales, harmônicos em cordas sonoras e interferência de pulsos</p>
            </div>
          </div>
          <button type="button" className="chem-modal-close" onClick={onClose} title="Fechar (Esc)">
            <X size={20} />
          </button>
        </div>

        <div className="mechanics-modal-body">
          {/* Left Column: Wave Types */}
          <div className="mechanics-left-col">
            <span className="glassware-group-label">Fenômeno Ondulatório:</span>
            <div className="mechanics-grid-types">
              <button
                type="button"
                className={`apparatus-btn ${waveType === 'sine-wave' ? 'active' : ''}`}
                onClick={() => setWaveType('sine-wave')}
              >
                Onda Senoidal
              </button>
              <button
                type="button"
                className={`apparatus-btn ${waveType === 'standing-h1' ? 'active' : ''}`}
                onClick={() => setWaveType('standing-h1')}
              >
                1º Harmônico
              </button>
              <button
                type="button"
                className={`apparatus-btn ${waveType === 'standing-h2' ? 'active' : ''}`}
                onClick={() => setWaveType('standing-h2')}
              >
                2º Harmônico
              </button>
              <button
                type="button"
                className={`apparatus-btn ${waveType === 'standing-h3' ? 'active' : ''}`}
                onClick={() => setWaveType('standing-h3')}
              >
                3º Harmônico
              </button>
              <button
                type="button"
                className={`apparatus-btn ${waveType === 'interference-constructive' ? 'active' : ''}`}
                onClick={() => setWaveType('interference-constructive')}
              >
                Interferência (+)
              </button>
              <button
                type="button"
                className={`apparatus-btn ${waveType === 'interference-destructive' ? 'active' : ''}`}
                onClick={() => setWaveType('interference-destructive')}
              >
                Interferência (−)
              </button>
              <button
                type="button"
                className={`apparatus-btn ${waveType === 'sound-longitudinal' ? 'active' : ''}`}
                onClick={() => setWaveType('sound-longitudinal')}
              >
                Onda Sonora
              </button>
            </div>

            <div className="mechanics-options-box" style={{ marginTop: '12px' }}>
              <div className="slider-header">
                <span className="glassware-group-label">Amplitude (A):</span>
                <strong>{amplitude} px</strong>
              </div>
              <input
                type="range"
                min="25"
                max="65"
                value={amplitude}
                onChange={(e) => setAmplitude(Number(e.target.value))}
                className="chem-range-slider"
              />
            </div>

            <button
              type="button"
              className="chem-insert-btn"
              onClick={handleInsert}
              style={{ marginTop: 'auto', width: '100%', justifyContent: 'center' }}
            >
              <Plus size={18} />
              <span>Inserir Onda no Quadro</span>
            </button>
          </div>

          {/* Right Column: Visualizer Preview */}
          <div className="mechanics-right-col">
            <div
              className="mechanics-svg-preview"
              dangerouslySetInnerHTML={{ __html: renderWaveSvg() }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
