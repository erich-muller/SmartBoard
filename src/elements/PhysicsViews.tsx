import React from 'react';
import type { CircuitElement, OpticElement, MechanicsElement } from '../model/types';
import { useBoard } from '../store/board';
import { bezierNodesToPath } from '../lib/curves';

/* ========================================================================== */
/*                           1. CIRCUIT COMPONENT VIEW                        */
/* ========================================================================== */

export function CircuitView({ el }: { el: CircuitElement }) {
  const { w, h, style, circuitKind, value, closed, lit, fontSize } = el;
  const sw = Math.max(2, style.strokeWidth);
  const color = style.stroke || '#1f2937';
  const cy = h / 2;
  const fSize = fontSize || 13;
  const toggleCircuitState = useBoard((s) => s.toggleCircuitState);

  const commonProps = {
    stroke: color,
    strokeWidth: sw,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };

  const terminalDot = (cx: number, cy: number, key: string) => (
    <circle key={key} cx={cx} cy={cy} r={Math.max(3, sw + 1)} fill={color} stroke="none" />
  );

  const upright = (tx: number, ty: number) =>
    el.rotation ? `rotate(${-el.rotation} ${tx} ${ty})` : undefined;

  let content: React.ReactNode = null;

  switch (circuitKind) {
    case 'wire': {
      if (el.nodes && el.nodes.length >= 2) {
        const d = bezierNodesToPath(el.nodes, false);
        const first = el.nodes[0];
        const last = el.nodes[el.nodes.length - 1];
        content = (
          <>
            <path d={d} {...commonProps} />
            {terminalDot(first.x, first.y, 'w-start')}
            {terminalDot(last.x, last.y, 'w-end')}
          </>
        );
      } else {
        content = (
          <>
            <line x1={0} y1={cy} x2={w} y2={cy} {...commonProps} />
            {terminalDot(0, cy, 't1')}
            {terminalDot(w, cy, 't2')}
          </>
        );
      }
      break;
    }

    case 'resistor': {
      const leadLen = Math.max(14, Math.min(w * 0.2, 40));
      const resW = Math.max(20, w - leadLen * 2);
      const peaks = 6;
      const step = resW / peaks;
      const amp = Math.min(h * 0.38, 20);

      let d = `M 0,${cy} L ${leadLen},${cy}`;
      for (let i = 0; i < peaks; i++) {
        const px = leadLen + step * (i + 0.5);
        const py = i % 2 === 0 ? cy - amp : cy + amp;
        d += ` L ${px},${py}`;
      }
      d += ` L ${leadLen + resW},${cy} L ${w},${cy}`;

      content = (
        <>
          <path d={d} {...commonProps} />
          {terminalDot(0, cy, 't1')}
          {terminalDot(w, cy, 't2')}
          {value && (
            <text
              x={w / 2}
              y={cy - amp - 5}
              textAnchor="middle"
              fill={color}
              fontSize={fSize}
              fontWeight="600"
              fontFamily="system-ui, -apple-system, sans-serif"
              transform={upright(w / 2, cy - amp - 5)}
            >
              {value}
            </text>
          )}
        </>
      );
      break;
    }

    case 'battery': {
      const cx = w / 2;
      const gap = 14;
      const posH = Math.min(h * 0.8, 44);
      const negH = Math.min(h * 0.44, 24);

      content = (
        <>
          {/* Positive lead & plate */}
          <line x1={0} y1={cy} x2={cx - gap / 2} y2={cy} {...commonProps} />
          <line
            x1={cx - gap / 2}
            y1={cy - posH / 2}
            x2={cx - gap / 2}
            y2={cy + posH / 2}
            {...commonProps}
            strokeWidth={sw}
          />
          {/* Negative lead & plate */}
          <line
            x1={cx + gap / 2}
            y1={cy - negH / 2}
            x2={cx + gap / 2}
            y2={cy + negH / 2}
            {...commonProps}
            strokeWidth={sw * 1.8}
          />
          <line x1={cx + gap / 2} y1={cy} x2={w} y2={cy} {...commonProps} />

          {/* Polarity signs */}
          <text
            x={cx - gap / 2}
            y={cy - posH / 2 - 5}
            textAnchor="middle"
            fill="#ef4444"
            fontSize={Math.max(12, fSize)}
            fontWeight="bold"
            transform={upright(cx - gap / 2, cy - posH / 2 - 5)}
          >
            +
          </text>
          <text
            x={cx + gap / 2}
            y={cy - negH / 2 - 5}
            textAnchor="middle"
            fill="#3b82f6"
            fontSize={Math.max(12, fSize)}
            fontWeight="bold"
            transform={upright(cx + gap / 2, cy - negH / 2 - 5)}
          >
            -
          </text>

          {terminalDot(0, cy, 't1')}
          {terminalDot(w, cy, 't2')}

          {value && (
            <text
              x={cx}
              y={cy + Math.max(posH, negH) / 2 + fSize + 2}
              textAnchor="middle"
              fill={color}
              fontSize={fSize}
              fontWeight="600"
              fontFamily="system-ui, -apple-system, sans-serif"
              transform={upright(cx, cy + Math.max(posH, negH) / 2 + fSize + 2)}
            >
              {value}
            </text>
          )}
        </>
      );
      break;
    }

    case 'bulb': {
      const cx = w / 2;
      const r = Math.min(w * 0.25, h * 0.4, 26);
      const isLit = Boolean(lit);

      content = (
        <>
          {/* Glowing aura if lit */}
          {isLit && (
            <>
              <circle cx={cx} cy={cy} r={r * 1.6} fill="rgba(250, 204, 21, 0.25)" stroke="none" />
              {[0, 45, 90, 135, 180, 225, 270, 315].map((angle, idx) => {
                const rad = (angle * Math.PI) / 180;
                const x1 = cx + Math.cos(rad) * (r + 4);
                const y1 = cy + Math.sin(rad) * (r + 4);
                const x2 = cx + Math.cos(rad) * (r + 12);
                const y2 = cy + Math.sin(rad) * (r + 12);
                return (
                  <line
                    key={idx}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke="#f59e0b"
                    strokeWidth={2}
                    strokeLinecap="round"
                  />
                );
              })}
            </>
          )}

          {/* Connection wires */}
          <line x1={0} y1={cy} x2={cx - r} y2={cy} {...commonProps} />
          <line x1={cx + r} y1={cy} x2={w} y2={cy} {...commonProps} />

          {/* Bulb body */}
          <circle
            cx={cx}
            cy={cy}
            r={r}
            {...commonProps}
            fill={isLit ? '#fef08a' : '#ffffff'}
            style={{ cursor: 'pointer' }}
            onClick={(e) => {
              e.stopPropagation();
              toggleCircuitState(el.id);
            }}
          />

          {/* Filament cross */}
          <line
            x1={cx - r * 0.65}
            y1={cy - r * 0.65}
            x2={cx + r * 0.65}
            y2={cy + r * 0.65}
            stroke={isLit ? '#d97706' : color}
            strokeWidth={sw * 0.9}
            strokeLinecap="round"
          />
          <line
            x1={cx - r * 0.65}
            y1={cy + r * 0.65}
            x2={cx + r * 0.65}
            y2={cy - r * 0.65}
            stroke={isLit ? '#d97706' : color}
            strokeWidth={sw * 0.9}
            strokeLinecap="round"
          />

          {terminalDot(0, cy, 't1')}
          {terminalDot(w, cy, 't2')}

          {value && (
            <text
              x={cx}
              y={cy + r + fSize + 3}
              textAnchor="middle"
              fill={color}
              fontSize={fSize}
              fontWeight="600"
              transform={upright(cx, cy + r + fSize + 3)}
            >
              {value}
            </text>
          )}
        </>
      );
      break;
    }

    case 'switch': {
      const isClosed = Boolean(closed);
      const t1x = w * 0.3;
      const t2x = w * 0.7;
      const dotR = 4;

      const bladeEnd = isClosed
        ? { x: t2x, y: cy }
        : { x: t1x + (t2x - t1x) * 0.9, y: cy - (t2x - t1x) * 0.5 };

      content = (
        <>
          <line x1={0} y1={cy} x2={t1x} y2={cy} {...commonProps} />
          <line x1={t2x} y1={cy} x2={w} y2={cy} {...commonProps} />

          <circle cx={t1x} cy={cy} r={dotR} fill="#ffffff" stroke={color} strokeWidth={sw} />
          <circle cx={t2x} cy={cy} r={dotR} fill="#ffffff" stroke={color} strokeWidth={sw} />

          <line
            x1={t1x}
            y1={cy}
            x2={bladeEnd.x}
            y2={bladeEnd.y}
            stroke={isClosed ? '#22c55e' : '#ef4444'}
            strokeWidth={sw * 1.3}
            strokeLinecap="round"
            style={{ cursor: 'pointer', transition: 'all 0.15s ease' }}
            onClick={(e) => {
              e.stopPropagation();
              toggleCircuitState(el.id);
            }}
          />

          <text
            x={w / 2}
            y={cy - 16}
            textAnchor="middle"
            fill={isClosed ? '#16a34a' : '#dc2626'}
            fontSize={fSize}
            fontWeight="bold"
            fontFamily="system-ui, -apple-system, sans-serif"
            transform={upright(w / 2, cy - 16)}
          >
            {isClosed ? 'FECHADA' : 'ABERTA'}
          </text>

          {terminalDot(0, cy, 't1')}
          {terminalDot(w, cy, 't2')}
        </>
      );
      break;
    }

    case 'capacitor': {
      const cx = w / 2;
      const gap = 12;
      const plateH = Math.min(h * 0.75, 40);

      content = (
        <>
          <line x1={0} y1={cy} x2={cx - gap / 2} y2={cy} {...commonProps} />
          <line
            x1={cx - gap / 2}
            y1={cy - plateH / 2}
            x2={cx - gap / 2}
            y2={cy + plateH / 2}
            {...commonProps}
            strokeWidth={sw * 1.4}
          />
          <line
            x1={cx + gap / 2}
            y1={cy - plateH / 2}
            x2={cx + gap / 2}
            y2={cy + plateH / 2}
            {...commonProps}
            strokeWidth={sw * 1.4}
          />
          <line x1={cx + gap / 2} y1={cy} x2={w} y2={cy} {...commonProps} />
          {terminalDot(0, cy, 't1')}
          {terminalDot(w, cy, 't2')}
          {value && (
            <text
              x={cx}
              y={cy - plateH / 2 - 5}
              textAnchor="middle"
              fill={color}
              fontSize={fSize}
              fontWeight="600"
              transform={upright(cx, cy - plateH / 2 - 5)}
            >
              {value}
            </text>
          )}
        </>
      );
      break;
    }

    case 'voltmeter':
    case 'ammeter': {
      const cx = w / 2;
      const r = Math.min(w * 0.25, h * 0.4, 24);
      const isVolt = circuitKind === 'voltmeter';

      content = (
        <>
          <line x1={0} y1={cy} x2={cx - r} y2={cy} {...commonProps} />
          <line x1={cx + r} y1={cy} x2={w} y2={cy} {...commonProps} />
          <circle cx={cx} cy={cy} r={r} {...commonProps} fill="#ffffff" />
          <text
            x={cx}
            y={cy + 5}
            textAnchor="middle"
            fill={isVolt ? '#2563eb' : '#d97706'}
            fontSize={fSize + 4}
            fontWeight="bold"
            fontFamily="system-ui, -apple-system, sans-serif"
            transform={upright(cx, cy + 5)}
          >
            {isVolt ? 'V' : 'A'}
          </text>
          {terminalDot(0, cy, 't1')}
          {terminalDot(w, cy, 't2')}
        </>
      );
      break;
    }
  }

  return (
    <svg className="el-svg" width={w} height={h} overflow="visible">
      {content}
      <rect
        x={0}
        y={0}
        width={w}
        height={h}
        className="hit-painted"
        fill="transparent"
        stroke="transparent"
      />
    </svg>
  );
}

/* ========================================================================== */
/*                           2. OPTIC ELEMENT VIEW                            */
/* ========================================================================== */

export function getOpticFocusX(el: OpticElement): number {
  const cx = el.w / 2;
  const f = Math.max(20, el.focalLength || Math.min(el.w * 0.28, 80));
  if (el.opticKind === 'mirror-concave') {
    const curveAmp = Math.min(el.w * 0.14, 28);
    return cx + curveAmp - f;
  }
  if (el.opticKind === 'mirror-convex') {
    const curveAmp = Math.min(el.w * 0.14, 28);
    return cx - curveAmp + f;
  }
  return cx - f;
}

export function OpticView({ el }: { el: OpticElement }) {
  const { w, h, style, opticKind, focalLength, showAxis = true, showPoints = true, fontSize } = el;
  const sw = Math.max(2, style.strokeWidth);
  const color = style.stroke || '#0284c7';
  const f = Math.max(20, focalLength || Math.min(w * 0.28, 80));
  const cx = w / 2;
  const cy = h / 2;
  const fSize = fontSize || 12;

  const commonProps = {
    stroke: color,
    strokeWidth: sw,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };

  let content: React.ReactNode = null;

  switch (opticKind) {
    case 'mirror-plane': {
      const hatchCount = Math.floor(h / 14);
      const hatchLen = 10;
      const hatches: React.ReactNode[] = [];
      for (let i = 0; i <= hatchCount; i++) {
        const hy = (h / hatchCount) * i;
        hatches.push(
          <line
            key={i}
            x1={cx}
            y1={hy}
            x2={cx + hatchLen}
            y2={hy - hatchLen * 0.8}
            stroke={color}
            strokeWidth={1.5}
            opacity={0.65}
          />
        );
      }

      content = (
        <>
          {showAxis && (
            <line
              x1={0}
              y1={cy}
              x2={w}
              y2={cy}
              stroke="#94a3b8"
              strokeWidth={1.5}
              strokeDasharray="4 4"
            />
          )}
          <line x1={cx} y1={0} x2={cx} y2={h} {...commonProps} strokeWidth={sw + 1} />
          {hatches}
          {showPoints && (
            <text x={cx - 14} y={cy - 6} fill={color} fontSize={fSize} fontWeight="bold">
              V
            </text>
          )}
        </>
      );
      break;
    }

    case 'mirror-concave': {
      const curveAmp = Math.min(w * 0.14, 28);
      const d = `M ${cx},0 Q ${cx + curveAmp * 2},${cy} ${cx},${h}`;

      const hatchCount = Math.floor(h / 14);
      const hatches: React.ReactNode[] = [];
      for (let i = 0; i <= hatchCount; i++) {
        const t = i / hatchCount;
        const arcX = (1 - t) * (1 - t) * cx + 2 * (1 - t) * t * (cx + curveAmp * 2) + t * t * cx;
        const arcY = t * h;
        hatches.push(
          <line
            key={i}
            x1={arcX}
            y1={arcY}
            x2={arcX + 10}
            y2={arcY - 7}
            stroke={color}
            strokeWidth={1.5}
            opacity={0.65}
          />
        );
      }

      content = (
        <>
          {showAxis && (
            <line
              x1={0}
              y1={cy}
              x2={w}
              y2={cy}
              stroke="#94a3b8"
              strokeWidth={1.5}
              strokeDasharray="4 4"
            />
          )}
          <path d={d} {...commonProps} strokeWidth={sw + 1} />
          {hatches}
          {showPoints && (
            <>
              {/* Vertex V */}
              <circle cx={cx + curveAmp} cy={cy} r={3.5} fill={color} />
              <text x={cx + curveAmp + 6} y={cy - 6} fill={color} fontSize={fSize} fontWeight="bold">
                V
              </text>
              {/* Focus F */}
              <circle cx={cx + curveAmp - f} cy={cy} r={4} fill="#ef4444" />
              <text x={cx + curveAmp - f} y={cy + fSize + 5} textAnchor="middle" fill="#ef4444" fontSize={fSize} fontWeight="bold">
                F
              </text>
              {/* Center C */}
              <circle cx={cx + curveAmp - 2 * f} cy={cy} r={4} fill="#2563eb" />
              <text x={cx + curveAmp - 2 * f} y={cy + fSize + 5} textAnchor="middle" fill="#2563eb" fontSize={fSize} fontWeight="bold">
                C
              </text>
            </>
          )}
        </>
      );
      break;
    }

    case 'mirror-convex': {
      const curveAmp = Math.min(w * 0.14, 28);
      const d = `M ${cx},0 Q ${cx - curveAmp * 2},${cy} ${cx},${h}`;

      const hatchCount = Math.floor(h / 14);
      const hatches: React.ReactNode[] = [];
      for (let i = 0; i <= hatchCount; i++) {
        const t = i / hatchCount;
        const arcX = (1 - t) * (1 - t) * cx + 2 * (1 - t) * t * (cx - curveAmp * 2) + t * t * cx;
        const arcY = t * h;
        hatches.push(
          <line
            key={i}
            x1={arcX}
            y1={arcY}
            x2={arcX + 10}
            y2={arcY - 7}
            stroke={color}
            strokeWidth={1.5}
            opacity={0.65}
          />
        );
      }

      content = (
        <>
          {showAxis && (
            <line
              x1={0}
              y1={cy}
              x2={w}
              y2={cy}
              stroke="#94a3b8"
              strokeWidth={1.5}
              strokeDasharray="4 4"
            />
          )}
          <path d={d} {...commonProps} strokeWidth={sw + 1} />
          {hatches}
          {showPoints && (
            <>
              {/* Vertex V */}
              <circle cx={cx - curveAmp} cy={cy} r={3.5} fill={color} />
              <text x={cx - curveAmp - 14} y={cy - 6} fill={color} fontSize={fSize} fontWeight="bold">
                V
              </text>
              {/* Virtual Focus F' */}
              <circle cx={cx - curveAmp + f} cy={cy} r={4} fill="#ef4444" />
              <text x={cx - curveAmp + f} y={cy + fSize + 5} textAnchor="middle" fill="#ef4444" fontSize={fSize} fontWeight="bold">
                F'
              </text>
              {/* Center C' */}
              <circle cx={cx - curveAmp + 2 * f} cy={cy} r={4} fill="#2563eb" />
              <text x={cx - curveAmp + 2 * f} y={cy + fSize + 5} textAnchor="middle" fill="#2563eb" fontSize={fSize} fontWeight="bold">
                C'
              </text>
            </>
          )}
        </>
      );
      break;
    }

    case 'lens-converging': {
      const arrowLen = 14;
      const lensD = `M ${cx},0 Q ${cx + 12},${cy} ${cx},${h} Q ${cx - 12},${cy} ${cx},0 Z`;

      content = (
        <>
          {showAxis && (
            <line
              x1={0}
              y1={cy}
              x2={w}
              y2={cy}
              stroke="#94a3b8"
              strokeWidth={1.5}
              strokeDasharray="4 4"
            />
          )}
          <path d={lensD} fill="rgba(56, 189, 248, 0.15)" stroke="none" />
          <line x1={cx} y1={0} x2={cx} y2={h} {...commonProps} strokeWidth={sw} />
          <path
            d={`M ${cx - arrowLen * 0.6},${arrowLen} L ${cx},0 L ${cx + arrowLen * 0.6},${arrowLen}`}
            {...commonProps}
          />
          <path
            d={`M ${cx - arrowLen * 0.6},${h - arrowLen} L ${cx},${h} L ${cx + arrowLen * 0.6},${h - arrowLen}`}
            {...commonProps}
          />

          {showPoints && (
            <>
              <circle cx={cx} cy={cy} r={3.5} fill={color} />
              <text x={cx + 5} y={cy - 6} fill={color} fontSize={fSize} fontWeight="bold">
                O
              </text>
              <circle cx={cx - f} cy={cy} r={4} fill="#ef4444" />
              <text x={cx - f} y={cy + fSize + 5} textAnchor="middle" fill="#ef4444" fontSize={fSize} fontWeight="bold">
                F₁
              </text>
              <circle cx={cx + f} cy={cy} r={4} fill="#ef4444" />
              <text x={cx + f} y={cy + fSize + 5} textAnchor="middle" fill="#ef4444" fontSize={fSize} fontWeight="bold">
                F₂
              </text>
              <circle cx={cx - 2 * f} cy={cy} r={3.5} fill="#64748b" />
              <text x={cx - 2 * f} y={cy + fSize + 5} textAnchor="middle" fill="#64748b" fontSize={Math.max(10, fSize - 1)}>
                2F₁
              </text>
              <circle cx={cx + 2 * f} cy={cy} r={3.5} fill="#64748b" />
              <text x={cx + 2 * f} y={cy + fSize + 5} textAnchor="middle" fill="#64748b" fontSize={Math.max(10, fSize - 1)}>
                2F₂
              </text>
            </>
          )}
        </>
      );
      break;
    }

    case 'lens-diverging': {
      const arrowLen = 14;
      const lensD = `M ${cx - 10},0 L ${cx + 10},0 Q ${cx},${cy} ${cx + 10},${h} L ${cx - 10},${h} Q ${cx},${cy} ${cx - 10},0 Z`;

      content = (
        <>
          {showAxis && (
            <line
              x1={0}
              y1={cy}
              x2={w}
              y2={cy}
              stroke="#94a3b8"
              strokeWidth={1.5}
              strokeDasharray="4 4"
            />
          )}
          <path d={lensD} fill="rgba(56, 189, 248, 0.12)" stroke="none" />
          <line x1={cx} y1={0} x2={cx} y2={h} {...commonProps} strokeWidth={sw} />
          <path
            d={`M ${cx - arrowLen * 0.6},0 L ${cx},${arrowLen} L ${cx + arrowLen * 0.6},0`}
            {...commonProps}
          />
          <path
            d={`M ${cx - arrowLen * 0.6},${h} L ${cx},${h - arrowLen} L ${cx + arrowLen * 0.6},${h}`}
            {...commonProps}
          />

          {showPoints && (
            <>
              <circle cx={cx} cy={cy} r={3.5} fill={color} />
              <text x={cx + 5} y={cy - 6} fill={color} fontSize={fSize} fontWeight="bold">
                O
              </text>
              <circle cx={cx - f} cy={cy} r={4} fill="#ef4444" />
              <text x={cx - f} y={cy + fSize + 5} textAnchor="middle" fill="#ef4444" fontSize={fSize} fontWeight="bold">
                F'₁
              </text>
              <circle cx={cx + f} cy={cy} r={4} fill="#ef4444" />
              <text x={cx + f} y={cy + fSize + 5} textAnchor="middle" fill="#ef4444" fontSize={fSize} fontWeight="bold">
                F'₂
              </text>
            </>
          )}
        </>
      );
      break;
    }
  }

  return (
    <svg className="el-svg" width={w} height={h} overflow="visible">
      {content}
      <rect
        x={0}
        y={0}
        width={w}
        height={h}
        className="hit-painted"
        fill="transparent"
        stroke="transparent"
      />
    </svg>
  );
}

/* ========================================================================== */
/*                         3. MECHANICS COMPONENT VIEW                        */
/* ========================================================================== */

export function MechanicsView({ el }: { el: MechanicsElement }) {
  const {
    w,
    h,
    style,
    mechanicsKind,
    hatchSpacing = 12,
    hatchLength = 10,
    hatchFlip = false,
    pulleyRadius,
    cord1,
    cord2,
    coils = 8,
  } = el;
  const sw = Math.max(2, style.strokeWidth);
  const color = style.stroke || '#374151';
  const cy = h / 2;

  const commonProps = {
    stroke: color,
    strokeWidth: sw,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };

  let content: React.ReactNode = null;

  switch (mechanicsKind) {
    case 'ground': {
      // Linear engineering ground surface along length w
      const spacing = Math.max(6, hatchSpacing);
      const len = Math.max(6, hatchLength);
      const surfaceY = hatchFlip ? h - 4 : 4;
      const dy = hatchFlip ? -len : len;
      const count = Math.floor(w / spacing);

      const hatches: React.ReactNode[] = [];
      for (let i = 0; i <= count; i++) {
        const hx = i * spacing;
        hatches.push(
          <line
            key={i}
            x1={hx}
            y1={surfaceY}
            x2={hx - len * 0.75}
            y2={surfaceY + dy}
            stroke={color}
            strokeWidth={1.5}
            opacity={0.7}
          />
        );
      }

      content = (
        <>
          <line x1={0} y1={surfaceY} x2={w} y2={surfaceY} {...commonProps} strokeWidth={sw + 1} />
          {hatches}
        </>
      );
      break;
    }

    case 'pulley': {
      const r = pulleyRadius || Math.min(w * 0.28, 28);
      const wheelCenter = el.wheelPos ?? { x: w / 2, y: Math.max(r + 6, cy - 20) };
      const cx = wheelCenter.x;
      const pulleyCy = wheelCenter.y;

      // Free user-manipulated rope cord endpoints
      const p1 = cord1 || { x: cx - r, y: pulleyCy + 90 };
      const p2 = cord2 || { x: cx + r, y: pulleyCy + 90 };

      content = (
        <>
          {/* Rope running over pulley from p1 to wheel to p2 */}
          <path
            d={`M ${p1.x},${p1.y} L ${cx - r},${pulleyCy} A ${r} ${r} 0 0 1 ${cx + r},${pulleyCy} L ${p2.x},${p2.y}`}
            stroke="#b45309"
            strokeWidth={Math.max(2, sw - 1)}
            fill="none"
          />

          {/* Rope terminal loops/hooks */}
          <circle cx={p1.x} cy={p1.y} r={4} fill="#b45309" stroke="#ffffff" strokeWidth={1} />
          <circle cx={p2.x} cy={p2.y} r={4} fill="#b45309" stroke="#ffffff" strokeWidth={1} />

          {/* Clean Pulley Wheel (no wall or bracket) */}
          <circle cx={cx} cy={pulleyCy} r={r} fill="#e5e7eb" stroke={color} strokeWidth={sw} />
          <circle cx={cx} cy={pulleyCy} r={r * 0.6} fill="#f3f4f6" stroke={color} strokeWidth={1.2} />
          {/* Center Axle Pivot Pin */}
          <circle cx={cx} cy={pulleyCy} r={4.5} fill={color} />
        </>
      );
      break;
    }

    case 'spring': {
      // Horizontal spring along length w (from 0 to w at cy)
      const hookLen = Math.max(12, Math.min(w * 0.12, 28));
      const springW = Math.max(20, w - hookLen * 2);
      const amp = Math.min(h * 0.38, 20);
      const numCoils = Math.max(3, coils || 8);
      const step = springW / numCoils;

      let d = `M 0,${cy} L ${hookLen},${cy}`;
      for (let i = 0; i < numCoils; i++) {
        const xBase = hookLen + i * step;
        const p1x = xBase + step * 0.25;
        const p1y = cy - amp;
        const p2x = xBase + step * 0.75;
        const p2y = cy + amp;
        d += ` L ${p1x},${p1y} L ${p2x},${p2y}`;
      }
      d += ` L ${hookLen + springW},${cy} L ${w},${cy}`;

      content = (
        <>
          <path d={d} {...commonProps} />
          <circle cx={0} cy={cy} r={Math.max(3.5, sw + 1)} fill={color} />
          <circle cx={w} cy={cy} r={Math.max(3.5, sw + 1)} fill={color} />
        </>
      );
      break;
    }
  }

  return (
    <svg className="el-svg" width={w} height={h} overflow="visible">
      {content}
      <rect
        x={0}
        y={0}
        width={w}
        height={h}
        className="hit-painted"
        fill="transparent"
        stroke="transparent"
      />
    </svg>
  );
}
