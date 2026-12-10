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
    // 3D Cartesian Coordinate System: each axis gets its own length so the
    // figure fills the element box whatever its proportions.
    const radYaw = (yaw * Math.PI) / 180;
    const radPitch = (pitch * Math.PI) / 180;
    const step = Math.max(16, gridStep);
    const { O, Lx, Ly, Lz } = fitAxes3d(w, h, radYaw, radPitch, showGrid, fSize);
    const NEG = 0.7;

    // Projects 3D point (X, Y, Z) to 2D screen coordinate (u, v)
    const project = (x: number, y: number, z: number) => {
      const [u, v] = projectRaw(x, y, z, radYaw, radPitch);
      return { u: O.x + u, v: O.y + v };
    };

    // Endpoints for positive axes
    const pZ = project(0, 0, Lz);
    const pX = project(Lx, 0, 0);
    const pY = project(0, Ly, 0);

    // Endpoints for negative axes
    const pNegZ = project(0, 0, -Lz * NEG);
    const pNegX = project(-Lx * NEG, 0, 0);
    const pNegY = project(0, -Ly * NEG, 0);

    const nX = Math.max(1, Math.floor(Lx / step));
    const nY = Math.max(1, Math.floor(Ly / step));
    const nZ = Math.max(1, Math.floor(Lz / step));

    // 3D Ground Grid on XY plane (Z = 0), spanning the drawn part of each axis
    const gridLines: React.ReactNode[] = [];
    if (showGrid) {
      const x0 = -Math.floor((Lx * NEG) / step) * step;
      const x1 = nX * step;
      const y0 = -Math.floor((Ly * NEG) / step) * step;
      const y1 = nY * step;
      for (let gx = x0; gx <= x1 + 0.5; gx += step) {
        const p1 = project(gx, y0, 0);
        const p2 = project(gx, y1, 0);
        gridLines.push(
          <line key={`gx-${gx}`} x1={p1.u} y1={p1.v} x2={p2.u} y2={p2.v} stroke={gridColor} strokeWidth={1} opacity={0.22} />
        );
      }
      for (let gy = y0; gy <= y1 + 0.5; gy += step) {
        const q1 = project(x0, gy, 0);
        const q2 = project(x1, gy, 0);
        gridLines.push(
          <line key={`gy-${gy}`} x1={q1.u} y1={q1.v} x2={q2.u} y2={q2.v} stroke={gridColor} strokeWidth={1} opacity={0.22} />
        );
      }
    }

    // Ticks and numerical values
    const ticks: React.ReactNode[] = [];
    for (let k = 1; k <= Math.max(nX, nY, nZ); k++) {
      const val = k;
      // Z axis ticks
      const ptZ = project(0, 0, k * step);
      if (k <= nZ) ticks.push(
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
      if (showNumbers && k <= nZ) {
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
      if (k <= nX) ticks.push(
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
      if (showNumbers && k <= nX) {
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
      if (k <= nY) ticks.push(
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
      if (showNumbers && k <= nY) {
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


/* ------------------------------------------------------------------------------------------------ */

/** Oblique projection of a 3D point (screen offsets from the origin). */
function projectRaw(x: number, y: number, z: number, yaw: number, pitch: number): [number, number] {
  const u = -x * Math.cos(yaw) + y * Math.sin(yaw);
  const v = x * Math.sin(yaw) * Math.sin(pitch) + y * Math.cos(yaw) * Math.sin(pitch) - z * Math.cos(pitch);
  return [u, v];
}

/**
 * Chooses independent axis lengths and the origin so the projected figure
 * (axes, negative parts and ground grid) fills a w × h box with room for labels.
 */
function fitAxes3d(w: number, h: number, yaw: number, pitch: number, grid: boolean, font: number) {
  const NEG = 0.7;
  const m = font * 1.6 + 6;
  const W = Math.max(20, w - 2 * m);
  const H = Math.max(20, h - 2 * m);

  const bounds = (lx: number, ly: number, lz: number) => {
    const pts: [number, number, number][] = [
      [lx, 0, 0], [-lx * NEG, 0, 0], [0, ly, 0], [0, -ly * NEG, 0], [0, 0, lz], [0, 0, -lz * NEG],
    ];
    if (grid) for (const gx of [lx, -lx * NEG]) for (const gy of [ly, -ly * NEG]) pts.push([gx, gy, 0]);
    let minU = 0, maxU = 0, minV = 0, maxV = 0;
    for (const [x, y, z] of pts) {
      const [u, v] = projectRaw(x, y, z, yaw, pitch);
      minU = Math.min(minU, u); maxU = Math.max(maxU, u);
      minV = Math.min(minV, v); maxV = Math.max(maxV, v);
    }
    return { minU, maxU, minV, maxV };
  };

  // Search the axis proportions (z = 1) that best match the box, mildly preferring equal axes.
  let best = { score: -Infinity, lx: 1, ly: 1, s: 1 };
  for (let i = 0; i <= 24; i++) {
    for (let j = 0; j <= 24; j++) {
      const lx = 0.35 * Math.pow(10, i / 24);
      const ly = 0.35 * Math.pow(10, j / 24);
      const b = bounds(lx, ly, 1);
      const bw = b.maxU - b.minU || 1e-6;
      const bh = b.maxV - b.minV || 1e-6;
      const sc = Math.min(W / bw, H / bh);
      const fill = ((sc * bw) / W) * ((sc * bh) / H);
      const score = fill - 0.04 * (Math.abs(Math.log(lx)) + Math.abs(Math.log(ly)) + Math.abs(Math.log(lx / ly)));
      if (score > best.score) best = { score, lx, ly, s: sc };
    }
  }

  const Lx = best.lx * best.s;
  const Ly = best.ly * best.s;
  const Lz = best.s;
  const b = bounds(Lx, Ly, Lz);
  const O = { x: w / 2 - (b.minU + b.maxU) / 2, y: h / 2 - (b.minV + b.maxV) / 2 };
  return { O, Lx, Ly, Lz };
}
