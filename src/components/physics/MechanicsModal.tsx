import { useState } from 'react';
import { X, Plus, Weight, MoveHorizontal, Anchor, Disc, ArrowUpRight } from 'lucide-react';
import { insertPhysicsSvg } from './insertPhysicsElement';

interface MechanicsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type MechanicsTab = 'ground' | 'pulley' | 'spring' | 'vector';
type SurfaceType = 'floor' | 'ceiling' | 'wall-left' | 'wall-right' | 'incline';
type PulleySupport = 'ceiling' | 'wall' | 'movable';
type RopeEndType = 'none' | 'hook' | 'mass';

export function MechanicsModal({ isOpen, onClose }: MechanicsModalProps) {
  const [tab, setTab] = useState<MechanicsTab>('ground');

  // --- Ground & Surface State ---
  const [surfaceType, setSurfaceType] = useState<SurfaceType>('floor');
  const [surfaceLength, setSurfaceLength] = useState<number>(320);
  const [surfaceInclineAngle, setSurfaceInclineAngle] = useState<number>(30); // 15 to 60 deg
  const hatchDensity = 14; // spacing

  // --- Pulley State ---
  const [pulleyRadius, setPulleyRadius] = useState<number>(36); // 20 to 60
  const [pulleySupport, setPulleySupport] = useState<PulleySupport>('ceiling');
  const [rope1Angle, setRope1Angle] = useState<number>(90); // 0 to 360 deg (90 is straight down)
  const [rope1Length, setRope1Length] = useState<number>(110);
  const [rope1End, setRope1End] = useState<RopeEndType>('mass');
  const [rope1MassLabel, setRope1MassLabel] = useState<string>('m₁');

  const [rope2Angle, setRope2Angle] = useState<number>(0); // 0 is horizontal right
  const [rope2Length, setRope2Length] = useState<number>(110);
  const [rope2End, setRope2End] = useState<RopeEndType>('none');
  const [rope2MassLabel, setRope2MassLabel] = useState<string>('m₂');

  // --- Spring State ---
  const [springRestLength, setSpringRestLength] = useState<number>(150);
  const [springDeltaX, setSpringDeltaX] = useState<number>(25); // -50 (compression) to +70 (stretch)
  const [springCoils, setSpringCoils] = useState<number>(8); // 4 to 14
  const [springOrientation, setSpringOrientation] = useState<'horizontal' | 'vertical'>('horizontal');
  const [springConstantK, setSpringConstantK] = useState<number>(100); // N/m

  // --- Force Vector State ---
  const [vectorMagnitude, setVectorMagnitude] = useState<number>(110);
  const [vectorAngle, setVectorAngle] = useState<number>(0); // 0 right, 90 down, 180 left, 270 up
  const [vectorLabel, setVectorLabel] = useState<string>('F');
  const [vectorColor, setVectorColor] = useState<string>('#ef4444');

  if (!isOpen) return null;

  const w = 460;
  const h = 360;

  // --- SVG Generators for each component ---

  const renderGroundSvg = (): { svg: string; w: number; h: number } => {
    const len = surfaceLength;
    const hatchH = 14;
    const stroke = '#0f172a';
    const hatchStroke = '#94a3b8';
    const count = Math.floor(len / hatchDensity);

    if (surfaceType === 'floor') {
      const svgW = len + 40;
      const svgH = 60;
      const y = 20;
      const hatches = Array.from({ length: count })
        .map((_, i) => {
          const hx = 20 + i * hatchDensity;
          return `<line x1="${hx + 10}" y1="${y}" x2="${hx}" y2="${y + hatchH}" stroke="${hatchStroke}" stroke-width="2"/>`;
        })
        .join('\n');

      const svg = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgW} ${svgH}" width="${svgW}" height="${svgH}">
          <line x1="10" y1="${y}" x2="${len + 30}" y2="${y}" stroke="${stroke}" stroke-width="3.5" stroke-linecap="round"/>
          ${hatches}
        </svg>
      `;
      return { svg, w: svgW, h: svgH };
    }

    if (surfaceType === 'ceiling') {
      const svgW = len + 40;
      const svgH = 60;
      const y = 40;
      const hatches = Array.from({ length: count })
        .map((_, i) => {
          const hx = 20 + i * hatchDensity;
          return `<line x1="${hx}" y1="${y - hatchH}" x2="${hx + 10}" y2="${y}" stroke="${hatchStroke}" stroke-width="2"/>`;
        })
        .join('\n');

      const svg = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgW} ${svgH}" width="${svgW}" height="${svgH}">
          <line x1="10" y1="${y}" x2="${len + 30}" y2="${y}" stroke="${stroke}" stroke-width="3.5" stroke-linecap="round"/>
          ${hatches}
        </svg>
      `;
      return { svg, w: svgW, h: svgH };
    }

    if (surfaceType === 'wall-left' || surfaceType === 'wall-right') {
      const isLeft = surfaceType === 'wall-left';
      const svgW = 60;
      const svgH = len + 40;
      const x = isLeft ? 40 : 20;
      const hatches = Array.from({ length: count })
        .map((_, i) => {
          const hy = 20 + i * hatchDensity;
          const hx1 = isLeft ? x - hatchH : x;
          const hx2 = isLeft ? x : x + hatchH;
          return `<line x1="${hx1}" y1="${hy + 10}" x2="${hx2}" y2="${hy}" stroke="${hatchStroke}" stroke-width="2"/>`;
        })
        .join('\n');

      const svg = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgW} ${svgH}" width="${svgW}" height="${svgH}">
          <line x1="${x}" y1="10" x2="${x}" y2="${len + 30}" stroke="${stroke}" stroke-width="3.5" stroke-linecap="round"/>
          ${hatches}
        </svg>
      `;
      return { svg, w: svgW, h: svgH };
    }

    // Incline Plane / Wedge
    const rad = (surfaceInclineAngle * Math.PI) / 180;
    const baseW = Math.round(len * Math.cos(rad));
    const baseH = Math.round(len * Math.sin(rad));
    const svgW = baseW + 60;
    const svgH = baseH + 60;
    const x0 = 30;
    const y0 = svgH - 30;
    const x1 = x0 + baseW;
    const y1 = y0 - baseH;

    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgW} ${svgH}" width="${svgW}" height="${svgH}">
        <!-- Triangular wedge body -->
        <polygon points="${x0},${y0} ${x1},${y0} ${x1},${y1}" fill="rgba(241, 245, 249, 0.6)" stroke="${stroke}" stroke-width="3.5" stroke-linejoin="round"/>
        <!-- Angle arc -->
        <path d="M ${x0 + 40} ${y0} A 40 40 0 0 0 ${x0 + 40 * Math.cos(rad)} ${y0 - 40 * Math.sin(rad)}" fill="none" stroke="#2563eb" stroke-width="2"/>
        <text x="${x0 + 48}" y="${y0 - 8}" font-size="12" font-weight="bold" fill="#2563eb" font-family="sans-serif">${surfaceInclineAngle}°</text>
        <!-- Ground hatching -->
        ${Array.from({ length: Math.floor(baseW / 14) })
          .map((_, i) => `<line x1="${x0 + i * 14 + 10}" y1="${y0}" x2="${x0 + i * 14}" y2="${y0 + 12}" stroke="${hatchStroke}" stroke-width="2"/>`)
          .join('\n')}
      </svg>
    `;
    return { svg, w: svgW, h: svgH };
  };

  const renderPulleySvg = (): { svg: string; w: number; h: number } => {
    const r = pulleyRadius;
    const pcx = 220;
    const pcy = 160;
    const stroke = '#0f172a';

    // Support drawing
    let supportSvg = '';
    if (pulleySupport === 'ceiling') {
      supportSvg = `
        <line x1="${pcx}" y1="${pcy}" x2="${pcx}" y2="30" stroke="${stroke}" stroke-width="3"/>
        <line x1="${pcx - 30}" y1="30" x2="${pcx + 30}" y2="30" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>
        ${Array.from({ length: 5 })
          .map((_, i) => `<line x1="${pcx - 24 + i * 12}" y1="18" x2="${pcx - 16 + i * 12}" y2="30}" stroke="#94a3b8" stroke-width="2"/>`)
          .join('\n')}
      `;
    } else if (pulleySupport === 'wall') {
      supportSvg = `
        <line x1="${pcx}" y1="${pcy}" x2="40" y2="${pcy}" stroke="${stroke}" stroke-width="3"/>
        <line x1="40" y1="${pcy - 30}" x2="40" y2="${pcy + 30}" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>
        ${Array.from({ length: 5 })
          .map((_, i) => `<line x1="28" y1="${pcy - 24 + i * 12 + 10}" x2="40" y2="${pcy - 24 + i * 12}" stroke="#94a3b8" stroke-width="2"/>`)
          .join('\n')}
      `;
    } else {
      // Movable with bottom load hook
      supportSvg = `
        <path d="M ${pcx} ${pcy} L ${pcx} ${pcy + r + 20} A 8 8 0 1 1 ${pcx - 8} ${pcy + r + 30}" fill="none" stroke="${stroke}" stroke-width="3"/>
      `;
    }

    // Helper for rope endpoint from pulley tangent
    const getRopePath = (angleDeg: number, len: number, isRightSide: boolean) => {
      // Tangent point on circle
      const rad = (angleDeg * Math.PI) / 180;
      // Normal vector from center to tangent contact point
      const normalAngle = isRightSide ? rad + Math.PI / 2 : rad - Math.PI / 2;
      const tx = pcx + r * Math.cos(normalAngle);
      const ty = pcy + r * Math.sin(normalAngle);
      const endX = tx + len * Math.cos(rad);
      const endY = ty + len * Math.sin(rad);
      return { tx, ty, endX, endY };
    };

    const rope1 = getRopePath(rope1Angle, rope1Length, false);
    const rope2 = getRopePath(rope2Angle, rope2Length, true);

    const renderRopeAttachment = (x: number, y: number, type: RopeEndType, label: string) => {
      if (type === 'hook') {
        return `<path d="M ${x} ${y} L ${x} ${y + 12} A 6 6 0 1 1 ${x - 6} ${y + 20}" fill="none" stroke="${stroke}" stroke-width="2.5"/>`;
      }
      if (type === 'mass') {
        const mw = 36;
        const mh = 36;
        return `
          <line x1="${x}" y1="${y}" x2="${x}" y2="${y + 10}" stroke="${stroke}" stroke-width="2"/>
          <rect x="${x - mw / 2}" y="${y + 10}" width="${mw}" height="${mh}" rx="4" fill="#f1f5f9" stroke="${stroke}" stroke-width="2.5"/>
          <text x="${x}" y="${y + 10 + mh / 2 + 5}" font-size="13" font-weight="bold" fill="${stroke}" text-anchor="middle" font-family="sans-serif">${label}</text>
        `;
      }
      // None: just a knot dot
      return `<circle cx="${x}" cy="${y}" r="3" fill="#2563eb"/>`;
    };

    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
        ${supportSvg}

        <!-- Rope 1 -->
        <line x1="${rope1.tx}" y1="${rope1.ty}" x2="${rope1.endX}" y2="${rope1.endY}" stroke="#2563eb" stroke-width="3" stroke-linecap="round"/>
        ${renderRopeAttachment(rope1.endX, rope1.endY, rope1End, rope1MassLabel)}

        <!-- Rope 2 -->
        <line x1="${rope2.tx}" y1="${rope2.ty}" x2="${rope2.endX}" y2="${rope2.endY}" stroke="#2563eb" stroke-width="3" stroke-linecap="round"/>
        ${renderRopeAttachment(rope2.endX, rope2.endY, rope2End, rope2MassLabel)}

        <!-- Pulley Wheel -->
        <circle cx="${pcx}" cy="${pcy}" r="${r}" fill="#ffffff" stroke="${stroke}" stroke-width="3.5"/>
        <circle cx="${pcx}" cy="${pcy}" r="${r - 5}" fill="none" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="3 3"/>
        <circle cx="${pcx}" cy="${pcy}" r="6" fill="#0f172a"/>
        <circle cx="${pcx}" cy="${pcy}" r="2" fill="#ffffff"/>
      </svg>
    `;
    return { svg, w, h };
  };

  const renderSpringSvg = (): { svg: string; w: number; h: number } => {
    const isHoriz = springOrientation === 'horizontal';
    const totalL = Math.max(50, springRestLength + springDeltaX);
    const n = springCoils;
    const coilW = 20; // Amplitude of zigzag
    const stroke = '#0f172a';

    let pts = '';
    const startOffset = 25;
    const endOffset = 25;
    const activeL = totalL - startOffset - endOffset;
    const segL = activeL / (n * 2);

    if (isHoriz) {
      const sy = 80;
      const sx = 30;
      pts = `M ${sx} ${sy} L ${sx + startOffset} ${sy}`;
      for (let i = 0; i < n * 2; i++) {
        const sign = i % 2 === 0 ? -1 : 1;
        const curX = sx + startOffset + (i + 0.5) * segL;
        const curY = sy + sign * coilW;
        pts += ` L ${curX} ${curY}`;
      }
      pts += ` L ${sx + totalL - endOffset} ${sy} L ${sx + totalL} ${sy}`;

      const svgW = totalL + 60;
      const svgH = 160;
      const forceVal = Math.round(springConstantK * Math.abs(springDeltaX) * 0.1); // N
      const deltaText = springDeltaX > 0 ? `+${springDeltaX} px (Tração)` : springDeltaX < 0 ? `${springDeltaX} px (Compressão)` : '0 px (Equilíbrio)';

      const svg = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgW} ${svgH}" width="${svgW}" height="${svgH}">
          <!-- Spring Body -->
          <path d="${pts}" fill="none" stroke="${stroke}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
          
          <!-- Attachment hooks at both ends -->
          <circle cx="${sx}" cy="${sy}" r="4" fill="#ffffff" stroke="${stroke}" stroke-width="2.5"/>
          <circle cx="${sx + totalL}" cy="${sy}" r="4" fill="#ffffff" stroke="${stroke}" stroke-width="2.5"/>

          <!-- Dimension markings -->
          <line x1="${sx}" y1="${sy + 40}" x2="${sx + totalL}" y2="${sy + 40}" stroke="#64748b" stroke-width="1.5"/>
          <line x1="${sx}" y1="${sy + 34}" x2="${sx}" y2="${sy + 46}" stroke="#64748b" stroke-width="1.5"/>
          <line x1="${sx + totalL}" y1="${sy + 34}" x2="${sx + totalL}" y2="${sy + 46}" stroke="#64748b" stroke-width="1.5"/>
          <text x="${sx + totalL / 2}" y="${sy + 55}" font-size="11" font-weight="bold" fill="#64748b" text-anchor="middle" font-family="sans-serif">L = ${totalL} px (${deltaText})</text>
          <text x="${sx + totalL / 2}" y="${sy + 70}" font-size="11" fill="#0284c7" font-weight="bold" text-anchor="middle" font-family="sans-serif">Fel = ${forceVal} N (k = ${springConstantK} N/m)</text>
        </svg>
      `;
      return { svg, w: svgW, h: svgH };
    } else {
      // Vertical spring
      const sx = 80;
      const sy = 30;
      pts = `M ${sx} ${sy} L ${sx} ${sy + startOffset}`;
      for (let i = 0; i < n * 2; i++) {
        const sign = i % 2 === 0 ? -1 : 1;
        const curY = sy + startOffset + (i + 0.5) * segL;
        const curX = sx + sign * coilW;
        pts += ` L ${curX} ${curY}`;
      }
      pts += ` L ${sx} ${sy + totalL - endOffset} L ${sx} ${sy + totalL}`;

      const svgW = 160;
      const svgH = totalL + 60;
      const svg = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgW} ${svgH}" width="${svgW}" height="${svgH}">
          <path d="${pts}" fill="none" stroke="${stroke}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="${sx}" cy="${sy}" r="4" fill="#ffffff" stroke="${stroke}" stroke-width="2.5"/>
          <circle cx="${sx}" cy="${sy + totalL}" r="4" fill="#ffffff" stroke="${stroke}" stroke-width="2.5"/>
          <text x="${sx + 35}" y="${sy + totalL / 2}" font-size="11" font-weight="bold" fill="#64748b" font-family="sans-serif">L = ${totalL} px</text>
        </svg>
      `;
      return { svg, w: svgW, h: svgH };
    }
  };

  const renderVectorSvg = (): { svg: string; w: number; h: number } => {
    const len = vectorMagnitude;
    const rad = (vectorAngle * Math.PI) / 180;
    const svgW = 260;
    const svgH = 260;
    const vcx = svgW / 2;
    const vcy = svgH / 2;
    const x2 = vcx + (len / 2) * Math.cos(rad);
    const y2 = vcy + (len / 2) * Math.sin(rad);
    const x1 = vcx - (len / 2) * Math.cos(rad);
    const y1 = vcy - (len / 2) * Math.sin(rad);

    // Arrowhead
    const headLen = 14;
    const hx1 = x2 - headLen * Math.cos(rad - Math.PI / 6);
    const hy1 = y2 - headLen * Math.sin(rad - Math.PI / 6);
    const hx2 = x2 - headLen * Math.cos(rad + Math.PI / 6);
    const hy2 = y2 - headLen * Math.sin(rad + Math.PI / 6);

    // Label offset
    const normX = -Math.sin(rad) * 16;
    const normY = Math.cos(rad) * 16;

    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgW} ${svgH}" width="${svgW}" height="${svgH}">
        <!-- Vector line -->
        <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${vectorColor}" stroke-width="3.5" stroke-linecap="round"/>
        <!-- Arrowhead -->
        <polygon points="${x2},${y2} ${hx1},${hy1} ${hx2},${hy2}" fill="${vectorColor}"/>
        <!-- Start point anchor -->
        <circle cx="${x1}" cy="${y1}" r="4" fill="${vectorColor}"/>
        <!-- Label with vector arrow -->
        <text x="${(x1 + x2) / 2 + normX}" y="${(y1 + y2) / 2 + normY}" fill="${vectorColor}" font-size="16" font-weight="bold" text-anchor="middle" font-family="sans-serif">${vectorLabel}→</text>
      </svg>
    `;
    return { svg, w: svgW, h: svgH };
  };

  const handleInsert = () => {
    let result: { svg: string; w: number; h: number };
    switch (tab) {
      case 'ground':
        result = renderGroundSvg();
        break;
      case 'pulley':
        result = renderPulleySvg();
        break;
      case 'spring':
        result = renderSpringSvg();
        break;
      case 'vector':
        result = renderVectorSvg();
        break;
    }
    const dataUri = `data:image/svg+xml;utf8,${encodeURIComponent(result.svg)}`;
    insertPhysicsSvg(dataUri, result.w, result.h);
    onClose();
  };

  const getActivePreview = () => {
    switch (tab) {
      case 'ground':
        return renderGroundSvg().svg;
      case 'pulley':
        return renderPulleySvg().svg;
      case 'spring':
        return renderSpringSvg().svg;
      case 'vector':
        return renderVectorSvg().svg;
    }
  };

  return (
    <div className="chem-modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="chem-modal-container mechanics-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="chem-modal-header">
          <div className="chem-modal-header-title">
            <span className="chem-badge-icon" style={{ backgroundColor: '#fef3c7', color: '#d97706' }}>
              <Weight size={18} />
            </span>
            <div>
              <h2>Componentes de Mecânica & Cinemática</h2>
              <p>Crie e configure chão, paredes, polias direcionáveis e molas para compor materiais no quadro</p>
            </div>
          </div>
          <button type="button" className="chem-modal-close" onClick={onClose} title="Fechar (Esc)">
            <X size={20} />
          </button>
        </div>

        {/* Top Component Category Tabs */}
        <div className="chem-controls-bar">
          <div className="chem-viewmode-group" style={{ width: '100%' }}>
            <button
              type="button"
              className={`chem-pill-btn ${tab === 'ground' ? 'active' : ''}`}
              onClick={() => setTab('ground')}
            >
              <MoveHorizontal size={14} /> Chão & Paredes
            </button>
            <button
              type="button"
              className={`chem-pill-btn ${tab === 'pulley' ? 'active' : ''}`}
              onClick={() => setTab('pulley')}
            >
              <Disc size={14} /> Polias / Roldanas
            </button>
            <button
              type="button"
              className={`chem-pill-btn ${tab === 'spring' ? 'active' : ''}`}
              onClick={() => setTab('spring')}
            >
              <Anchor size={14} /> Molas Harmônicas
            </button>
            <button
              type="button"
              className={`chem-pill-btn ${tab === 'vector' ? 'active' : ''}`}
              onClick={() => setTab('vector')}
            >
              <ArrowUpRight size={14} /> Vetores Força / Velocidade
            </button>
          </div>
        </div>

        <div className="glassware-modal-body">
          {/* Controls Column */}
          <div className="glassware-controls-col" style={{ width: '320px', minWidth: '320px' }}>
            {/* 1. Ground & Walls */}
            {tab === 'ground' && (
              <>
                <span className="glassware-group-label">Tipo de Superfície de Apoio:</span>
                <div className="glassware-type-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
                  <button
                    type="button"
                    className={`glassware-type-btn ${surfaceType === 'floor' ? 'active' : ''}`}
                    onClick={() => setSurfaceType('floor')}
                  >
                    Chão Horizontal
                  </button>
                  <button
                    type="button"
                    className={`glassware-type-btn ${surfaceType === 'ceiling' ? 'active' : ''}`}
                    onClick={() => setSurfaceType('ceiling')}
                  >
                    Teto / Apoio Sup.
                  </button>
                  <button
                    type="button"
                    className={`glassware-type-btn ${surfaceType === 'wall-left' ? 'active' : ''}`}
                    onClick={() => setSurfaceType('wall-left')}
                  >
                    Parede Esquerda
                  </button>
                  <button
                    type="button"
                    className={`glassware-type-btn ${surfaceType === 'wall-right' ? 'active' : ''}`}
                    onClick={() => setSurfaceType('wall-right')}
                  >
                    Parede Direita
                  </button>
                  <button
                    type="button"
                    className={`glassware-type-btn ${surfaceType === 'incline' ? 'active' : ''}`}
                    onClick={() => setSurfaceType('incline')}
                    style={{ gridColumn: 'span 2' }}
                  >
                    Plano Inclinado (Rampa)
                  </button>
                </div>

                <div className="glassware-slider-wrap">
                  <div className="slider-header">
                    <span className="glassware-group-label" style={{ margin: 0 }}>Comprimento:</span>
                    <strong>{surfaceLength} px</strong>
                  </div>
                  <input
                    type="range"
                    min="120"
                    max="500"
                    value={surfaceLength}
                    onChange={(e) => setSurfaceLength(Number(e.target.value))}
                    className="chem-range-slider"
                  />
                </div>

                {surfaceType === 'incline' && (
                  <div className="glassware-slider-wrap">
                    <div className="slider-header">
                      <span className="glassware-group-label" style={{ margin: 0 }}>Ângulo de Inclinação:</span>
                      <strong>{surfaceInclineAngle}°</strong>
                    </div>
                    <input
                      type="range"
                      min="15"
                      max="65"
                      step="5"
                      value={surfaceInclineAngle}
                      onChange={(e) => setSurfaceInclineAngle(Number(e.target.value))}
                      className="chem-range-slider"
                    />
                  </div>
                )}
              </>
            )}

            {/* 2. Pulley */}
            {tab === 'pulley' && (
              <>
                <span className="glassware-group-label">Suporte da Roldana:</span>
                <div className="glassware-type-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                  <button
                    type="button"
                    className={`glassware-type-btn ${pulleySupport === 'ceiling' ? 'active' : ''}`}
                    onClick={() => setPulleySupport('ceiling')}
                  >
                    Ao Teto
                  </button>
                  <button
                    type="button"
                    className={`glassware-type-btn ${pulleySupport === 'wall' ? 'active' : ''}`}
                    onClick={() => setPulleySupport('wall')}
                  >
                    À Parede
                  </button>
                  <button
                    type="button"
                    className={`glassware-type-btn ${pulleySupport === 'movable' ? 'active' : ''}`}
                    onClick={() => setPulleySupport('movable')}
                  >
                    Móvel
                  </button>
                </div>

                <div className="glassware-slider-wrap">
                  <div className="slider-header">
                    <span className="glassware-group-label" style={{ margin: 0 }}>Raio da Roldana:</span>
                    <strong>{pulleyRadius} px</strong>
                  </div>
                  <input
                    type="range"
                    min="20"
                    max="55"
                    value={pulleyRadius}
                    onChange={(e) => setPulleyRadius(Number(e.target.value))}
                    className="chem-range-slider"
                  />
                </div>

                <div style={{ padding: '8px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div className="slider-header">
                    <span className="glassware-group-label" style={{ margin: 0, color: '#0284c7' }}>Corda 1 (Esquerda):</span>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <small>Ângulo:</small>
                    <input
                      type="range"
                      min="0"
                      max="180"
                      value={rope1Angle}
                      onChange={(e) => setRope1Angle(Number(e.target.value))}
                      className="chem-range-slider"
                    />
                    <strong style={{ fontSize: '12px', minWidth: '32px' }}>{rope1Angle}°</strong>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <small>Tamanho:</small>
                    <input
                      type="range"
                      min="40"
                      max="180"
                      value={rope1Length}
                      onChange={(e) => setRope1Length(Number(e.target.value))}
                      className="chem-range-slider"
                    />
                    <strong style={{ fontSize: '12px', minWidth: '32px' }}>{rope1Length}px</strong>
                  </div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      type="button"
                      className={`glassware-type-btn ${rope1End === 'none' ? 'active' : ''}`}
                      onClick={() => setRope1End('none')}
                      style={{ padding: '4px', fontSize: '10px' }}
                    >
                      Livre
                    </button>
                    <button
                      type="button"
                      className={`glassware-type-btn ${rope1End === 'hook' ? 'active' : ''}`}
                      onClick={() => setRope1End('hook')}
                      style={{ padding: '4px', fontSize: '10px' }}
                    >
                      Gancho
                    </button>
                    <button
                      type="button"
                      className={`glassware-type-btn ${rope1End === 'mass' ? 'active' : ''}`}
                      onClick={() => setRope1End('mass')}
                      style={{ padding: '4px', fontSize: '10px' }}
                    >
                      Bloco
                    </button>
                  </div>
                  {rope1End === 'mass' && (
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <small>Rótulo:</small>
                      <input
                        type="text"
                        value={rope1MassLabel}
                        onChange={(e) => setRope1MassLabel(e.target.value)}
                        className="chem-hex-input"
                        style={{ width: '60px' }}
                      />
                    </div>
                  )}
                </div>

                <div style={{ padding: '8px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div className="slider-header">
                    <span className="glassware-group-label" style={{ margin: 0, color: '#0284c7' }}>Corda 2 (Direita):</span>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <small>Ângulo:</small>
                    <input
                      type="range"
                      min="0"
                      max="180"
                      value={rope2Angle}
                      onChange={(e) => setRope2Angle(Number(e.target.value))}
                      className="chem-range-slider"
                    />
                    <strong style={{ fontSize: '12px', minWidth: '32px' }}>{rope2Angle}°</strong>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <small>Tamanho:</small>
                    <input
                      type="range"
                      min="40"
                      max="180"
                      value={rope2Length}
                      onChange={(e) => setRope2Length(Number(e.target.value))}
                      className="chem-range-slider"
                    />
                    <strong style={{ fontSize: '12px', minWidth: '32px' }}>{rope2Length}px</strong>
                  </div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      type="button"
                      className={`glassware-type-btn ${rope2End === 'none' ? 'active' : ''}`}
                      onClick={() => setRope2End('none')}
                      style={{ padding: '4px', fontSize: '10px' }}
                    >
                      Livre
                    </button>
                    <button
                      type="button"
                      className={`glassware-type-btn ${rope2End === 'hook' ? 'active' : ''}`}
                      onClick={() => setRope2End('hook')}
                      style={{ padding: '4px', fontSize: '10px' }}
                    >
                      Gancho
                    </button>
                    <button
                      type="button"
                      className={`glassware-type-btn ${rope2End === 'mass' ? 'active' : ''}`}
                      onClick={() => setRope2End('mass')}
                      style={{ padding: '4px', fontSize: '10px' }}
                    >
                      Bloco
                    </button>
                  </div>
                  {rope2End === 'mass' && (
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <small>Rótulo:</small>
                      <input
                        type="text"
                        value={rope2MassLabel}
                        onChange={(e) => setRope2MassLabel(e.target.value)}
                        className="chem-hex-input"
                        style={{ width: '60px' }}
                      />
                    </div>
                  )}
                </div>
              </>
            )}

            {/* 3. Spring */}
            {tab === 'spring' && (
              <>
                <span className="glassware-group-label">Orientação:</span>
                <div className="glassware-type-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
                  <button
                    type="button"
                    className={`glassware-type-btn ${springOrientation === 'horizontal' ? 'active' : ''}`}
                    onClick={() => setSpringOrientation('horizontal')}
                  >
                    Horizontal
                  </button>
                  <button
                    type="button"
                    className={`glassware-type-btn ${springOrientation === 'vertical' ? 'active' : ''}`}
                    onClick={() => setSpringOrientation('vertical')}
                  >
                    Vertical
                  </button>
                </div>

                <div className="glassware-slider-wrap">
                  <div className="slider-header">
                    <span className="glassware-group-label" style={{ margin: 0 }}>Comprimento em Repouso (L₀):</span>
                    <strong>{springRestLength} px</strong>
                  </div>
                  <input
                    type="range"
                    min="80"
                    max="240"
                    value={springRestLength}
                    onChange={(e) => setSpringRestLength(Number(e.target.value))}
                    className="chem-range-slider"
                  />
                </div>

                <div className="glassware-slider-wrap">
                  <div className="slider-header">
                    <span className="glassware-group-label" style={{ margin: 0 }}>Alongamento / Deformação (Δx):</span>
                    <strong style={{ color: springDeltaX > 0 ? '#16a34a' : springDeltaX < 0 ? '#dc2626' : '#64748b' }}>
                      {springDeltaX > 0 ? `+${springDeltaX}` : springDeltaX} px
                    </strong>
                  </div>
                  <input
                    type="range"
                    min="-50"
                    max="70"
                    value={springDeltaX}
                    onChange={(e) => setSpringDeltaX(Number(e.target.value))}
                    className="chem-range-slider"
                  />
                  <div className="slider-quick-buttons">
                    <button type="button" onClick={() => setSpringDeltaX(-40)}>Compressão</button>
                    <button type="button" onClick={() => setSpringDeltaX(0)}>Repouso (0)</button>
                    <button type="button" onClick={() => setSpringDeltaX(40)}>Tração</button>
                  </div>
                </div>

                <div className="glassware-slider-wrap">
                  <div className="slider-header">
                    <span className="glassware-group-label" style={{ margin: 0 }}>Número de Espiras (N):</span>
                    <strong>{springCoils}</strong>
                  </div>
                  <input
                    type="range"
                    min="4"
                    max="14"
                    value={springCoils}
                    onChange={(e) => setSpringCoils(Number(e.target.value))}
                    className="chem-range-slider"
                  />
                </div>

                <div className="glassware-slider-wrap">
                  <div className="slider-header">
                    <span className="glassware-group-label" style={{ margin: 0 }}>Constante Elástica (k):</span>
                    <strong>{springConstantK} N/m</strong>
                  </div>
                  <input
                    type="range"
                    min="20"
                    max="300"
                    step="10"
                    value={springConstantK}
                    onChange={(e) => setSpringConstantK(Number(e.target.value))}
                    className="chem-range-slider"
                  />
                </div>
              </>
            )}

            {/* 4. Force Vectors */}
            {tab === 'vector' && (
              <>
                <span className="glassware-group-label">Rótulo do Vetor:</span>
                <div className="glassware-type-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
                  {['F', 'P', 'N', 'T', 'Fat', 'v', 'a', 'g'].map((lbl) => (
                    <button
                      key={lbl}
                      type="button"
                      className={`glassware-type-btn ${vectorLabel === lbl ? 'active' : ''}`}
                      onClick={() => setVectorLabel(lbl)}
                    >
                      {lbl}→
                    </button>
                  ))}
                </div>

                <div className="glassware-slider-wrap">
                  <div className="slider-header">
                    <span className="glassware-group-label" style={{ margin: 0 }}>Módulo (Comprimento):</span>
                    <strong>{vectorMagnitude} px</strong>
                  </div>
                  <input
                    type="range"
                    min="50"
                    max="200"
                    value={vectorMagnitude}
                    onChange={(e) => setVectorMagnitude(Number(e.target.value))}
                    className="chem-range-slider"
                  />
                </div>

                <div className="glassware-slider-wrap">
                  <div className="slider-header">
                    <span className="glassware-group-label" style={{ margin: 0 }}>Ângulo de Aplicação:</span>
                    <strong>{vectorAngle}°</strong>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="360"
                    step="15"
                    value={vectorAngle}
                    onChange={(e) => setVectorAngle(Number(e.target.value))}
                    className="chem-range-slider"
                  />
                  <div className="slider-quick-buttons">
                    <button type="button" onClick={() => setVectorAngle(0)}>→ Direita</button>
                    <button type="button" onClick={() => setVectorAngle(270)}>↑ Cima</button>
                    <button type="button" onClick={() => setVectorAngle(90)}>↓ Baixo</button>
                    <button type="button" onClick={() => setVectorAngle(180)}>← Esquerda</button>
                  </div>
                </div>

                <span className="glassware-group-label">Cor do Vetor:</span>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#0f172a'].map((col) => (
                    <button
                      key={col}
                      type="button"
                      className="prop-icon-btn"
                      style={{
                        backgroundColor: col,
                        width: '28px',
                        height: '28px',
                        borderRadius: '50%',
                        border: vectorColor === col ? '3px solid #0f172a' : '1px solid rgba(0,0,0,0.2)',
                      }}
                      onClick={() => setVectorColor(col)}
                    />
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
              <span>Inserir Componente no Quadro</span>
            </button>
          </div>

          {/* Right Column: Visualizer Preview */}
          <div className="glassware-preview-col" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div
              className="glassware-svg-container"
              style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', minHeight: '320px' }}
              dangerouslySetInnerHTML={{ __html: getActivePreview() }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
