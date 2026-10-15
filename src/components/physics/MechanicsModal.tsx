import { useState } from 'react';
import { X, Plus, Weight } from 'lucide-react';
import { insertPhysicsSvg } from './insertPhysicsElement';

interface MechanicsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type MechanicsApparatus =
  | 'block-floor'
  | 'two-blocks'
  | 'inclined-plane'
  | 'pulley-fixed'
  | 'atwood-machine'
  | 'pulley-table'
  | 'spring-horizontal'
  | 'spring-vertical'
  | 'pendulum'
  | 'ground-wall';

// SVG drawing helpers
function hatchPattern(id: string, angle = 45) {
  return `
    <pattern id="${id}" width="8" height="8" patternTransform="rotate(${angle})" patternUnits="userSpaceOnUse">
      <line x1="0" y1="0" x2="0" y2="8" stroke="#94a3b8" stroke-width="1.5" />
    </pattern>
  `;
}

function vectorArrow(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  label: string,
  color = '#ef4444',
  labelDx = 0,
  labelDy = 0
) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const headLen = 10;
  const hx1 = x2 - headLen * Math.cos(angle - Math.PI / 6);
  const hy1 = y2 - headLen * Math.sin(angle - Math.PI / 6);
  const hx2 = x2 - headLen * Math.cos(angle + Math.PI / 6);
  const hy2 = y2 - headLen * Math.sin(angle + Math.PI / 6);

  return `
    <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="2.5" stroke-linecap="round"/>
    <polygon points="${x2},${y2} ${hx1},${hy1} ${hx2},${hy2}" fill="${color}"/>
    <text x="${x2 + labelDx}" y="${y2 + labelDy}" fill="${color}" font-size="13" font-weight="bold" font-family="sans-serif">${label}</text>
  `;
}

export function MechanicsModal({ isOpen, onClose }: MechanicsModalProps) {
  const [apparatus, setApparatus] = useState<MechanicsApparatus>('block-floor');
  const [showForces, setShowForces] = useState<boolean>(true);
  const [massLabel, setMassLabel] = useState<string>('m');
  const [inclineAngle, setInclineAngle] = useState<number>(30); // 30, 45, 60

  if (!isOpen) return null;

  const w = 440;
  const h = 340;

  const renderApparatusSvg = (): string => {
    let body = '';
    const defs = hatchPattern('hatch1', 45);

    switch (apparatus) {
      case 'block-floor': {
        const floorY = 240;
        const bx = 170;
        const bw = 100;
        const bh = 80;
        const by = floorY - bh;
        const cx = bx + bw / 2;
        const cy = by + bh / 2;

        body = `
          <!-- Ground line & hatching -->
          <line x1="30" y1="${floorY}" x2="410" y2="${floorY}" stroke="#1e293b" stroke-width="3" stroke-linecap="round"/>
          <rect x="30" y="${floorY}" width="380" height="24" fill="url(#hatch1)"/>

          <!-- Block -->
          <rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="4" fill="#e2e8f0" stroke="#0f172a" stroke-width="3"/>
          <text x="${cx}" y="${cy + 6}" font-size="20" font-weight="bold" text-anchor="middle" fill="#0f172a" font-family="sans-serif">${massLabel}</text>

          <!-- Free-Body Forces -->
          ${
            showForces
              ? `
            ${vectorArrow(cx, cy, cx, cy + 85, 'P', '#ef4444', -18, 14)}
            ${vectorArrow(cx, cy, cx, cy - 85, 'N', '#3b82f6', -18, -8)}
            ${vectorArrow(cx + bw / 2, cy, cx + bw / 2 + 75, cy, 'F', '#10b981', 8, 4)}
            ${vectorArrow(cx - bw / 2, floorY, cx - bw / 2 - 60, floorY, 'Fat', '#f59e0b', -28, -6)}
            <!-- Velocity vector -->
            ${vectorArrow(bx + 15, by - 30, bx + 70, by - 30, 'v', '#8b5cf6', 6, 4)}
          `
              : ''
          }
        `;
        break;
      }

      case 'two-blocks': {
        const floorY = 240;
        body = `
          <!-- Ground line -->
          <line x1="30" y1="${floorY}" x2="410" y2="${floorY}" stroke="#1e293b" stroke-width="3" stroke-linecap="round"/>
          <rect x="30" y="${floorY}" width="380" height="24" fill="url(#hatch1)"/>

          <!-- Block A -->
          <rect x="110" y="160" width="85" height="80" rx="4" fill="#fed7aa" stroke="#c2410c" stroke-width="3"/>
          <text x="152" y="206" font-size="18" font-weight="bold" text-anchor="middle" fill="#9a3412" font-family="sans-serif">A</text>

          <!-- Block B -->
          <rect x="195" y="140" width="110" height="100" rx="4" fill="#bae6fd" stroke="#0369a1" stroke-width="3"/>
          <text x="250" y="196" font-size="20" font-weight="bold" text-anchor="middle" fill="#075985" font-family="sans-serif">B</text>

          <!-- Applied force F -->
          ${vectorArrow(45, 200, 110, 200, 'F', '#10b981', -45, -10)}

          ${
            showForces
              ? `
            <text x="220" y="125" font-size="12" font-family="sans-serif" fill="#64748b" text-anchor="middle">Contato A e B (f_AB = -f_BA)</text>
          `
              : ''
          }
        `;
        break;
      }

      case 'inclined-plane': {
        const rad = (inclineAngle * Math.PI) / 180;
        const rampBaseX = 60;
        const rampBaseY = 270;
        const rampLen = 320;
        const rampEndX = rampBaseX + rampLen * Math.cos(rad);
        const rampEndY = rampBaseY - rampLen * Math.sin(rad);

        // Block on ramp (at middle of ramp)
        const midDist = rampLen * 0.55;
        const midX = rampBaseX + midDist * Math.cos(rad);
        const midY = rampBaseY - midDist * Math.sin(rad);

        body = `
          <!-- Ramp Triangle -->
          <polygon points="${rampBaseX},${rampBaseY} ${rampEndX},${rampBaseY} ${rampEndX},${rampEndY}" fill="#f1f5f9" stroke="#1e293b" stroke-width="3"/>
          <!-- Hatching under base -->
          <rect x="${rampBaseX}" y="${rampBaseY}" width="${rampEndX - rampBaseX}" height="20" fill="url(#hatch1)"/>
          
          <!-- Angle arc and label -->
          <path d="M ${rampEndX - 50} ${rampBaseY} A 50 50 0 0 0 ${rampEndX - 50 * Math.cos(rad)} ${rampBaseY - 50 * Math.sin(rad)}" fill="none" stroke="#64748b" stroke-width="2"/>
          <text x="${rampEndX - 75}" y="${rampBaseY - 12}" font-size="14" font-weight="bold" fill="#0f172a" font-family="sans-serif">${inclineAngle}°</text>

          <!-- Block on slope (rotated) -->
          <g transform="translate(${midX}, ${midY}) rotate(${-inclineAngle})">
            <rect x="-35" y="-55" width="70" height="55" rx="3" fill="#e2e8f0" stroke="#0f172a" stroke-width="2.5"/>
            <text x="0" y="-22" font-size="16" font-weight="bold" text-anchor="middle" fill="#0f172a" font-family="sans-serif">${massLabel}</text>
          </g>

          <!-- Free body forces on incline -->
          ${
            showForces
              ? `
            ${vectorArrow(midX, midY - 25, midX, midY + 60, 'P', '#ef4444', 6, 12)}
            ${vectorArrow(midX, midY - 25, midX - 55 * Math.sin(rad), midY - 25 - 55 * Math.cos(rad), 'N', '#3b82f6', -16, -6)}
            ${vectorArrow(midX, midY - 25, midX - 60 * Math.cos(rad), midY - 25 + 60 * Math.sin(rad), 'Px', '#f59e0b', -24, 12)}
            ${vectorArrow(midX, midY - 25, midX + 50 * Math.cos(rad), midY - 25 - 50 * Math.sin(rad), 'Fat', '#10b981', 8, -6)}
          `
              : ''
          }
        `;
        break;
      }

      case 'pulley-fixed': {
        const cx = 220;
        const cy = 100;
        const r = 36;
        body = `
          <!-- Ceiling -->
          <line x1="120" y1="30" x2="320" y2="30" stroke="#1e293b" stroke-width="3"/>
          <rect x="120" y="14" width="200" height="16" fill="url(#hatch1)"/>

          <!-- Ceiling bracket -->
          <line x1="${cx}" y1="30" x2="${cx}" y2="${cy}" stroke="#64748b" stroke-width="4"/>

          <!-- Pulley wheel -->
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="#cbd5e1" stroke="#1e293b" stroke-width="3"/>
          <circle cx="${cx}" cy="${cy}" r="6" fill="#1e293b"/>

          <!-- Ropes -->
          <!-- Left rope with block -->
          <line x1="${cx - r}" y1="${cy}" x2="${cx - r}" y2="220" stroke="#0f172a" stroke-width="3"/>
          <rect x="${cx - r - 25}" y="220" width="50" height="50" rx="3" fill="#fed7aa" stroke="#c2410c" stroke-width="2.5"/>
          <text x="${cx - r}" y="250" font-size="14" font-weight="bold" text-anchor="middle" fill="#9a3412" font-family="sans-serif">${massLabel}</text>

          <!-- Right rope with pulling force F -->
          <line x1="${cx + r}" y1="${cy}" x2="${cx + r}" y2="240" stroke="#0f172a" stroke-width="3"/>
          ${vectorArrow(cx + r, 240, cx + r, 290, 'F', '#10b981', 8, 4)}

          ${
            showForces
              ? `
            ${vectorArrow(cx - r, 220, cx - r, 165, 'T', '#3b82f6', -16, 0)}
            ${vectorArrow(cx - r, 270, cx - r, 320, 'P', '#ef4444', -16, 4)}
          `
              : ''
          }
        `;
        break;
      }

      case 'atwood-machine': {
        const cx = 220;
        const cy = 90;
        const r = 40;
        body = `
          <!-- Ceiling -->
          <line x1="140" y1="30" x2="300" y2="30" stroke="#1e293b" stroke-width="3"/>
          <rect x="140" y="14" width="160" height="16" fill="url(#hatch1)"/>
          <line x1="${cx}" y1="30" x2="${cx}" y2="${cy}" stroke="#64748b" stroke-width="4"/>

          <!-- Pulley -->
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="#cbd5e1" stroke="#1e293b" stroke-width="3"/>
          <circle cx="${cx}" cy="${cy}" r="6" fill="#1e293b"/>

          <!-- Left mass (m1) -->
          <line x1="${cx - r}" y1="${cy}" x2="${cx - r}" y2="230" stroke="#0f172a" stroke-width="3"/>
          <rect x="${cx - r - 22}" y="230" width="44" height="44" rx="3" fill="#bae6fd" stroke="#0369a1" stroke-width="2.5"/>
          <text x="${cx - r}" y="258" font-size="14" font-weight="bold" text-anchor="middle" fill="#075985" font-family="sans-serif">m₁</text>

          <!-- Right mass (m2) -->
          <line x1="${cx + r}" y1="${cy}" x2="${cx + r}" y2="180" stroke="#0f172a" stroke-width="3"/>
          <rect x="${cx + r - 30}" y="180" width="60" height="60" rx="3" fill="#fed7aa" stroke="#c2410c" stroke-width="2.5"/>
          <text x="${cx + r}" y="216" font-size="15" font-weight="bold" text-anchor="middle" fill="#9a3412" font-family="sans-serif">m₂</text>

          ${
            showForces
              ? `
            ${vectorArrow(cx - r, 230, cx - r, 180, 'T', '#3b82f6', -16, 0)}
            ${vectorArrow(cx - r, 274, cx - r, 315, 'P₁', '#ef4444', -18, 4)}
            ${vectorArrow(cx + r, 180, cx + r, 130, 'T', '#3b82f6', 8, 0)}
            ${vectorArrow(cx + r, 240, cx + r, 290, 'P₂', '#ef4444', 8, 4)}
            <!-- Acceleration direction -->
            <text x="325" y="210" font-size="13" font-weight="bold" fill="#8b5cf6" font-family="sans-serif">a ↓</text>
          `
              : ''
          }
        `;
        break;
      }

      case 'pulley-table': {
        const tableX = 50;
        const tableY = 160;
        const tableW = 220;
        const px = tableX + tableW;
        const py = tableY;
        const pr = 20;

        body = `
          <!-- Table -->
          <line x1="${tableX}" y1="${tableY}" x2="${tableX + tableW}" y2="${tableY}" stroke="#1e293b" stroke-width="3"/>
          <line x1="${tableX + 20}" y1="${tableY}" x2="${tableX + 20}" y2="300" stroke="#64748b" stroke-width="4"/>
          <line x1="${tableX + tableW - 20}" y1="${tableY}" x2="${tableX + tableW - 20}" y2="300" stroke="#64748b" stroke-width="4"/>

          <!-- Block A on table -->
          <rect x="100" y="${tableY - 50}" width="65" height="50" rx="3" fill="#bae6fd" stroke="#0369a1" stroke-width="2.5"/>
          <text x="132" y="${tableY - 20}" font-size="14" font-weight="bold" text-anchor="middle" fill="#075985" font-family="sans-serif">m_A</text>

          <!-- Corner Pulley -->
          <circle cx="${px}" cy="${py}" r="${pr}" fill="#cbd5e1" stroke="#1e293b" stroke-width="2.5"/>
          <circle cx="${px}" cy="${py}" r="4" fill="#0f172a"/>

          <!-- String from A to Pulley -->
          <line x1="165" y1="${tableY - 25}" x2="${px}" y2="${py - pr}" stroke="#0f172a" stroke-width="2.5"/>
          <!-- String from Pulley to Block B -->
          <line x1="${px + pr}" y1="${py}" x2="${px + pr}" y2="240" stroke="#0f172a" stroke-width="2.5"/>

          <!-- Suspended Block B -->
          <rect x="${px + pr - 20}" y="240" width="40" height="40" rx="3" fill="#fed7aa" stroke="#c2410c" stroke-width="2.5"/>
          <text x="${px + pr}" y="265" font-size="13" font-weight="bold" text-anchor="middle" fill="#9a3412" font-family="sans-serif">m_B</text>

          ${
            showForces
              ? `
            ${vectorArrow(165, tableY - 25, 215, tableY - 25, 'T', '#3b82f6', -10, -8)}
            ${vectorArrow(px + pr, 240, px + pr, 195, 'T', '#3b82f6', 8, 4)}
            ${vectorArrow(px + pr, 280, px + pr, 325, 'P_B', '#ef4444', 8, 4)}
          `
              : ''
          }
        `;
        break;
      }

      case 'spring-horizontal': {
        const floorY = 240;
        const wallX = 60;
        const bw = 80;
        const bh = 65;
        const bx = 240;
        const by = floorY - bh;

        // Coil path
        const coilStart = wallX;
        const coilEnd = bx;
        const coilW = coilEnd - coilStart;
        const numCoils = 7;
        const step = coilW / (numCoils * 2);
        let springD = `M ${coilStart} ${floorY - bh / 2}`;
        for (let i = 0; i < numCoils; i++) {
          springD += ` L ${coilStart + (i * 2 + 1) * step} ${floorY - bh / 2 - 20}`;
          springD += ` L ${coilStart + (i * 2 + 2) * step} ${floorY - bh / 2 + 20}`;
        }
        springD += ` L ${bx} ${floorY - bh / 2}`;

        body = `
          <!-- Wall & Floor -->
          <line x1="${wallX}" y1="80" x2="${wallX}" y2="${floorY}" stroke="#1e293b" stroke-width="3"/>
          <rect x="${wallX - 20}" y="80" width="20" height="${floorY - 80}" fill="url(#hatch1)"/>

          <line x1="${wallX}" y1="${floorY}" x2="410" y2="${floorY}" stroke="#1e293b" stroke-width="3"/>
          <rect x="${wallX}" y="${floorY}" width="350" height="20" fill="url(#hatch1)"/>

          <!-- Spring -->
          <path d="${springD}" fill="none" stroke="#2563eb" stroke-width="3.5" stroke-linejoin="round"/>
          <text x="${(wallX + bx) / 2}" y="${floorY - bh / 2 - 28}" font-size="14" font-weight="bold" fill="#2563eb" text-anchor="middle" font-family="sans-serif">k</text>

          <!-- Block -->
          <rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="4" fill="#e2e8f0" stroke="#0f172a" stroke-width="2.5"/>
          <text x="${bx + bw / 2}" y="${by + bh / 2 + 6}" font-size="18" font-weight="bold" text-anchor="middle" fill="#0f172a" font-family="sans-serif">${massLabel}</text>

          <!-- Equilibrium line & Delta x -->
          <line x1="200" y1="90" x2="200" y2="${floorY}" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="4 4"/>
          <text x="200" y="80" font-size="12" fill="#64748b" text-anchor="middle" font-family="sans-serif">x = 0</text>
          
          <!-- Delta x marker -->
          <line x1="200" y1="${floorY + 28}" x2="${bx}" y2="${floorY + 28}" stroke="#ef4444" stroke-width="2"/>
          <text x="${(200 + bx) / 2}" y="${floorY + 44}" font-size="12" font-weight="bold" fill="#ef4444" text-anchor="middle" font-family="sans-serif">Δx</text>

          ${
            showForces
              ? `
            ${vectorArrow(bx + bw / 2, by + bh / 2, bx + bw / 2 - 65, by + bh / 2, 'Fel', '#ef4444', -28, -6)}
          `
              : ''
          }
        `;
        break;
      }

      case 'spring-vertical': {
        const cx = 220;
        const topY = 50;
        const numCoils = 8;
        const coilH = 150;
        const step = coilH / (numCoils * 2);

        let springD = `M ${cx} ${topY}`;
        for (let i = 0; i < numCoils; i++) {
          springD += ` L ${cx - 18} ${topY + (i * 2 + 1) * step}`;
          springD += ` L ${cx + 18} ${topY + (i * 2 + 2) * step}`;
        }
        springD += ` L ${cx} ${topY + coilH}`;

        const blockY = topY + coilH;
        body = `
          <!-- Ceiling -->
          <line x1="140" y1="${topY}" x2="300" y2="${topY}" stroke="#1e293b" stroke-width="3"/>
          <rect x="140" y="${topY - 16}" width="160" height="16" fill="url(#hatch1)"/>

          <!-- Spring -->
          <path d="${springD}" fill="none" stroke="#2563eb" stroke-width="3.5" stroke-linejoin="round"/>
          <text x="${cx + 30}" y="${topY + coilH / 2}" font-size="14" font-weight="bold" fill="#2563eb" font-family="sans-serif">k</text>

          <!-- Block -->
          <rect x="${cx - 30}" y="${blockY}" width="60" height="50" rx="3" fill="#bae6fd" stroke="#0369a1" stroke-width="2.5"/>
          <text x="${cx}" y="${blockY + 30}" font-size="16" font-weight="bold" text-anchor="middle" fill="#075985" font-family="sans-serif">${massLabel}</text>

          ${
            showForces
              ? `
            ${vectorArrow(cx, blockY, cx, blockY - 60, 'Fel', '#3b82f6', 8, 4)}
            ${vectorArrow(cx, blockY + 50, cx, blockY + 105, 'P', '#ef4444', 8, 4)}
          `
              : ''
          }
        `;
        break;
      }

      case 'pendulum': {
        const topX = 220;
        const topY = 40;
        const angle = (25 * Math.PI) / 180;
        const L = 210;
        const bobX = topX + L * Math.sin(angle);
        const bobY = topY + L * Math.cos(angle);
        const r = 24;

        body = `
          <!-- Ceiling -->
          <line x1="140" y1="${topY}" x2="300" y2="${topY}" stroke="#1e293b" stroke-width="3"/>
          <rect x="140" y="${topY - 16}" width="160" height="16" fill="url(#hatch1)"/>

          <!-- Equilibrium dashed line -->
          <line x1="${topX}" y1="${topY}" x2="${topX}" y2="${topY + L + 10}" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="4 4"/>
          
          <!-- Angle arc -->
          <path d="M ${topX} ${topY + 60} A 60 60 0 0 1 ${topX + 60 * Math.sin(angle)} ${topY + 60 * Math.cos(angle)}" fill="none" stroke="#64748b" stroke-width="2"/>
          <text x="${topX + 12}" y="${topY + 80}" font-size="13" font-weight="bold" fill="#0f172a" font-family="sans-serif">θ</text>

          <!-- String -->
          <line x1="${topX}" y1="${topY}" x2="${bobX}" y2="${bobY}" stroke="#0f172a" stroke-width="2"/>
          <text x="${(topX + bobX) / 2 + 12}" y="${(topY + bobY) / 2}" font-size="13" font-style="italic" fill="#64748b" font-family="sans-serif">L</text>

          <!-- Pendulum Bob -->
          <circle cx="${bobX}" cy="${bobY}" r="${r}" fill="#cbd5e1" stroke="#0f172a" stroke-width="2.5"/>
          <text x="${bobX}" y="${bobY + 5}" font-size="14" font-weight="bold" text-anchor="middle" fill="#0f172a" font-family="sans-serif">${massLabel}</text>

          ${
            showForces
              ? `
            ${vectorArrow(bobX, bobY, bobX - 60 * Math.sin(angle), bobY - 60 * Math.cos(angle), 'T', '#3b82f6', -16, -4)}
            ${vectorArrow(bobX, bobY, bobX, bobY + 60, 'P', '#ef4444', 8, 4)}
            <!-- Velocity vector -->
            ${vectorArrow(bobX, bobY, bobX - 50 * Math.cos(angle), bobY + 50 * Math.sin(angle), 'v', '#10b981', -16, 12)}
          `
              : ''
          }
        `;
        break;
      }

      case 'ground-wall': {
        body = `
          <!-- Wall Left -->
          <line x1="60" y1="40" x2="60" y2="280" stroke="#1e293b" stroke-width="3"/>
          <rect x="40" y="40" width="20" height="240" fill="url(#hatch1)"/>

          <!-- Floor -->
          <line x1="60" y1="280" x2="400" y2="280" stroke="#1e293b" stroke-width="3"/>
          <rect x="60" y="280" width="340" height="24" fill="url(#hatch1)"/>

          <text x="230" y="160" font-size="14" fill="#64748b" text-anchor="middle" font-family="sans-serif">Estrutura de Apoio (Paredes e Solo)</text>
        `;
        break;
      }
    }

    return `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
        <defs>${defs}</defs>
        <rect width="${w}" height="${h}" rx="12" fill="#ffffff" stroke="#e2e8f0" stroke-width="2"/>
        ${body}
      </svg>
    `;
  };

  const handleInsert = () => {
    const svgCode = renderApparatusSvg();
    const dataUri = `data:image/svg+xml;utf8,${encodeURIComponent(svgCode)}`;
    insertPhysicsSvg(dataUri, 380, 290);
    onClose();
  };

  return (
    <div className="chem-modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="chem-modal-container mechanics-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="chem-modal-header">
          <div className="chem-modal-header-title">
            <span className="chem-badge-icon" style={{ backgroundColor: '#e0f2fe', color: '#0284c7' }}>
              <Weight size={18} />
            </span>
            <div>
              <h2>Mecânica, Cinemática & Dinâmica</h2>
              <p>Monte diagramas de blocos, planos inclinados, polias, molas e pêndulos com vetores de força</p>
            </div>
          </div>
          <button type="button" className="chem-modal-close" onClick={onClose} title="Fechar (Esc)">
            <X size={20} />
          </button>
        </div>

        <div className="mechanics-modal-body">
          {/* Left Column: Apparatus Selector & Options */}
          <div className="mechanics-left-col">
            <span className="glassware-group-label">Aparato / Sistema:</span>
            <div className="mechanics-grid-types">
              <button
                type="button"
                className={`apparatus-btn ${apparatus === 'block-floor' ? 'active' : ''}`}
                onClick={() => setApparatus('block-floor')}
              >
                Bloco no Solo
              </button>
              <button
                type="button"
                className={`apparatus-btn ${apparatus === 'two-blocks' ? 'active' : ''}`}
                onClick={() => setApparatus('two-blocks')}
              >
                Dois Blocos
              </button>
              <button
                type="button"
                className={`apparatus-btn ${apparatus === 'inclined-plane' ? 'active' : ''}`}
                onClick={() => setApparatus('inclined-plane')}
              >
                Plano Inclinado
              </button>
              <button
                type="button"
                className={`apparatus-btn ${apparatus === 'pulley-fixed' ? 'active' : ''}`}
                onClick={() => setApparatus('pulley-fixed')}
              >
                Polia Fixa
              </button>
              <button
                type="button"
                className={`apparatus-btn ${apparatus === 'atwood-machine' ? 'active' : ''}`}
                onClick={() => setApparatus('atwood-machine')}
              >
                Máquina de Atwood
              </button>
              <button
                type="button"
                className={`apparatus-btn ${apparatus === 'pulley-table' ? 'active' : ''}`}
                onClick={() => setApparatus('pulley-table')}
              >
                Mesa + Roldana
              </button>
              <button
                type="button"
                className={`apparatus-btn ${apparatus === 'spring-horizontal' ? 'active' : ''}`}
                onClick={() => setApparatus('spring-horizontal')}
              >
                Mola Horizontal
              </button>
              <button
                type="button"
                className={`apparatus-btn ${apparatus === 'spring-vertical' ? 'active' : ''}`}
                onClick={() => setApparatus('spring-vertical')}
              >
                Mola Vertical
              </button>
              <button
                type="button"
                className={`apparatus-btn ${apparatus === 'pendulum' ? 'active' : ''}`}
                onClick={() => setApparatus('pendulum')}
              >
                Pêndulo Simples
              </button>
              <button
                type="button"
                className={`apparatus-btn ${apparatus === 'ground-wall' ? 'active' : ''}`}
                onClick={() => setApparatus('ground-wall')}
              >
                Paredes & Solo
              </button>
            </div>

            {/* Customizer Controls */}
            <div className="mechanics-options-box">
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={showForces}
                  onChange={(e) => setShowForces(e.target.checked)}
                />
                <span>{'Mostrar Vetores de Força (P, N, F)'}</span>
              </label>

              <div className="input-row-mini">
                <span className="mini-label">Rótulo da Massa:</span>
                <input
                  type="text"
                  className="chem-text-input mini"
                  value={massLabel}
                  onChange={(e) => setMassLabel(e.target.value)}
                  style={{ width: '80px' }}
                />
              </div>

              {apparatus === 'inclined-plane' && (
                <div className="input-row-mini">
                  <span className="mini-label">Ângulo do Plano:</span>
                  <div className="incline-angle-buttons">
                    <button
                      type="button"
                      className={`angle-btn ${inclineAngle === 30 ? 'active' : ''}`}
                      onClick={() => setInclineAngle(30)}
                    >
                      30°
                    </button>
                    <button
                      type="button"
                      className={`angle-btn ${inclineAngle === 45 ? 'active' : ''}`}
                      onClick={() => setInclineAngle(45)}
                    >
                      45°
                    </button>
                    <button
                      type="button"
                      className={`angle-btn ${inclineAngle === 60 ? 'active' : ''}`}
                      onClick={() => setInclineAngle(60)}
                    >
                      60°
                    </button>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              className="chem-insert-btn"
              onClick={handleInsert}
              style={{ marginTop: 'auto', width: '100%', justifyContent: 'center' }}
            >
              <Plus size={18} />
              <span>Inserir Aparato no Quadro</span>
            </button>
          </div>

          {/* Right Column: Visualizer Preview */}
          <div className="mechanics-right-col">
            <div
              className="mechanics-svg-preview"
              dangerouslySetInnerHTML={{ __html: renderApparatusSvg() }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
