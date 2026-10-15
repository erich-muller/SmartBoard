import React from 'react';
import type { CircuitElement, OpticElement, MechanicsElement } from '../model/types';
import { useBoard } from '../store/board';

/* ========================================================================== */
/*                           1. CIRCUIT COMPONENT VIEW                        */
/* ========================================================================== */

export function CircuitView({ el }: { el: CircuitElement }) {
  const { w, h, style, circuitKind, value, closed, lit } = el;
  const sw = Math.max(2, style.strokeWidth);
  const color = style.stroke || '#1f2937';
  const cy = h / 2;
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

  let content: React.ReactNode = null;

  switch (circuitKind) {
    case 'wire': {
      content = (
        <>
          <line x1={8} y1={cy} x2={w - 8} y2={cy} {...commonProps} />
          {terminalDot(8, cy, 't1')}
          {terminalDot(w - 8, cy, 't2')}
        </>
      );
      break;
    }

    case 'resistor': {
      const leadLen = Math.max(16, w * 0.2);
      const resW = w - leadLen * 2;
      const peaks = 6;
      const step = resW / peaks;
      const amp = Math.min(h * 0.38, 22);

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
          {terminalDot(4, cy, 't1')}
          {terminalDot(w - 4, cy, 't2')}
          {value && (
            <text
              x={w / 2}
              y={cy - amp - 6}
              textAnchor="middle"
              fill={color}
              fontSize={13}
              fontWeight="600"
              fontFamily="system-ui, -apple-system, sans-serif"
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
      const gap = 16;
      const posH = Math.min(h * 0.75, 48);
      const negH = Math.min(h * 0.42, 26);

      content = (
        <>
          {/* Negative lead & plate */}
          <line x1={0} y1={cy} x2={cx - gap / 2} y2={cy} {...commonProps} />
          <line
            x1={cx - gap / 2}
            y1={cy - posH / 2}
            x2={cx - gap / 2}
            y2={cy + posH / 2}
            {...commonProps}
            strokeWidth={sw}
          />
          {/* Positive lead & plate */}
          <line
            x1={cx + gap / 2}
            y1={cy - negH / 2}
            x2={cx + gap / 2}
            y2={cy + negH / 2}
            {...commonProps}
            strokeWidth={sw * 1.8}
          />
          <line x1={cx + gap / 2} y1={cy} x2={w} y2={cy} {...commonProps} />

          {/* Polarity symbols */}
          <text
            x={cx - gap / 2}
            y={cy - posH / 2 - 6}
            textAnchor="middle"
            fill="#ef4444"
            fontSize={14}
            fontWeight="bold"
          >
            +
          </text>
          <text
            x={cx + gap / 2}
            y={cy - negH / 2 - 6}
            textAnchor="middle"
            fill="#3b82f6"
            fontSize={14}
            fontWeight="bold"
          >
            -
          </text>

          {terminalDot(4, cy, 't1')}
          {terminalDot(w - 4, cy, 't2')}

          {value && (
            <text
              x={cx}
              y={cy + Math.max(posH, negH) / 2 + 16}
              textAnchor="middle"
              fill={color}
              fontSize={13}
              fontWeight="600"
              fontFamily="system-ui, -apple-system, sans-serif"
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
      const r = Math.min(w * 0.28, h * 0.4, 30);
      const isLit = Boolean(lit);

      content = (
        <>
          {/* Glowing aura if lit */}
          {isLit && (
            <>
              <circle cx={cx} cy={cy} r={r * 1.6} fill="rgba(250, 204, 21, 0.25)" stroke="none" />
              {/* Radiating rays */}
              {[0, 45, 90, 135, 180, 225, 270, 315].map((angle, idx) => {
                const rad = (angle * Math.PI) / 180;
                const x1 = cx + Math.cos(rad) * (r + 4);
                const y1 = cy + Math.sin(rad) * (r + 4);
                const x2 = cx + Math.cos(rad) * (r + 14);
                const y2 = cy + Math.sin(rad) * (r + 14);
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

          {/* Bulb bulb circle */}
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

          {/* Bulb filament (cross) */}
          <line
            x1={cx - r * 0.707}
            y1={cy - r * 0.707}
            x2={cx + r * 0.707}
            y2={cy + r * 0.707}
            stroke={isLit ? '#d97706' : color}
            strokeWidth={sw * 0.9}
            strokeLinecap="round"
          />
          <line
            x1={cx - r * 0.707}
            y1={cy + r * 0.707}
            x2={cx + r * 0.707}
            y2={cy - r * 0.707}
            stroke={isLit ? '#d97706' : color}
            strokeWidth={sw * 0.9}
            strokeLinecap="round"
          />

          {terminalDot(4, cy, 't1')}
          {terminalDot(w - 4, cy, 't2')}

          {value && (
            <text
              x={cx}
              y={cy + r + 18}
              textAnchor="middle"
              fill={color}
              fontSize={13}
              fontWeight="600"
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
      const t1x = w * 0.28;
      const t2x = w * 0.72;
      const dotR = 5;

      // Blade end position
      const bladeEnd = isClosed
        ? { x: t2x, y: cy }
        : { x: t1x + (t2x - t1x) * 0.9, y: cy - (t2x - t1x) * 0.5 };

      content = (
        <>
          {/* Wire leads */}
          <line x1={0} y1={cy} x2={t1x} y2={cy} {...commonProps} />
          <line x1={t2x} y1={cy} x2={w} y2={cy} {...commonProps} />

          {/* Terminal contact rings */}
          <circle cx={t1x} cy={cy} r={dotR} fill="#ffffff" stroke={color} strokeWidth={sw} />
          <circle cx={t2x} cy={cy} r={dotR} fill="#ffffff" stroke={color} strokeWidth={sw} />

          {/* Switch blade / knife */}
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

          {/* Quick status pill text */}
          <text
            x={w / 2}
            y={cy - 22}
            textAnchor="middle"
            fill={isClosed ? '#16a34a' : '#dc2626'}
            fontSize={11}
            fontWeight="bold"
            fontFamily="system-ui, -apple-system, sans-serif"
          >
            {isClosed ? 'FECHADA' : 'ABERTA'}
          </text>

          {terminalDot(4, cy, 't1')}
          {terminalDot(w - 4, cy, 't2')}
        </>
      );
      break;
    }

    case 'capacitor': {
      const cx = w / 2;
      const gap = 12;
      const plateH = Math.min(h * 0.7, 44);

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
          {terminalDot(4, cy, 't1')}
          {terminalDot(w - 4, cy, 't2')}
          {value && (
            <text
              x={cx}
              y={cy - plateH / 2 - 6}
              textAnchor="middle"
              fill={color}
              fontSize={13}
              fontWeight="600"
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
      const r = Math.min(w * 0.28, h * 0.4, 28);
      const isVolt = circuitKind === 'voltmeter';

      content = (
        <>
          <line x1={0} y1={cy} x2={cx - r} y2={cy} {...commonProps} />
          <line x1={cx + r} y1={cy} x2={w} y2={cy} {...commonProps} />
          <circle cx={cx} cy={cy} r={r} {...commonProps} fill="#ffffff" />
          <text
            x={cx}
            y={cy + 6}
            textAnchor="middle"
            fill={isVolt ? '#2563eb' : '#d97706'}
            fontSize={18}
            fontWeight="bold"
            fontFamily="system-ui, -apple-system, sans-serif"
          >
            {isVolt ? 'V' : 'A'}
          </text>
          {terminalDot(4, cy, 't1')}
          {terminalDot(w - 4, cy, 't2')}
        </>
      );
      break;
    }
  }

  return (
    <svg className="el-svg" width={w} height={h} overflow="visible">
      {content}
      {/* Invisible broad hit-area for easy selection */}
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

export function OpticView({ el }: { el: OpticElement }) {
  const { w, h, style, opticKind, focalLength, showAxis = true, showPoints = true } = el;
  const sw = Math.max(2, style.strokeWidth);
  const color = style.stroke || '#0284c7';
  const f = Math.max(20, focalLength || Math.min(w * 0.28, 80));
  const cx = w / 2;
  const cy = h / 2;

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
      // Reflective surface at cx
      // Hatch lines on right side (+x)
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
            <text x={cx - 12} y={cy - 6} fill={color} fontSize={13} fontWeight="bold">
              V
            </text>
          )}
        </>
      );
      break;
    }

    case 'mirror-concave': {
      // Concave: curve curves inwards towards left reflective side
      // Arc passes from (cx, 0) through (cx + curveAmp, cy) to (cx, h)
      const curveAmp = Math.min(w * 0.14, 28);
      const d = `M ${cx},0 Q ${cx + curveAmp * 2},${cy} ${cx},${h}`;

      // Hatching along the convex outer back (to the right)
      const hatchCount = Math.floor(h / 14);
      const hatches: React.ReactNode[] = [];
      for (let i = 0; i <= hatchCount; i++) {
        const t = i / hatchCount;
        // Bezier Q(cx, cx+2amp, cx) at t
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
              <circle cx={cx + curveAmp} cy={cy} r={3} fill={color} />
              <text x={cx + curveAmp + 6} y={cy - 6} fill={color} fontSize={12} fontWeight="bold">
                V
              </text>
              {/* Focus F */}
              <circle cx={cx + curveAmp - f} cy={cy} r={3} fill="#ef4444" />
              <text x={cx + curveAmp - f} y={cy + 16} textAnchor="middle" fill="#ef4444" fontSize={12} fontWeight="bold">
                F
              </text>
              {/* Center C */}
              <circle cx={cx + curveAmp - 2 * f} cy={cy} r={3} fill="#2563eb" />
              <text x={cx + curveAmp - 2 * f} y={cy + 16} textAnchor="middle" fill="#2563eb" fontSize={12} fontWeight="bold">
                C
              </text>
            </>
          )}
        </>
      );
      break;
    }

    case 'mirror-convex': {
      // Convex: curves outwards towards left reflective side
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
              <circle cx={cx - curveAmp} cy={cy} r={3} fill={color} />
              <text x={cx - curveAmp - 14} y={cy - 6} fill={color} fontSize={12} fontWeight="bold">
                V
              </text>
              {/* Virtual Focus F' inside mirror */}
              <circle cx={cx - curveAmp + f} cy={cy} r={3} fill="#ef4444" />
              <text x={cx - curveAmp + f} y={cy + 16} textAnchor="middle" fill="#ef4444" fontSize={12} fontWeight="bold">
                F'
              </text>
              {/* Center C' */}
              <circle cx={cx - curveAmp + 2 * f} cy={cy} r={3} fill="#2563eb" />
              <text x={cx - curveAmp + 2 * f} y={cy + 16} textAnchor="middle" fill="#2563eb" fontSize={12} fontWeight="bold">
                C'
              </text>
            </>
          )}
        </>
      );
      break;
    }

    case 'lens-converging': {
      // Outward pointing arrows symbol + glass lens silhouette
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
          {/* Glass fill body */}
          <path d={lensD} fill="rgba(56, 189, 248, 0.15)" stroke="none" />
          {/* Vertical axis line */}
          <line x1={cx} y1={0} x2={cx} y2={h} {...commonProps} strokeWidth={sw} />
          {/* Top arrow (pointing UP/OUT) */}
          <path
            d={`M ${cx - arrowLen * 0.6},${arrowLen} L ${cx},0 L ${cx + arrowLen * 0.6},${arrowLen}`}
            {...commonProps}
          />
          {/* Bottom arrow (pointing DOWN/OUT) */}
          <path
            d={`M ${cx - arrowLen * 0.6},${h - arrowLen} L ${cx},${h} L ${cx + arrowLen * 0.6},${h - arrowLen}`}
            {...commonProps}
          />

          {showPoints && (
            <>
              {/* Optical center O */}
              <circle cx={cx} cy={cy} r={3} fill={color} />
              <text x={cx + 5} y={cy - 6} fill={color} fontSize={12} fontWeight="bold">
                O
              </text>
              {/* Left Focus F1 */}
              <circle cx={cx - f} cy={cy} r={3} fill="#ef4444" />
              <text x={cx - f} y={cy + 16} textAnchor="middle" fill="#ef4444" fontSize={12} fontWeight="bold">
                F₁
              </text>
              {/* Right Focus F2 */}
              <circle cx={cx + f} cy={cy} r={3} fill="#ef4444" />
              <text x={cx + f} y={cy + 16} textAnchor="middle" fill="#ef4444" fontSize={12} fontWeight="bold">
                F₂
              </text>
              {/* Anti-foci */}
              <circle cx={cx - 2 * f} cy={cy} r={2.5} fill="#64748b" />
              <text x={cx - 2 * f} y={cy + 16} textAnchor="middle" fill="#64748b" fontSize={11}>
                2F₁
              </text>
              <circle cx={cx + 2 * f} cy={cy} r={2.5} fill="#64748b" />
              <text x={cx + 2 * f} y={cy + 16} textAnchor="middle" fill="#64748b" fontSize={11}>
                2F₂
              </text>
            </>
          )}
        </>
      );
      break;
    }

    case 'lens-diverging': {
      // Inward pointing arrows symbol + biconcave glass silhouette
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
          {/* Top arrow (pointing DOWN/IN) */}
          <path
            d={`M ${cx - arrowLen * 0.6},0 L ${cx},${arrowLen} L ${cx + arrowLen * 0.6},0`}
            {...commonProps}
          />
          {/* Bottom arrow (pointing UP/IN) */}
          <path
            d={`M ${cx - arrowLen * 0.6},${h} L ${cx},${h - arrowLen} L ${cx + arrowLen * 0.6},${h}`}
            {...commonProps}
          />

          {showPoints && (
            <>
              <circle cx={cx} cy={cy} r={3} fill={color} />
              <text x={cx + 5} y={cy - 6} fill={color} fontSize={12} fontWeight="bold">
                O
              </text>
              <circle cx={cx - f} cy={cy} r={3} fill="#ef4444" />
              <text x={cx - f} y={cy + 16} textAnchor="middle" fill="#ef4444" fontSize={12} fontWeight="bold">
                F'₁
              </text>
              <circle cx={cx + f} cy={cy} r={3} fill="#ef4444" />
              <text x={cx + f} y={cy + 16} textAnchor="middle" fill="#ef4444" fontSize={12} fontWeight="bold">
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
    hatchSide = 'bottom',
    hatchSpacing = 12,
    pulleyRadius,
    cordLeftY,
    cordRightY,
    coils = 8,
  } = el;
  const sw = Math.max(2, style.strokeWidth);
  const color = style.stroke || '#374151';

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
      // Solid surface line with angled 45° hatching strokes
      const spacing = Math.max(8, hatchSpacing);
      const hatchLen = 12;
      const hatches: React.ReactNode[] = [];

      if (hatchSide === 'bottom' || hatchSide === 'top') {
        const surfaceY = hatchSide === 'bottom' ? 4 : h - 4;
        const dy = hatchSide === 'bottom' ? hatchLen : -hatchLen;
        const count = Math.floor(w / spacing);

        for (let i = 0; i <= count; i++) {
          const hx = i * spacing;
          hatches.push(
            <line
              key={i}
              x1={hx}
              y1={surfaceY}
              x2={hx - hatchLen * 0.8}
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
      } else {
        // Vertical wall: left or right
        const surfaceX = hatchSide === 'left' ? w - 4 : 4;
        const dx = hatchSide === 'left' ? -hatchLen : hatchLen;
        const count = Math.floor(h / spacing);

        for (let i = 0; i <= count; i++) {
          const hy = i * spacing;
          hatches.push(
            <line
              key={i}
              x1={surfaceX}
              y1={hy}
              x2={surfaceX + dx}
              y2={hy - hatchLen * 0.8}
              stroke={color}
              strokeWidth={1.5}
              opacity={0.7}
            />
          );
        }

        content = (
          <>
            <line x1={surfaceX} y1={0} x2={surfaceX} y2={h} {...commonProps} strokeWidth={sw + 1} />
            {hatches}
          </>
        );
      }
      break;
    }

    case 'pulley': {
      const cx = w / 2;
      const r = pulleyRadius || Math.min(w * 0.28, 28);
      const pulleyCy = r + 16;
      const leftCordEnd = cordLeftY != null ? cordLeftY : h - 8;
      const rightCordEnd = cordRightY != null ? cordRightY : h - 8;

      content = (
        <>
          {/* Support bracket / ceiling mount */}
          <line x1={cx} y1={0} x2={cx} y2={pulleyCy} stroke={color} strokeWidth={sw} />
          {/* Ceiling hatching mark */}
          <line x1={cx - 16} y1={0} x2={cx + 16} y2={0} stroke={color} strokeWidth={sw + 1} />
          {[-12, -4, 4, 12].map((x, i) => (
            <line key={i} x1={cx + x} y1={0} x2={cx + x - 5} y2={-6} stroke={color} strokeWidth={1.5} />
          ))}

          {/* Rope running over pulley */}
          <path
            d={`M ${cx - r},${leftCordEnd} L ${cx - r},${pulleyCy} A ${r} ${r} 0 0 1 ${cx + r},${pulleyCy} L ${cx + r},${rightCordEnd}`}
            stroke="#b45309"
            strokeWidth={Math.max(2, sw - 1)}
            fill="none"
          />

          {/* Rope terminal loops/hooks */}
          <circle cx={cx - r} cy={leftCordEnd} r={3} fill="#b45309" />
          <circle cx={cx + r} cy={rightCordEnd} r={3} fill="#b45309" />

          {/* Pulley Wheel */}
          <circle cx={cx} cy={pulleyCy} r={r} fill="#e5e7eb" stroke={color} strokeWidth={sw} />
          <circle cx={cx} cy={pulleyCy} r={r * 0.6} fill="#f3f4f6" stroke={color} strokeWidth={1} />
          {/* Axle pin */}
          <circle cx={cx} cy={pulleyCy} r={4} fill={color} />
        </>
      );
      break;
    }

    case 'spring': {
      const cx = w / 2;
      const hookLen = 16;
      const springH = Math.max(20, h - hookLen * 2);
      const amp = Math.min(w * 0.35, 24);
      const numCoils = Math.max(3, coils || 8);
      const step = springH / numCoils;

      let d = `M ${cx},0 L ${cx},${hookLen}`;
      for (let i = 0; i < numCoils; i++) {
        const yBase = hookLen + i * step;
        const p1x = cx - amp;
        const p1y = yBase + step * 0.25;
        const p2x = cx + amp;
        const p2y = yBase + step * 0.75;
        d += ` L ${p1x},${p1y} L ${p2x},${p2y}`;
      }
      d += ` L ${cx},${hookLen + springH} L ${cx},${h}`;

      content = (
        <>
          <path d={d} {...commonProps} />
          {/* Top and bottom terminal loop dots */}
          <circle cx={cx} cy={2} r={3} fill={color} />
          <circle cx={cx} cy={h - 2} r={3} fill={color} />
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
