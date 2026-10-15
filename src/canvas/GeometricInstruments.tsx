import React, { useRef } from 'react';
import { X, RotateCw, Circle, Move, Crosshair } from 'lucide-react';
import { useBoard } from '../store/board';
import { uid } from '../model/defaults';
import type { ShapeElement } from '../model/types';
import { boardApi } from './insert';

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

  // Active drag state
  const dragRef = useRef<{
    type: 'ruler-move' | 'ruler-rot' | 'ruler-resize' | 'prot-move' | 'prot-rot' | 'prot-resize' | 'compass-move' | 'compass-needle' | 'compass-pencil' | 'compass-rotate';
    startX: number;
    startY: number;
    startVal: any;
  } | null>(null);

  // Ruler drag handlers
  const handleRulerMove = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('.inst-control-btn')) return;
    e.stopPropagation();
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);
    dragRef.current = {
      type: 'ruler-move',
      startX: e.clientX,
      startY: e.clientY,
      startVal: { x: ruler.x, y: ruler.y },
    };

    const onMove = (mv: PointerEvent) => {
      if (!dragRef.current) return;
      const dx = (mv.clientX - dragRef.current.startX) / zoom;
      const dy = (mv.clientY - dragRef.current.startY) / zoom;
      updateInstrument('ruler', {
        x: dragRef.current.startVal.x + dx,
        y: dragRef.current.startVal.y + dy,
      });
    };

    const onUp = (up: PointerEvent) => {
      dragRef.current = null;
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

    const onMove = (mv: PointerEvent) => {
      // Calculate angle from ruler center to mouse in screen coords
      const rect = target.getBoundingClientRect();
      const cx = rect.left;
      const cy = rect.top;
      const angleRad = Math.atan2(mv.clientY - cy, mv.clientX - cx);
      let angleDeg = Math.round((angleRad * 180) / Math.PI);
      // Snap to 15° if close
      const nearest15 = Math.round(angleDeg / 15) * 15;
      if (Math.abs(angleDeg - nearest15) < 4) angleDeg = nearest15;
      updateInstrument('ruler', { rotation: angleDeg });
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
    const startLen = ruler.length;
    const startX = e.clientX;

    const onMove = (mv: PointerEvent) => {
      const dx = (mv.clientX - startX) / zoom;
      const newLen = Math.max(200, Math.min(1000, startLen + dx));
      updateInstrument('ruler', { length: Math.round(newLen) });
    };

    const onUp = (up: PointerEvent) => {
      target.releasePointerCapture(up.pointerId);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Protractor drag handlers
  const handleProtractorMove = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('.inst-control-btn')) return;
    e.stopPropagation();
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);
    dragRef.current = {
      type: 'prot-move',
      startX: e.clientX,
      startY: e.clientY,
      startVal: { x: protractor.x, y: protractor.y },
    };

    const onMove = (mv: PointerEvent) => {
      if (!dragRef.current) return;
      const dx = (mv.clientX - dragRef.current.startX) / zoom;
      const dy = (mv.clientY - dragRef.current.startY) / zoom;
      updateInstrument('protractor', {
        x: dragRef.current.startVal.x + dx,
        y: dragRef.current.startVal.y + dy,
      });
    };

    const onUp = (up: PointerEvent) => {
      dragRef.current = null;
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

    const onMove = (mv: PointerEvent) => {
      const rect = target.getBoundingClientRect();
      const cx = rect.left;
      const cy = rect.top;
      const angleRad = Math.atan2(mv.clientY - cy, mv.clientX - cx);
      let angleDeg = Math.round((angleRad * 180) / Math.PI);
      const nearest15 = Math.round(angleDeg / 15) * 15;
      if (Math.abs(angleDeg - nearest15) < 4) angleDeg = nearest15;
      updateInstrument('protractor', { rotation: angleDeg });
    };

    const onUp = (up: PointerEvent) => {
      target.releasePointerCapture(up.pointerId);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Compass drag & draw handlers
  const handleCompassMove = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('.inst-control-btn')) return;
    e.stopPropagation();
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);
    dragRef.current = {
      type: 'compass-move',
      startX: e.clientX,
      startY: e.clientY,
      startVal: { x: compass.x, y: compass.y },
    };

    const onMove = (mv: PointerEvent) => {
      if (!dragRef.current) return;
      const dx = (mv.clientX - dragRef.current.startX) / zoom;
      const dy = (mv.clientY - dragRef.current.startY) / zoom;
      updateInstrument('compass', {
        x: dragRef.current.startVal.x + dx,
        y: dragRef.current.startVal.y + dy,
      });
    };

    const onUp = (up: PointerEvent) => {
      dragRef.current = null;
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
    const startRadius = compass.radius;
    const startX = e.clientX;

    const onMove = (mv: PointerEvent) => {
      const dx = (mv.clientX - startX) / zoom;
      const newRad = Math.max(30, Math.min(350, startRadius + dx));
      updateInstrument('compass', { radius: Math.round(newRad) });
    };

    const onUp = (up: PointerEvent) => {
      target.releasePointerCapture(up.pointerId);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleDrawCompassCircle = () => {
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

  return (
    <div className="geometric-instruments-layer">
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

            {/* Drag Handle (always active to move) */}
            <div
              className="inst-drag-handle"
              style={{ pointerEvents: 'auto' }}
              onPointerDown={handleRulerMove}
              title="Arrastar e posicionar régua"
            >
              <Move size={12} />
              <span>Mover</span>
            </div>

            {/* Controls */}
            <div className="inst-ruler-controls" style={{ pointerEvents: 'auto' }}>
              <button
                type="button"
                className="inst-control-btn center"
                onClick={() => centerInstrument('ruler', boardApi.viewportCenter())}
                title="Centralizar régua na tela visível"
              >
                <Crosshair size={13} />
              </button>
              <button
                type="button"
                className="inst-control-btn close"
                onClick={() => updateInstrument('ruler', { active: false })}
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

          {/* Drag Handle */}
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
              onClick={() => centerInstrument('protractor', boardApi.viewportCenter())}
              title="Centralizar transferidor na tela visível"
            >
              <Crosshair size={13} />
            </button>
            <button
              type="button"
              className="inst-control-btn close"
              onClick={() => updateInstrument('protractor', { active: false })}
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

      {/* 3. COMPASSO (COMPASS) */}
      {compass.active && (
        <div
          className="inst-compass-wrap"
          style={{
            position: 'absolute',
            left: compass.x - compass.radius,
            top: compass.y - 60,
            width: compass.radius * 2,
            height: compass.radius + 70,
            pointerEvents: 'auto',
          }}
          onPointerDown={handleCompassMove}
        >
          <svg
            className="inst-compass-svg"
            width={compass.radius * 2}
            height={compass.radius + 70}
            viewBox={`0 0 ${compass.radius * 2} ${compass.radius + 70}`}
          >
            {/* Compass ghost circle preview */}
            <circle
              cx={compass.radius}
              cy={60}
              r={compass.radius}
              fill="rgba(37, 99, 235, 0.04)"
              stroke="#2563eb"
              strokeWidth={1.5}
              strokeDasharray="4 4"
            />
            {/* Needle center pin (anchor O) */}
            <circle cx={compass.radius} cy={60} r={5} fill="#dc2626" />
            <circle cx={compass.radius} cy={60} r={2} fill="#ffffff" />

            {/* Pencil leg (drawing tip P) */}
            <circle cx={compass.radius * 2} cy={60} r={5} fill="#2563eb" />
            <circle cx={compass.radius * 2} cy={60} r={2} fill="#ffffff" />

            {/* Compass arms */}
            <line x1={compass.radius} y1={60} x2={compass.radius + 15} y2={15} stroke="#475569" strokeWidth={5} strokeLinecap="round" />
            <line x1={compass.radius * 2} y1={60} x2={compass.radius + 15} y2={15} stroke="#475569" strokeWidth={5} strokeLinecap="round" />
            <circle cx={compass.radius + 15} cy={15} r={8} fill="#e2e8f0" stroke="#475569" strokeWidth={2} />
          </svg>

          {/* Compass Actions */}
          <div className="inst-compass-actions" style={{ left: compass.radius - 85, top: -35, display: 'flex', gap: '6px' }}>
            <button
              type="button"
              className="inst-action-pill"
              onClick={handleDrawCompassCircle}
              title="Traçar círculo com o compasso"
            >
              <Circle size={13} />
              <span>Traçar Círculo</span>
            </button>
            <button
              type="button"
              className="inst-control-btn center"
              onClick={() => centerInstrument('compass', boardApi.viewportCenter())}
              title="Centralizar compasso na tela visível"
            >
              <Crosshair size={13} />
            </button>
            <button
              type="button"
              className="inst-control-btn close"
              onClick={() => updateInstrument('compass', { active: false })}
              title="Fechar compasso"
            >
              <X size={14} />
            </button>
          </div>

          {/* Radius adjust handle */}
          <div
            className="inst-handle inst-radius-handle"
            style={{ position: 'absolute', left: compass.radius * 2 - 12, top: 48 }}
            onPointerDown={handleCompassRadius}
            title="Ajustar abertura / raio do compasso"
          >
            <Move size={13} />
          </div>
        </div>
      )}
    </div>
  );
}
