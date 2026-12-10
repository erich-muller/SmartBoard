import React from 'react';
import type { ElementRenderProps } from '../../sdk/types';
import type { PlaneElement } from './types';

export function PlaneView({ el }: ElementRenderProps<PlaneElement>) {
  const {
    w,
    h,
    style,
    planeKind = 'xy',
    gridStep = 40,
    showNumbers = true,
    showGrid = true,
    fontSize = 12,
    pitch = 25,
    yaw = 35,
  } = el;

  const sw = Math.max(1, style.strokeWidth);
  const color = style.stroke || '#334155';
  const gridColor = '#94a3b8';
  const fSize = Math.max(9, fontSize);

  if (planeKind === 'xyz') {
    // 3D Cartesian Coordinate System
    const O = { x: w / 2, y: h * 0.58 };
    const L = Math.min(w, h) * 0.44;
    const step = Math.max(16, gridStep);
    const stepsCount = Math.max(1, Math.floor(L / step));

    const radYaw = (yaw * Math.PI) / 180;
    const radPitch = (pitch * Math.PI) / 180;

    // Projects 3D point (X, Y, Z) to 2D screen coordinate (u, v)
    const project = (x: number, y: number, z: number) => {
      const u = -x * Math.cos(radYaw) + y * Math.sin(radYaw);
      const v =
        x * Math.sin(radYaw) * Math.sin(radPitch) +
        y * Math.cos(radYaw) * Math.sin(radPitch) -
        z * Math.cos(radPitch);
      return { u: O.x + u, v: O.y + v };
    };

    // Endpoints for positive axes
    const pZ = project(0, 0, L);
    const pX = project(L, 0, 0);
    const pY = project(0, L, 0);

    // Endpoints for negative axes
    const pNegZ = project(0, 0, -L * 0.7);
    const pNegX = project(-L * 0.7, 0, 0);
    const pNegY = project(0, -L * 0.7, 0);

    // 3D Ground Grid on XY plane (Z = 0)
    const gridLines: React.ReactNode[] = [];
    if (showGrid) {
      for (let i = -stepsCount; i <= stepsCount; i++) {
        const p1 = project(i * step, -stepsCount * step, 0);
        const p2 = project(i * step, stepsCount * step, 0);
        gridLines.push(
          <line
            key={`gx-${i}`}
            x1={p1.u}
            y1={p1.v}
            x2={p2.u}
            y2={p2.v}
            stroke={gridColor}
            strokeWidth={1}
            opacity={i === 0 ? 0.35 : 0.22}
          />
        );

        const q1 = project(-stepsCount * step, i * step, 0);
        const q2 = project(stepsCount * step, i * step, 0);
        gridLines.push(
          <line
            key={`gy-${i}`}
            x1={q1.u}
            y1={q1.v}
            x2={q2.u}
            y2={q2.v}
            stroke={gridColor}
            strokeWidth={1}
            opacity={i === 0 ? 0.35 : 0.22}
          />
        );
      }
    }

    // Ticks and numerical values
    const ticks: React.ReactNode[] = [];
    for (let k = 1; k <= stepsCount; k++) {
      const val = k;
      // Z axis ticks
      const ptZ = project(0, 0, k * step);
      ticks.push(
        <line
          key={`tz-${k}`}
          x1={ptZ.u - 4}
          y1={ptZ.v}
          x2={ptZ.u + 4}
          y2={ptZ.v}
          stroke={color}
          strokeWidth={sw}
        />
      );
      if (showNumbers) {
        ticks.push(
          <text
            key={`ltz-${k}`}
            x={ptZ.u - 8}
            y={ptZ.v + 4}
            textAnchor="end"
            fontSize={fSize}
            fill={color}
            fontFamily="system-ui, sans-serif"
          >
            {val}
          </text>
        );
      }

      // X axis ticks
      const ptX = project(k * step, 0, 0);
      const tickDeltaX = { dx: -3 * Math.sin(radYaw), dy: 3 * Math.cos(radYaw) };
      ticks.push(
        <line
          key={`tx-${k}`}
          x1={ptX.u - tickDeltaX.dx}
          y1={ptX.v - tickDeltaX.dy}
          x2={ptX.u + tickDeltaX.dx}
          y2={ptX.v + tickDeltaX.dy}
          stroke={color}
          strokeWidth={sw}
        />
      );
      if (showNumbers) {
        ticks.push(
          <text
            key={`ltx-${k}`}
            x={ptX.u - 10}
            y={ptX.v + 12}
            textAnchor="end"
            fontSize={fSize}
            fill={color}
            fontFamily="system-ui, sans-serif"
          >
            {val}
          </text>
        );
      }

      // Y axis ticks
      const ptY = project(0, k * step, 0);
      const tickDeltaY = { dx: 3 * Math.cos(radYaw), dy: 3 * Math.sin(radYaw) };
      ticks.push(
        <line
          key={`ty-${k}`}
          x1={ptY.u - tickDeltaY.dx}
          y1={ptY.v - tickDeltaY.dy}
          x2={ptY.u + tickDeltaY.dx}
          y2={ptY.v + tickDeltaY.dy}
          stroke={color}
          strokeWidth={sw}
        />
      );
      if (showNumbers) {
        ticks.push(
          <text
            key={`lty-${k}`}
            x={ptY.u + 10}
            y={ptY.v + 12}
            textAnchor="start"
            fontSize={fSize}
            fill={color}
            fontFamily="system-ui, sans-serif"
          >
            {val}
          </text>
        );
      }
    }

    // Arrowhead helper
    const arrowMarker = (pEnd: { u: number; v: number }, dir: { du: number; dv: number }) => {
      const len = Math.hypot(dir.du, dir.dv) || 1;
      const udir = { du: dir.du / len, dv: dir.dv / len };
      const perp = { du: -udir.dv, dv: udir.du };
      const aSize = Math.max(9, sw * 3.5);
      const base = { u: pEnd.u - udir.du * aSize, v: pEnd.v - udir.dv * aSize };
      const pLeft = { u: base.u + perp.du * (aSize * 0.45), v: base.v + perp.dv * (aSize * 0.45) };
      const pRight = { u: base.u - perp.du * (aSize * 0.45), v: base.v - perp.dv * (aSize * 0.45) };
      return `${pEnd.u},${pEnd.v} ${pLeft.u},${pLeft.v} ${pRight.u},${pRight.v}`;
    };

    return (
      <svg className="el-svg" width={w} height={h} overflow="visible">
        {gridLines}

        {/* Negative axes (dashed) */}
        <line
          x1={O.x}
          y1={O.y}
          x2={pNegZ.u}
          y2={pNegZ.v}
          stroke={color}
          strokeWidth={Math.max(1, sw * 0.8)}
          strokeDasharray="4 4"
          opacity={0.45}
        />
        <line
          x1={O.x}
          y1={O.y}
          x2={pNegX.u}
          y2={pNegX.v}
          stroke={color}
          strokeWidth={Math.max(1, sw * 0.8)}
          strokeDasharray="4 4"
          opacity={0.45}
        />
        <line
          x1={O.x}
          y1={O.y}
          x2={pNegY.u}
          y2={pNegY.v}
          stroke={color}
          strokeWidth={Math.max(1, sw * 0.8)}
          strokeDasharray="4 4"
          opacity={0.45}
        />

        {/* Positive axes (solid) */}
        <line x1={O.x} y1={O.y} x2={pZ.u} y2={pZ.v} stroke={color} strokeWidth={sw} strokeLinecap="round" />
        <line x1={O.x} y1={O.y} x2={pX.u} y2={pX.v} stroke={color} strokeWidth={sw} strokeLinecap="round" />
        <line x1={O.x} y1={O.y} x2={pY.u} y2={pY.v} stroke={color} strokeWidth={sw} strokeLinecap="round" />

        {/* Arrowheads */}
        <polygon points={arrowMarker(pZ, { du: pZ.u - O.x, dv: pZ.v - O.y })} fill={color} />
        <polygon points={arrowMarker(pX, { du: pX.u - O.x, dv: pX.v - O.y })} fill={color} />
        <polygon points={arrowMarker(pY, { du: pY.u - O.x, dv: pY.v - O.y })} fill={color} />

        {/* Axis Labels */}
        <text
          x={pZ.u}
          y={pZ.v - 12}
          textAnchor="middle"
          fontSize={fSize + 3}
          fontWeight="bold"
          fontStyle="italic"
          fill={color}
          fontFamily="system-ui, sans-serif"
        >
          z
        </text>
        <text
          x={pX.u - 14}
          y={pX.v + 10}
          textAnchor="end"
          fontSize={fSize + 3}
          fontWeight="bold"
          fontStyle="italic"
          fill={color}
          fontFamily="system-ui, sans-serif"
        >
          x
        </text>
        <text
          x={pY.u + 14}
          y={pY.v + 10}
          textAnchor="start"
          fontSize={fSize + 3}
          fontWeight="bold"
          fontStyle="italic"
          fill={color}
          fontFamily="system-ui, sans-serif"
        >
          y
        </text>

        {/* Origin */}
        <circle cx={O.x} cy={O.y} r={Math.max(2.5, sw * 0.9)} fill={color} />
        <text
          x={O.x + 6}
          y={O.y + 14}
          fontSize={fSize - 1}
          fill={color}
          fontFamily="system-ui, sans-serif"
        >
          0
        </text>

        {/* Ticks and numerical values */}
        {ticks}

        {/* Hit box */}
        <rect x={0} y={0} width={w} height={h} className="hit-painted" fill="transparent" stroke="transparent" />
      </svg>
    );
  }

  // 2D Cartesian Coordinate System (XY)
  const cx = w / 2;
  const cy = h / 2;
  const step = Math.max(16, gridStep);

  const xPositiveSteps = Math.floor((w - cx) / step);
  const xNegativeSteps = Math.floor(cx / step);
  const yPositiveSteps = Math.floor(cy / step);
  const yNegativeSteps = Math.floor((h - cy) / step);

  // Background Grid Lines
  const gridLines: React.ReactNode[] = [];
  if (showGrid) {
    for (let i = -xNegativeSteps; i <= xPositiveSteps; i++) {
      if (i === 0) continue;
      const gx = cx + i * step;
      gridLines.push(
        <line
          key={`gx-${i}`}
          x1={gx}
          y1={0}
          x2={gx}
          y2={h}
          stroke={gridColor}
          strokeWidth={1}
          opacity={0.25}
        />
      );
    }
    for (let j = -yNegativeSteps; j <= yPositiveSteps; j++) {
      if (j === 0) continue;
      const gy = cy - j * step;
      gridLines.push(
        <line
          key={`gy-${j}`}
          x1={0}
          y1={gy}
          x2={w}
          y2={gy}
          stroke={gridColor}
          strokeWidth={1}
          opacity={0.25}
        />
      );
    }
  }

  // Axis Ticks and Numbers
  const ticks: React.ReactNode[] = [];
  // X axis
  for (let i = -xNegativeSteps; i <= xPositiveSteps; i++) {
    if (i === 0) continue;
    const tx = cx + i * step;
    ticks.push(
      <line
        key={`tx-${i}`}
        x1={tx}
        y1={cy - 4}
        x2={tx}
        y2={cy + 4}
        stroke={color}
        strokeWidth={sw}
      />
    );
    if (showNumbers) {
      ticks.push(
        <text
          key={`lbl-x-${i}`}
          x={tx}
          y={cy + 16}
          textAnchor="middle"
          fontSize={fSize}
          fill={color}
          fontFamily="system-ui, sans-serif"
        >
          {i}
        </text>
      );
    }
  }

  // Y axis
  for (let j = -yNegativeSteps; j <= yPositiveSteps; j++) {
    if (j === 0) continue;
    const ty = cy - j * step;
    ticks.push(
      <line
        key={`ty-${j}`}
        x1={cx - 4}
        y1={ty}
        x2={cx + 4}
        y2={ty}
        stroke={color}
        strokeWidth={sw}
      />
    );
    if (showNumbers) {
      ticks.push(
        <text
          key={`lbl-y-${j}`}
          x={cx - 8}
          y={ty + 4}
          textAnchor="end"
          fontSize={fSize}
          fill={color}
          fontFamily="system-ui, sans-serif"
        >
          {j}
        </text>
      );
    }
  }

  const arrowSize = Math.max(9, sw * 3.5);

  return (
    <svg className="el-svg" width={w} height={h} overflow="visible">
      {gridLines}

      {/* Main Axes */}
      <line x1={0} y1={cy} x2={w} y2={cy} stroke={color} strokeWidth={sw} strokeLinecap="round" />
      <line x1={cx} y1={h} x2={cx} y2={0} stroke={color} strokeWidth={sw} strokeLinecap="round" />

      {/* Arrowheads */}
      <polygon
        points={`${w},${cy} ${w - arrowSize},${cy - arrowSize * 0.45} ${w - arrowSize},${cy + arrowSize * 0.45}`}
        fill={color}
      />
      <polygon
        points={`${cx},0 ${cx - arrowSize * 0.45},${arrowSize} ${cx + arrowSize * 0.45},${arrowSize}`}
        fill={color}
      />

      {/* Labels x and y */}
      <text
        x={w + 8}
        y={cy + 4}
        textAnchor="start"
        fontSize={fSize + 3}
        fontWeight="bold"
        fontStyle="italic"
        fill={color}
        fontFamily="system-ui, sans-serif"
      >
        x
      </text>
      <text
        x={cx}
        y={-8}
        textAnchor="middle"
        fontSize={fSize + 3}
        fontWeight="bold"
        fontStyle="italic"
        fill={color}
        fontFamily="system-ui, sans-serif"
      >
        y
      </text>

      {/* Origin Zero */}
      <text
        x={cx - 7}
        y={cy + 14}
        textAnchor="end"
        fontSize={fSize - 1}
        fill={color}
        fontFamily="system-ui, sans-serif"
      >
        0
      </text>

      {/* Ticks and numerical values */}
      {ticks}

      {/* Hit box */}
      <rect x={0} y={0} width={w} height={h} className="hit-painted" fill="transparent" stroke="transparent" />
    </svg>
  );
}

