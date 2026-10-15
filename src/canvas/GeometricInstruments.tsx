import React from 'react';
import { X, RotateCw, Circle, Move, Crosshair } from 'lucide-react';
import { useBoard } from '../store/board';
import { uid } from '../model/defaults';
import type { ShapeElement, StrokeElement } from '../model/types';
import { boardApi } from './insert';

function getPageClientOffset(): { left: number; top: number } {
  const pageEl = document.querySelector('.page') as HTMLElement | null;
  if (!pageEl) return { left: 0, top: 0 };
  const r = pageEl.getBoundingClientRect();
  return { left: r.left, top: r.top };
}

export function GeometricInstruments() {
  const instruments = useBoard((s) => s.instruments);
  const updateInstrument = useBoard((s) => s.updateInstrument);
  const centerInstrument = useBoard((s) => s.centerInstrument);
  const addElements = useBoard((s) => s.addElements);
  const toolStyles = useBoard((s) => s.toolStyles);
  const zoom = useBoard((s) => s.zoom);
  const tool = useBoard((s) => s.tool);

  const { ruler, protractor, compass } = instruments;
  const isDrawing = tool === 'pen' || tool === 'highlighter';

  /* -------------------------------------------------------------------------- */
  /*                               1. RÉGUA (RULER)                             */
  /* -------------------------------------------------------------------------- */

  const handleRulerMove = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('.inst-control-btn') || (e.target as HTMLElement).closest('.inst-handle')) {
      return;
    }
    e.stopPropagation();
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);
    const startX = e.clientX;
    const startY = e.clientY;
    const startRulerX = ruler.x;
    const startRulerY = ruler.y;

    const onMove = (mv: PointerEvent) => {
      const dx = (mv.clientX - startX) / zoom;
      const dy = (mv.clientY - startY) / zoom;
      updateInstrument('ruler', {
        x: Math.round(startRulerX + dx),
        y: Math.round(startRulerY + dy),
      });
    };

    const onUp = (up: PointerEvent) => {
      target.releasePointerCapture(up.pointerId);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleRulerRotate = (e: React.PointerEvent) => {
    e.stopPropagation();
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);

    const pageOffset = getPageClientOffset();
    const pivotX = pageOffset.left + ruler.x * zoom;
    const pivotY = pageOffset.top + ruler.y * zoom;

    const startAngle = Math.atan2(e.clientY - pivotY, e.clientX - pivotX);
    const initialRotation = ruler.rotation;

    const onMove = (mv: PointerEvent) => {
      const curAngle = Math.atan2(mv.clientY - pivotY, mv.clientX - pivotX);
      const deltaDeg = ((curAngle - startAngle) * 180) / Math.PI;
      let nextDeg = Math.round((initialRotation + deltaDeg) % 360);
      if (nextDeg < 0) nextDeg += 360;

      // Snap to nearest 15° if close
      const snap15 = Math.round(nextDeg / 15) * 15;
      if (Math.abs(nextDeg - snap15) <= 3) nextDeg = snap15 % 360;

      updateInstrument('ruler', { rotation: nextDeg });
    };

    const onUp = (up: PointerEvent) => {
      target.releasePointerCapture(up.pointerId);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleRulerResize = (e: React.PointerEvent) => {
    e.stopPropagation();
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);

    const pageOffset = getPageClientOffset();
    const pivotX = pageOffset.left + ruler.x * zoom;
    const pivotY = pageOffset.top + ruler.y * zoom;

    const rad = (ruler.rotation * Math.PI) / 180;
    const unitX = Math.cos(rad);
    const unitY = Math.sin(rad);

    const startLen = ruler.length;
    const startProj = ((e.clientX - pivotX) / zoom) * unitX + ((e.clientY - pivotY) / zoom) * unitY;

    const onMove = (mv: PointerEvent) => {
      const curProj = ((mv.clientX - pivotX) / zoom) * unitX + ((mv.clientY - pivotY) / zoom) * unitY;
      const nextLen = Math.max(160, Math.min(1200, Math.round(startLen + (curProj - startProj))));
      updateInstrument('ruler', { length: nextLen });
    };

    const onUp = (up: PointerEvent) => {
      target.releasePointerCapture(up.pointerId);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  /* -------------------------------------------------------------------------- */
  /*                           2. TRANSFERIDOR (PROTRACTOR)                     */
  /* -------------------------------------------------------------------------- */

  const handleProtractorMove = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('.inst-control-btn') || (e.target as HTMLElement).closest('.inst-handle')) {
      return;
    }
    e.stopPropagation();
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);
    const startX = e.clientX;
    const startY = e.clientY;
    const startProtX = protractor.x;
    const startProtY = protractor.y;

    const onMove = (mv: PointerEvent) => {
      const dx = (mv.clientX - startX) / zoom;
      const dy = (mv.clientY - startY) / zoom;
      updateInstrument('protractor', {
        x: Math.round(startProtX + dx),
        y: Math.round(startProtY + dy),
      });
    };

    const onUp = (up: PointerEvent) => {
      target.releasePointerCapture(up.pointerId);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleProtractorRotate = (e: React.PointerEvent) => {
    e.stopPropagation();
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);

    const pageOffset = getPageClientOffset();
    const originX = protractor.x + protractor.radius;
    const originY = protractor.y + protractor.radius;
    const pivotX = pageOffset.left + originX * zoom;
    const pivotY = pageOffset.top + originY * zoom;

    const startAngle = Math.atan2(e.clientY - pivotY, e.clientX - pivotX);
    const initialRotation = protractor.rotation;

    const onMove = (mv: PointerEvent) => {
      const curAngle = Math.atan2(mv.clientY - pivotY, mv.clientX - pivotX);
      const deltaDeg = ((curAngle - startAngle) * 180) / Math.PI;
      let nextDeg = Math.round((initialRotation + deltaDeg) % 360);
      if (nextDeg < 0) nextDeg += 360;

      // Snap to nearest 15°
      const snap15 = Math.round(nextDeg / 15) * 15;
      if (Math.abs(nextDeg - snap15) <= 3) nextDeg = snap15 % 360;

      updateInstrument('protractor', { rotation: nextDeg });
    };

    const onUp = (up: PointerEvent) => {
      target.releasePointerCapture(up.pointerId);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  /* -------------------------------------------------------------------------- */
  /*                              3. COMPASSO (COMPASS)                         */
  /* -------------------------------------------------------------------------- */

  const handleCompassNeedleMove = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('.inst-control-btn') || (e.target as HTMLElement).closest('.inst-handle')) {
      return;
    }
    e.stopPropagation();
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);
    const startX = e.clientX;
    const startY = e.clientY;
    const startCompX = compass.x;
    const startCompY = compass.y;

    const onMove = (mv: PointerEvent) => {
      const dx = (mv.clientX - startX) / zoom;
      const dy = (mv.clientY - startY) / zoom;
      updateInstrument('compass', {
        x: Math.round(startCompX + dx),
        y: Math.round(startCompY + dy),
      });
    };

    const onUp = (up: PointerEvent) => {
      target.releasePointerCapture(up.pointerId);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleCompassRadius = (e: React.PointerEvent) => {
    e.stopPropagation();
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);
    const pageOffset = getPageClientOffset();
    const needleClientX = pageOffset.left + compass.x * zoom;
    const needleClientY = pageOffset.top + compass.y * zoom;

    const onMove = (mv: PointerEvent) => {
      const distPx = Math.hypot(mv.clientX - needleClientX, mv.clientY - needleClientY) / zoom;
      const newRad = Math.max(30, Math.min(420, Math.round(distPx)));
      updateInstrument('compass', { radius: newRad });
    };

    const onUp = (up: PointerEvent) => {
      target.releasePointerCapture(up.pointerId);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleCompassRotatePencil = (e: React.PointerEvent) => {
    e.stopPropagation();
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);
    const pageOffset = getPageClientOffset();
    const needleClientX = pageOffset.left + compass.x * zoom;
    const needleClientY = pageOffset.top + compass.y * zoom;

    const rad0 = (compass.angle * Math.PI) / 180;
    const p0 = {
      x: +(compass.x + compass.radius * Math.cos(rad0)).toFixed(1),
      y: +(compass.y + compass.radius * Math.sin(rad0)).toFixed(1),
    };
    const strokePts: number[][] = [[p0.x, p0.y, 0.5]];
    const penStyle = useBoard.getState().toolStyles.pen;

    useBoard.getState().setDraft({
      kind: 'stroke',
      points: strokePts,
      style: { ...penStyle },
      thinning: 0.6,
      simulatePressure: true,
    });

    const onMove = (mv: PointerEvent) => {
      const angleRad = Math.atan2(mv.clientY - needleClientY, mv.clientX - needleClientX);
      let deg = Math.round((angleRad * 180) / Math.PI);
      if (deg < 0) deg += 360;
      updateInstrument('compass', { angle: deg });

      const ptX = +(compass.x + compass.radius * Math.cos(angleRad)).toFixed(1);
      const ptY = +(compass.y + compass.radius * Math.sin(angleRad)).toFixed(1);
      const last = strokePts[strokePts.length - 1];
      if (Math.hypot(last[0] - ptX, last[1] - ptY) >= 2) {
        strokePts.push([ptX, ptY, 0.5]);
        useBoard.getState().setDraft({
          kind: 'stroke',
          points: strokePts,
          style: { ...penStyle },
          thinning: 0.6,
          simulatePressure: true,
        });
      }
    };

    const onUp = (up: PointerEvent) => {
      target.releasePointerCapture(up.pointerId);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      useBoard.getState().setDraft(null);

      if (strokePts.length > 5) {
        const pad = penStyle.strokeWidth / 2 + 1;
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (const [x, y] of strokePts) {
          minX = Math.min(minX, x);
          minY = Math.min(minY, y);
          maxX = Math.max(maxX, x);
          maxY = Math.max(maxY, y);
        }
        const elX = Math.floor(minX - pad);
        const elY = Math.floor(minY - pad);
        const elW = Math.ceil(maxX - minX + pad * 2);
        const elH = Math.ceil(maxY - minY + pad * 2);
        const strokeEl: StrokeElement = {
          id: uid(),
          type: 'stroke',
          x: elX,
          y: elY,
          w: elW,
          h: elH,
          baseW: elW,
          baseH: elH,
          rotation: 0,
          style: { ...penStyle },
          points: strokePts.map(([px, py, pr]) => [+(px - elX).toFixed(2), +(py - elY).toFixed(2), +pr.toFixed(3)]),
          thinning: 0.6,
          simulatePressure: true,
        };
        addElements([strokeEl], { select: true });
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleDrawCompassCircle = (e: React.MouseEvent | React.PointerEvent) => {
    e.stopPropagation();
    const penStyle = toolStyles.pen;
    const el: ShapeElement = {
      id: uid(),
      type: 'shape',
      shape: 'ellipse',
      x: compass.x - compass.radius,
      y: compass.y - compass.radius,
      w: compass.radius * 2,
      h: compass.radius * 2,
      rotation: 0,
      style: {
        fill: 'transparent',
        stroke: penStyle.stroke,
        strokeWidth: penStyle.strokeWidth,
        dash: penStyle.dash,
        opacity: penStyle.opacity,
        fontSize: 20,
        textColor: '#0f172a',
      },
    };
    addElements([el], { select: true });
  };

  /* ---------------------- Symmetrical Compass Geometry ---------------------- */
  const compAngleRad = (compass.angle * Math.PI) / 180;
  const pencilX = compass.x + compass.radius * Math.cos(compAngleRad);
  const pencilY = compass.y + compass.radius * Math.sin(compAngleRad);

  // Midpoint between needle and pencil
  const midX = (compass.x + pencilX) / 2;
  const midY = (compass.y + pencilY) / 2;

  // Symmetric arm length L
  const armLen = Math.max(130, compass.radius * 0.75 + 45);
  const halfR = compass.radius / 2;
  const hingeH = Math.sqrt(Math.max(25, armLen * armLen - halfR * halfR));

  // Perpendicular unit vector pointing "up"
  const perpX = Math.sin(compAngleRad);
  const perpY = -Math.cos(compAngleRad);

  // Top hinge point H
  const hingeX = midX + hingeH * perpX;
  const hingeY = midY + hingeH * perpY;

  // Crossbar midpoint for radius adjustment handle
  const barT = 0.55; // 55% from hinge to tips
  const barNeedleX = hingeX + (compass.x - hingeX) * barT;
  const barNeedleY = hingeY + (compass.y - hingeY) * barT;
  const barPencilX = hingeX + (pencilX - hingeX) * barT;
  const barPencilY = hingeY + (pencilY - hingeY) * barT;
  const barMidX = (barNeedleX + barPencilX) / 2;
  const barMidY = (barNeedleY + barPencilY) / 2;

  return (
    <div className="geometric-instruments-layer" style={{ pointerEvents: 'none' }}>
      {/* 1. RÉGUA (RULER) */}
      {ruler.active && (
        <div
          className="inst-ruler-wrap"
          style={{
            position: 'absolute',
            left: ruler.x,
            top: ruler.y,
            width: ruler.length,
            height: 70,
            transform: `rotate(${ruler.rotation}deg)`,
            transformOrigin: '0% 0%',
            pointerEvents: isDrawing ? 'none' : 'auto',
          }}
          onPointerDown={!isDrawing ? handleRulerMove : undefined}
        >
          <div className="inst-ruler-body">
            <div className="inst-ruler-ticks">
              {Array.from({ length: Math.floor(ruler.length / 20) + 1 }).map((_, i) => {
                const isCm = i % 2 === 0;
                return (
                  <div
                    key={i}
                    className={`ruler-tick ${isCm ? 'cm' : 'mm'}`}
                    style={{ left: i * 20 }}
                  >
                    {isCm && <span className="ruler-cm-num">{i / 2}</span>}
                  </div>
                );
              })}
            </div>
            <div className="inst-ruler-label">RÉGUA (CM)</div>

            {/* Move handle in the center of the ruler */}
            <div
              className="inst-drag-handle"
              style={{ pointerEvents: 'auto' }}
              onPointerDown={handleRulerMove}
              title="Arrastar e posicionar régua"
            >
              <Move size={12} />
              <span>Mover</span>
            </div>

            {/* Controls (Centralizar, Fechar) */}
            <div className="inst-ruler-controls" style={{ pointerEvents: 'auto' }}>
              <button
                type="button"
                className="inst-control-btn center"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  centerInstrument('ruler', boardApi.viewportCenter());
                }}
                title="Centralizar régua na tela visível"
              >
                <Crosshair size={13} />
              </button>
              <button
                type="button"
                className="inst-control-btn close"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  updateInstrument('ruler', { active: false });
                }}
                title="Fechar régua"
              >
                <X size={14} />
              </button>
            </div>

            {/* Rotate Handle */}
            <div
              className="inst-handle inst-rotate-handle"
              style={{ right: -12, top: 22, pointerEvents: 'auto' }}
              onPointerDown={handleRulerRotate}
              title="Girar régua"
            >
              <RotateCw size={13} />
            </div>

            {/* Resize Length Handle */}
            <div
              className="inst-handle inst-resize-handle"
              style={{ right: -12, top: 48, pointerEvents: 'auto' }}
              onPointerDown={handleRulerResize}
              title="Redimensionar comprimento da régua"
            >
              <Move size={13} />
            </div>
          </div>
        </div>
      )}

      {/* 2. TRANSFERIDOR (PROTRACTOR) */}
      {protractor.active && (
        <div
          className="inst-protractor-wrap"
          style={{
            position: 'absolute',
            left: protractor.x,
            top: protractor.y,
            width: protractor.radius * 2,
            height: protractor.radius + 15,
            transform: `rotate(${protractor.rotation}deg)`,
            transformOrigin: `${protractor.radius}px ${protractor.radius}px`,
            pointerEvents: isDrawing ? 'none' : 'auto',
          }}
          onPointerDown={!isDrawing ? handleProtractorMove : undefined}
        >
          <svg
            className="inst-protractor-svg"
            width={protractor.radius * 2}
            height={protractor.radius + 15}
            viewBox={`0 0 ${protractor.radius * 2} ${protractor.radius + 15}`}
          >
            {/* Semicircle acrylic body */}
            <path
              d={`M0,${protractor.radius} A${protractor.radius},${protractor.radius} 0 0,1 ${protractor.radius * 2},${protractor.radius} Z`}
              className="protractor-body-path"
            />
            {/* Origin center crosshair */}
            <line
              x1={protractor.radius - 12}
              y1={protractor.radius}
              x2={protractor.radius + 12}
              y2={protractor.radius}
              stroke="#2563eb"
              strokeWidth={1.5}
            />
            <line
              x1={protractor.radius}
              y1={protractor.radius - 12}
              x2={protractor.radius}
              y2={protractor.radius + 12}
              stroke="#2563eb"
              strokeWidth={1.5}
            />
            <circle cx={protractor.radius} cy={protractor.radius} r={3} fill="#2563eb" />

            {/* Degree markings every 10 degrees */}
            {Array.from({ length: 19 }).map((_, i) => {
              const deg = i * 10;
              const rad = (deg * Math.PI) / 180;
              const rOut = protractor.radius;
              const rIn = deg % 30 === 0 ? rOut - 18 : deg % 10 === 0 ? rOut - 10 : rOut - 6;
              const x1 = protractor.radius - rOut * Math.cos(rad);
              const y1 = protractor.radius - rOut * Math.sin(rad);
              const x2 = protractor.radius - rIn * Math.cos(rad);
              const y2 = protractor.radius - rIn * Math.sin(rad);

              const textR = rOut - 28;
              const tx = protractor.radius - textR * Math.cos(rad);
              const ty = protractor.radius - textR * Math.sin(rad) + 4;

              return (
                <g key={deg}>
                  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#334155" strokeWidth={deg % 30 === 0 ? 1.5 : 1} />
                  {deg % 30 === 0 && (
                    <text x={tx} y={ty} textAnchor="middle" fontSize={10} fill="#1e293b" fontWeight={700}>
                      {deg}°
                    </text>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Move Handle */}
          <div
            className="inst-drag-handle prot-drag-handle"
            style={{
              position: 'absolute',
              bottom: 4,
              left: protractor.radius - 36,
              pointerEvents: 'auto',
            }}
            onPointerDown={handleProtractorMove}
            title="Arrastar e posicionar transferidor"
          >
            <Move size={12} />
            <span>Mover</span>
          </div>

          {/* Controls */}
          <div
            className="inst-protractor-controls"
            style={{
              position: 'absolute',
              top: 6,
              right: protractor.radius - 36,
              display: 'flex',
              gap: '4px',
              pointerEvents: 'auto',
            }}
          >
            <button
              type="button"
              className="inst-control-btn center"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                centerInstrument('protractor', boardApi.viewportCenter());
              }}
              title="Centralizar transferidor na tela visível"
            >
              <Crosshair size={13} />
            </button>
            <button
              type="button"
              className="inst-control-btn close"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                updateInstrument('protractor', { active: false });
              }}
              title="Fechar transferidor"
            >
              <X size={14} />
            </button>
          </div>

          {/* Rotate Handle */}
          <div
            className="inst-handle inst-rotate-handle"
            style={{ position: 'absolute', top: -14, left: protractor.radius - 12, pointerEvents: 'auto' }}
            onPointerDown={handleProtractorRotate}
            title="Girar transferidor"
          >
            <RotateCw size={13} />
          </div>
        </div>
      )}

      {/* 3. COMPASSO REALISTA (COMPASS) */}
      {compass.active && (
        <div className="inst-compass-layer" style={{ pointerEvents: 'none' }}>
          {/* Compass SVG Lines and Arms */}
          <svg
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: '100%',
              height: '100%',
              overflow: 'visible',
              pointerEvents: 'none',
            }}
          >
            {/* Ghost circle preview */}
            <circle
              cx={compass.x}
              cy={compass.y}
              r={compass.radius}
              fill="rgba(37, 99, 235, 0.03)"
              stroke="#3b82f6"
              strokeWidth={1.5}
              strokeDasharray="4 4"
            />

            {/* Radius line connecting needle to pencil */}
            <line
              x1={compass.x}
              y1={compass.y}
              x2={pencilX}
              y2={pencilY}
              stroke="rgba(100, 116, 139, 0.35)"
              strokeWidth={1}
              strokeDasharray="3 3"
            />

            {/* Adjustable Spreader Crossbar */}
            <line
              x1={barNeedleX}
              y1={barNeedleY}
              x2={barPencilX}
              y2={barPencilY}
              stroke="#64748b"
              strokeWidth={3}
              strokeLinecap="round"
            />

            {/* Symmetrical Arm 1 (Needle Leg from Hinge to Needle) */}
            <line
              x1={hingeX}
              y1={hingeY}
              x2={compass.x}
              y2={compass.y}
              stroke="#475569"
              strokeWidth={5}
              strokeLinecap="round"
            />
            {/* Inner highlight */}
            <line
              x1={hingeX}
              y1={hingeY}
              x2={compass.x}
              y2={compass.y}
              stroke="#94a3b8"
              strokeWidth={2}
              strokeLinecap="round"
            />

            {/* Symmetrical Arm 2 (Pencil Leg from Hinge to Pencil) */}
            <line
              x1={hingeX}
              y1={hingeY}
              x2={pencilX}
              y2={pencilY}
              stroke="#475569"
              strokeWidth={5}
              strokeLinecap="round"
            />
            {/* Inner highlight */}
            <line
              x1={hingeX}
              y1={hingeY}
              x2={pencilX}
              y2={pencilY}
              stroke="#94a3b8"
              strokeWidth={2}
              strokeLinecap="round"
            />

            {/* Top Hinge Knob / Cap */}
            <circle cx={hingeX} cy={hingeY} r={10} fill="#334155" stroke="#94a3b8" strokeWidth={2} />
            <circle cx={hingeX} cy={hingeY} r={4} fill="#e2e8f0" />

            {/* Needle Pin at Anchor (O) */}
            <circle cx={compass.x} cy={compass.y} r={6} fill="#dc2626" stroke="#ffffff" strokeWidth={1.5} />
            <circle cx={compass.x} cy={compass.y} r={2} fill="#ffffff" />

            {/* Pencil Tip Holder & Graphite Point at (P) */}
            <circle cx={pencilX} cy={pencilY} r={7} fill="#2563eb" stroke="#ffffff" strokeWidth={1.5} />
            <circle cx={pencilX} cy={pencilY} r={2.5} fill="#ffffff" />
          </svg>

          {/* Controls bar above Hinge (Centralizar, Traçar, Fechar) */}
          <div
            className="inst-compass-actions"
            style={{
              position: 'absolute',
              left: hingeX - 95,
              top: hingeY - 38,
              display: 'flex',
              gap: '6px',
              pointerEvents: 'auto',
            }}
          >
            <button
              type="button"
              className="inst-action-pill"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={handleDrawCompassCircle}
              title="Traçar círculo completo no quadro"
            >
              <Circle size={13} />
              <span>Traçar Círculo</span>
            </button>
            <button
              type="button"
              className="inst-control-btn center"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                centerInstrument('compass', boardApi.viewportCenter());
              }}
              title="Centralizar compasso na tela visível"
            >
              <Crosshair size={13} />
            </button>
            <button
              type="button"
              className="inst-control-btn close"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                updateInstrument('compass', { active: false });
              }}
              title="Fechar compasso"
            >
              <X size={14} />
            </button>
          </div>

          {/* Move Compass Handle at Hinge */}
          <div
            className="inst-drag-handle"
            style={{
              position: 'absolute',
              left: hingeX,
              top: hingeY + 18,
              transform: 'translate(-50%, -50%)',
              pointerEvents: 'auto',
            }}
            onPointerDown={handleCompassNeedleMove}
            title="Arrastar e posicionar compasso"
          >
            <Move size={11} />
            <span>Mover</span>
          </div>

          {/* Needle Anchor Handle at (x, y) */}
          <div
            style={{
              position: 'absolute',
              left: compass.x - 14,
              top: compass.y - 14,
              width: 28,
              height: 28,
              borderRadius: '50%',
              cursor: 'grab',
              pointerEvents: 'auto',
            }}
            onPointerDown={handleCompassNeedleMove}
            title="Mover ponta seca (âncora) do compasso"
          />

          {/* Radius Adjuster Handle on Crossbar */}
          <div
            className="inst-handle inst-radius-handle"
            style={{
              position: 'absolute',
              left: barMidX - 12,
              top: barMidY - 12,
              pointerEvents: 'auto',
              cursor: 'ew-resize',
            }}
            onPointerDown={handleCompassRadius}
            title={`Ajustar abertura / raio: ${compass.radius}px`}
          >
            <Move size={12} />
          </div>

          {/* Pencil Leg Rotation Handle at (pencilX, pencilY) */}
          <div
            style={{
              position: 'absolute',
              left: pencilX - 16,
              top: pencilY - 16,
              width: 32,
              height: 32,
              borderRadius: '50%',
              border: '2px solid #2563eb',
              background: 'rgba(37, 99, 235, 0.2)',
              cursor: 'crosshair',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              pointerEvents: 'auto',
              boxShadow: '0 2px 8px rgba(37, 99, 235, 0.4)',
              transition: 'transform 0.1s ease',
            }}
            onPointerDown={handleCompassRotatePencil}
            title="Girar o lápis do compasso para traçar arcos ou círculos"
          >
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#2563eb' }} />
          </div>
        </div>
      )}
    </div>
  );
}
