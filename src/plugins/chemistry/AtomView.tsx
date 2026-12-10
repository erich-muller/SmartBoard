import React from 'react';
import type { ElementRenderProps } from '../../sdk/types';
import { getElementByZ } from './elementsData';
import type { AtomElement } from './types';

const SHELL_CAPACITIES = [2, 8, 18, 32, 32, 18, 8];
const SHELL_LABELS = ['K', 'L', 'M', 'N', 'O', 'P', 'Q'];

export function AtomView({ el }: ElementRenderProps<AtomElement>) {
  const { w, h, protons = 6, neutrons = 6, electrons = 6, showLabels = true, fontSize, particleSize } = el;
  const size = Math.min(w, h);
  const cx = w / 2;
  const cy = h / 2;
  const pRadius = particleSize || 5;
  const fSize = fontSize || 12;

  const elem = getElementByZ(protons) ?? {
    symbol: el.symbol || 'X',
    name: el.elementName || 'Elemento',
  };

  const massNumber = protons + neutrons;
  const netCharge = protons - electrons;

  // Calculate shell distribution
  let remaining = electrons;
  const shells: number[] = [];
  for (let i = 0; i < SHELL_CAPACITIES.length; i++) {
    if (remaining <= 0) break;
    const count = Math.min(remaining, SHELL_CAPACITIES[i]);
    shells.push(count);
    remaining -= count;
  }
  if (shells.length === 0) shells.push(0);

  const nucleusRadius = Math.max(22, Math.min(size * 0.15, 34));
  const maxAvailableRadius = size / 2 - 12;
  const shellCount = shells.length;
  const radiusStep = (maxAvailableRadius - nucleusRadius) / (shellCount + 0.5);

  return (
    <svg className="el-svg" width={w} height={h} overflow="visible">
      <g>
        {/* Concentric Electron Shells */}
        {shells.map((count, sIdx) => {
          const r = nucleusRadius + (sIdx + 1) * radiusStep;
          const shellName = SHELL_LABELS[sIdx] || `n=${sIdx + 1}`;

          const electronDots: React.ReactNode[] = [];
          for (let e = 0; e < count; e++) {
            const angle = (2 * Math.PI * e) / count - Math.PI / 2;
            const ex = cx + r * Math.cos(angle);
            const ey = cy + r * Math.sin(angle);
            electronDots.push(
              <g key={`e-${sIdx}-${e}`}>
                {/* Electron body */}
                <circle cx={ex} cy={ey} r={pRadius} fill="#0284c7" stroke="#ffffff" strokeWidth={1.5} />
                {/* Minus sign inside */}
                <line
                  x1={ex - pRadius * 0.5}
                  y1={ey}
                  x2={ex + pRadius * 0.5}
                  y2={ey}
                  stroke="#ffffff"
                  strokeWidth={Math.max(1, pRadius * 0.25)}
                  strokeLinecap="round"
                />
              </g>
            );
          }

          return (
            <g key={`shell-${sIdx}`}>
              {/* Shell orbital ring */}
              <circle
                cx={cx}
                cy={cy}
                r={r}
                fill="none"
                stroke="#94a3b8"
                strokeWidth={1.2}
                strokeDasharray="4 4"
                opacity={0.65}
              />
              {/* Shell label */}
              {showLabels && (
                <text
                  x={cx + r + 3}
                  y={cy - 2}
                  fill="#94a3b8"
                  fontSize={Math.max(9, fSize - 2)}
                  fontWeight="bold"
                  fontFamily="system-ui, -apple-system, sans-serif"
                >
                  {shellName}
                </text>
              )}
              {electronDots}
            </g>
          );
        })}

        {/* Nucleus Aura / Glow */}
        <circle
          cx={cx}
          cy={cy}
          r={nucleusRadius * 1.25}
          fill="rgba(239, 68, 68, 0.15)"
          stroke="none"
        />

        {/* Nucleus Core */}
        <circle
          cx={cx}
          cy={cy}
          r={nucleusRadius}
          fill="#ef4444"
          stroke="#b91c1c"
          strokeWidth={2}
        />

        {/* Element Symbol and Info in Nucleus */}
        <text
          x={cx}
          y={cy + 4}
          textAnchor="middle"
          fill="#ffffff"
          fontSize={Math.max(13, nucleusRadius * 0.72 + (fSize - 12))}
          fontWeight="bold"
          fontFamily="system-ui, -apple-system, sans-serif"
        >
          {elem.symbol}
        </text>

        {/* Mass A (superscript) & Atomic Z (subscript) on the left of nucleus */}
        {showLabels && (
          <g transform={`translate(${cx - nucleusRadius - 4}, ${cy})`}>
            <text
              x={0}
              y={-4}
              textAnchor="end"
              fill="#ef4444"
              fontSize={Math.max(9, fSize - 1)}
              fontWeight="bold"
              fontFamily="system-ui, -apple-system, sans-serif"
            >
              {massNumber}
            </text>
            <text
              x={0}
              y={10}
              textAnchor="end"
              fill="#64748b"
              fontSize={Math.max(8, fSize - 2)}
              fontWeight="bold"
              fontFamily="system-ui, -apple-system, sans-serif"
            >
              {protons}
            </text>
          </g>
        )}

        {/* Net Charge label on the right */}
        {showLabels && netCharge !== 0 && (
          <text
            x={cx + nucleusRadius + 6}
            y={cy - 4}
            textAnchor="start"
            fill={netCharge > 0 ? '#ef4444' : '#0284c7'}
            fontSize={fSize}
            fontWeight="bold"
            fontFamily="system-ui, -apple-system, sans-serif"
          >
            {netCharge > 0 ? `+${netCharge}` : `${netCharge}`}
          </text>
        )}

        {/* Bottom Element Name Badge */}
        {showLabels && (
          <text
            x={cx}
            y={cy + maxAvailableRadius + 14}
            textAnchor="middle"
            fill="#334155"
            fontSize={fSize}
            fontWeight="600"
            fontFamily="system-ui, -apple-system, sans-serif"
          >
            {elem.name} ({protons}p⁺, {neutrons}n⁰, {electrons}e⁻)
          </text>
        )}
      </g>

      {/* Hit box for selection */}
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

