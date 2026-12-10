import { useState } from 'react';
import type { ReactNode } from 'react';
import { Circle, X } from 'lucide-react';
import { useBoard } from '../../../store/board';
import { uid } from '../../../model/defaults';
import { resolveToolStyle } from '../../../sdk/api';
import type { BoardElement, Point } from '../../../model/types';
import type { ShapeElement, StrokeElement } from '../../basic/types';
import { PX_PER_CM, RULER_H, useInstruments } from './store';

/* ------------------------------------------------------------------------------------------------ */
/*                                              Helpers                                              */
/* ------------------------------------------------------------------------------------------------ */

const DEG = 180 / Math.PI;
const norm360 = (a: number) => ((a % 360) + 360) % 360;
const cm = (px: number) => (px / PX_PER_CM).toLocaleString('pt-BR', { maximumFractionDigits: 1, minimumFractionDigits: 1 });

/** Snaps to multiples of 15° when within 2°. */
function snap15(deg: number) {
  const s = Math.round(deg / 15) * 15;
  return Math.abs(deg - s) <= 2 ? s : Math.round(deg);
}

/** Converts a pointer position to page coordinates. */
function toPage(e: { clientX: number; clientY: number }): Point {
  const page = document.querySelector('.page') as HTMLElement | null;
  const r = page?.getBoundingClientRect() ?? { left: 0, top: 0 };
  const z = useBoard.getState().zoom;
  return { x: (e.clientX - r.left) / z, y: (e.clientY - r.top) / z };
}

/** Pointer drag in page coordinates. */
function drag(e: React.PointerEvent, move: (p: Point, ev: PointerEvent) => void, end?: () => void) {
  if (e.button !== 0) return;
  e.stopPropagation();
  e.preventDefault();
  const onMove = (ev: PointerEvent) => move(toPage(ev), ev);
  const onUp = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    end?.();
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
}

/** Moves an instrument by its stored top-left/anchor position. */
function moveDrag(e: React.PointerEvent, start: Point, apply: (x: number, y: number) => void) {
  const p0 = toPage(e);
  drag(e, (p) => apply(Math.round(start.x + p.x - p0.x), Math.round(start.y + p.y - p0.y)));
}

const rot = (p: Point, deg: number): Point => {
  const r = deg / DEG;
  return { x: p.x * Math.cos(r) - p.y * Math.sin(r), y: p.x * Math.sin(r) + p.y * Math.cos(r) };
};

type Readout = { at: Point; text: string } | null;

interface DotProps {
  at: Point;
  kind?: 'round' | 'square' | 'diamond' | 'ring';
  cursor?: string;
  title: string;
  color?: string;
  onPointerDown: (e: React.PointerEvent) => void;
}

/** Handle drawn like the element handles of the board (constant size on screen). */
function Dot({ at, kind = 'round', cursor = 'grab', title, color, onPointerDown }: DotProps) {
  return (
    <div
      className={`inst-dot is-${kind}`}
      style={{ left: at.x, top: at.y, cursor, ...(color ? { background: color } : {}) }}
      title={title}
      onPointerDown={onPointerDown}
    />
  );
}

function Bar({ at, children }: { at: Point; children: ReactNode }) {
  return (
    <div className="inst-bar" style={{ left: at.x, top: at.y }} onPointerDown={(e) => e.stopPropagation()}>
      {children}
    </div>
  );
}

function BarButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className="inst-bar-btn" title={label} aria-label={label} onClick={onClick}>
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------------------------------------ */
/*                                              Layer                                                */
/* ------------------------------------------------------------------------------------------------ */

export function GeometricInstruments() {
  const ruler = useInstruments((s) => s.ruler);
  const protractor = useInstruments((s) => s.protractor);
  const compass = useInstruments((s) => s.compass);
  const zoom = useBoard((s) => s.zoom);
  const tool = useBoard((s) => s.tool);
  const [readout, setReadout] = useState<Readout>(null);
  const drawing = tool === 'pen' || tool === 'highlighter';

  return (
    <div className="geometric-instruments-layer">
      {ruler.active && <RulerView drawing={drawing} zoom={zoom} setReadout={setReadout} />}
      {protractor.active && <ProtractorView drawing={drawing} zoom={zoom} setReadout={setReadout} />}
      {compass.active && <CompassView zoom={zoom} setReadout={setReadout} />}
      {readout && (
        <div className="drag-label" style={{ left: readout.at.x, top: readout.at.y }}>
          {readout.text}
        </div>
      )}
    </div>
  );
}

interface ViewProps {
  drawing?: boolean;
  zoom: number;
  setReadout: (r: Readout) => void;
}

/* ------------------------------------------------------------------------------------------------ */
/*                                               Ruler                                               */
/* ------------------------------------------------------------------------------------------------ */

function RulerView({ drawing, zoom, setReadout }: ViewProps) {
  const ruler = useInstruments((s) => s.ruler);
  const update = useInstruments((s) => s.update);
  const { x, y, length: L, rotation } = ruler;
  const H = RULER_H;
  const world = (p: Point) => {
    const r = rot(p, rotation);
    return { x: x + r.x, y: y + r.y };
  };

  // Millimetre ticks along the top edge; numbers every centimetre.
  const mm = PX_PER_CM / 10;
  let ticks = '';
  const labels: ReactNode[] = [];
  for (let i = 0; i * mm <= L; i++) {
    const tx = i * mm;
    const len = i % 10 === 0 ? 16 : i % 5 === 0 ? 11 : 6;
    ticks += `M${tx},0V${len}`;
    if (i % 10 === 0) {
      labels.push(
        <text key={i} x={tx} y={29} textAnchor="middle">
          {i / 10}
        </text>,
      );
    }
  }

  const rotateAround = (e: React.PointerEvent) => {
    const c = world({ x: L / 2, y: H / 2 });
    const a0 = Math.atan2(toPage(e).y - c.y, toPage(e).x - c.x) * DEG;
    const r0 = rotation;
    drag(
      e,
      (p) => {
        const a = Math.atan2(p.y - c.y, p.x - c.x) * DEG;
        const next = norm360(snap15(r0 + a - a0));
        const o = rot({ x: -L / 2, y: -H / 2 }, next);
        update('ruler', { rotation: next, x: c.x + o.x, y: c.y + o.y });
        setReadout({ at: p, text: `${next}°` });
      },
      () => setReadout(null),
    );
  };

  const resize = (e: React.PointerEvent) =>
    drag(
      e,
      (p) => {
        const local = rot({ x: p.x - x, y: p.y - y }, -rotation);
        const next = Math.max(4 * PX_PER_CM, Math.min(30 * PX_PER_CM, Math.round(local.x / mm) * mm));
        update('ruler', { length: next });
        setReadout({ at: p, text: `${cm(next)} cm` });
      },
      () => setReadout(null),
    );

  const stem = 26 / zoom;

  return (
    <div
      className="inst-frame"
      style={{ left: x, top: y, width: L, height: H, transform: `rotate(${rotation}deg)`, transformOrigin: '0 0' }}
    >
      <svg
        className="inst-body"
        width={L}
        height={H}
        style={{ pointerEvents: drawing ? 'none' : 'auto' }}
        onPointerDown={(e) => moveDrag(e, { x, y }, (nx, ny) => update('ruler', { x: nx, y: ny }))}
      >
        <rect className="inst-surface" x={0} y={0} width={L} height={H} rx={3} />
        <path className="inst-ticks" d={ticks} />
        <g className="inst-numbers">{labels}</g>
        <text className="inst-caption" x={L / 2} y={H - 10} textAnchor="middle">
          {rotation}°
        </text>
      </svg>
      <div className="inst-stem" style={{ left: L, top: H / 2, width: stem }} />
      <Dot at={{ x: L + stem, y: H / 2 }} kind="ring" title="Girar" onPointerDown={rotateAround} />
      <Dot at={{ x: L, y: H / 2 }} kind="square" cursor="ew-resize" title="Comprimento" onPointerDown={resize} />
      <Bar at={{ x: 0, y: H / 2 }}>
        <BarButton label="Fechar régua" onClick={() => update('ruler', { active: false })}>
          <X size={13} />
        </BarButton>
      </Bar>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------ */
/*                                            Protractor                                             */
/* ------------------------------------------------------------------------------------------------ */

function ProtractorView({ drawing, zoom, setReadout }: ViewProps) {
  const p = useInstruments((s) => s.protractor);
  const update = useInstruments((s) => s.update);
  const R = p.radius;
  const origin = { x: p.x + R, y: p.y + R };
  /** Local point (origin at the centre, y up) to element coordinates (top-left of the frame). */
  const polar = (deg: number, r: number) => ({ x: R - r * Math.cos(deg / DEG), y: R - r * Math.sin(deg / DEG) });

  let ticks = '';
  const outer: ReactNode[] = [];
  const inner: ReactNode[] = [];
  for (let d = 0; d <= 180; d++) {
    const len = d % 10 === 0 ? 14 : d % 5 === 0 ? 9 : 5;
    const a = polar(d, R);
    const b = polar(d, R - len);
    ticks += `M${a.x.toFixed(1)},${a.y.toFixed(1)}L${b.x.toFixed(1)},${b.y.toFixed(1)}`;
    if (d % 10 === 0 && R >= 120) {
      const t = polar(d, R - 24);
      const u = polar(d, R - 38);
      outer.push(
        <text key={d} x={t.x} y={t.y + 3.5} textAnchor="middle">
          {d}
        </text>,
      );
      inner.push(
        <text key={d} x={u.x} y={u.y + 3} textAnchor="middle">
          {180 - d}
        </text>,
      );
    }
  }

  const rotateAround = (e: React.PointerEvent) => {
    const a0 = Math.atan2(toPage(e).y - origin.y, toPage(e).x - origin.x) * DEG;
    const r0 = p.rotation;
    drag(
      e,
      (q) => {
        const a = Math.atan2(q.y - origin.y, q.x - origin.x) * DEG;
        const next = norm360(snap15(r0 + a - a0));
        update('protractor', { rotation: next });
        setReadout({ at: q, text: `${next}°` });
      },
      () => setReadout(null),
    );
  };

  const resize = (e: React.PointerEvent) =>
    drag(
      e,
      (q) => {
        const local = rot({ x: q.x - origin.x, y: q.y - origin.y }, -p.rotation);
        const r = Math.max(100, Math.min(420, Math.round(Math.abs(local.x))));
        update('protractor', { radius: r, x: origin.x - r, y: origin.y - r });
        setReadout({ at: q, text: `r ${cm(r)} cm` });
      },
      () => setReadout(null),
    );

  const moveArm = (e: React.PointerEvent) =>
    drag(e, (q) => {
      const local = rot({ x: q.x - origin.x, y: q.y - origin.y }, -p.rotation);
      // Local frame: y grows downwards, the scale is the upper half.
      let deg = Math.atan2(-local.y, -local.x) * DEG;
      if (deg < -90) deg = 180;
      deg = Math.max(0, Math.min(180, Math.round(deg)));
      update('protractor', { arm: deg });
    });

  const armEnd = polar(p.arm, R + 10);
  const armTag = polar(p.arm, R + 30 / zoom);
  const stem = 26 / zoom;
  const arc = `M0,${R} A${R},${R} 0 0,1 ${2 * R},${R} Z`;

  return (
    <div
      className="inst-frame"
      style={{
        left: p.x,
        top: p.y,
        width: 2 * R,
        height: R,
        transform: `rotate(${p.rotation}deg)`,
        transformOrigin: `${R}px ${R}px`,
      }}
    >
      <svg
        className="inst-body"
        width={2 * R}
        height={R}
        style={{ pointerEvents: drawing ? 'none' : 'auto' }}
        onPointerDown={(e) => moveDrag(e, { x: p.x, y: p.y }, (nx, ny) => update('protractor', { x: nx, y: ny }))}
      >
        <path className="inst-surface" d={arc} />
        <path className="inst-ticks" d={ticks} />
        <g className="inst-numbers">{outer}</g>
        <g className="inst-numbers is-inner">{inner}</g>
        <path className="inst-mark" d={`M${R - 10},${R}H${R + 10}M${R},${R}V${R - 10}`} />
      </svg>
      <svg className="inst-overlay" width={2 * R} height={R}>
        <line className="inst-arm" x1={R} y1={R} x2={armEnd.x} y2={armEnd.y} />
      </svg>
      <div className="inst-tag" style={{ left: armTag.x, top: armTag.y, rotate: `${-p.rotation}deg` }}>
        {p.arm}°
      </div>
      <Dot at={armEnd} title="Medir ângulo" onPointerDown={moveArm} />
      <div className="inst-stem is-up" style={{ left: R, top: 0, height: stem }} />
      <Dot at={{ x: R, y: -stem }} kind="ring" title="Girar" onPointerDown={rotateAround} />
      <Dot at={{ x: 2 * R, y: R }} kind="square" cursor="ew-resize" title="Raio" onPointerDown={resize} />
      <Bar at={{ x: 0, y: R }}>
        <BarButton label="Fechar transferidor" onClick={() => update('protractor', { active: false })}>
          <X size={13} />
        </BarButton>
      </Bar>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------ */
/*                                              Compass                                              */
/* ------------------------------------------------------------------------------------------------ */

function penStyle() {
  return resolveToolStyle('pen');
}

function CompassView({ zoom, setReadout }: ViewProps) {
  const c = useInstruments((s) => s.compass);
  const update = useInstruments((s) => s.update);
  const addElements = useBoard((s) => s.addElements);
  const ink = useBoard((s) => ({ ...penStyle(), ...s.toolStyles.pen }).stroke);

  const a = c.angle / DEG;
  const needle = { x: c.x, y: c.y };
  const pencil = { x: c.x + c.radius * Math.cos(a), y: c.y + c.radius * Math.sin(a) };

  // Two legs of equal length meeting at the hinge, above the needle–pencil segment.
  const leg = Math.max(130, c.radius * 0.75 + 45);
  const half = c.radius / 2;
  const rise = Math.sqrt(Math.max(25, leg * leg - half * half));
  const mid = { x: (needle.x + pencil.x) / 2, y: (needle.y + pencil.y) / 2 };
  const hinge = { x: mid.x + rise * Math.sin(a), y: mid.y - rise * Math.cos(a) };
  const along = (from: Point, to: Point, t: number) => ({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t });
  const barA = along(hinge, needle, 0.55);
  const barB = along(hinge, pencil, 0.55);
  const barMid = along(barA, barB, 0.5);

  const angleTo = (q: Point) => Math.atan2(q.y - c.y, q.x - c.x) * DEG;

  /** Turns the compass around the needle without drawing. */
  const turn = (e: React.PointerEvent) => {
    const a0 = angleTo(toPage(e));
    const r0 = c.angle;
    drag(
      e,
      (q) => {
        const next = norm360(snap15(r0 + angleTo(q) - a0));
        update('compass', { angle: next });
        setReadout({ at: q, text: `${next}°` });
      },
      () => setReadout(null),
    );
  };

  const spread = (e: React.PointerEvent) =>
    drag(
      e,
      (q) => {
        // The bar handle sits about halfway: project the pointer on the needle→pencil direction.
        const d = (q.x - c.x) * Math.cos(a) + (q.y - c.y) * Math.sin(a);
        let r = Math.max(20, Math.min(480, Math.round(d * 2)));
        // Stick to half centimetres when close.
        const half = Math.round(r / (PX_PER_CM / 2)) * (PX_PER_CM / 2);
        if (Math.abs(r - half) <= 3) r = half;
        update('compass', { radius: r });
        setReadout({ at: q, text: `r ${cm(r)} cm` });
      },
      () => setReadout(null),
    );

  /** Drags the pencil around the needle and draws the arc. */
  const draw = (e: React.PointerEvent) => {
    const style = { ...penStyle(), ...useBoard.getState().toolStyles.pen };
    let last = c.angle;
    let total = 0;
    const pts: number[][] = [[pencil.x, pencil.y, 0.5]];
    const r = c.radius;
    const push = () =>
      useBoard.getState().setDraft({ kind: 'stroke', points: [...pts], style, thinning: 0, simulatePressure: false });
    push();
    drag(
      e,
      (q) => {
        const deg = angleTo(q);
        let delta = deg - last;
        delta = ((delta + 540) % 360) - 180;
        // Fill in points every 2° so fast drags still give a round arc.
        const steps = Math.max(1, Math.ceil(Math.abs(delta) / 2));
        for (let i = 1; i <= steps; i++) {
          const t = (last + (delta * i) / steps) / DEG;
          pts.push([+(c.x + r * Math.cos(t)).toFixed(2), +(c.y + r * Math.sin(t)).toFixed(2), 0.5]);
        }
        last += delta;
        total += delta;
        update('compass', { angle: norm360(Math.round(last)) });
        push();
        setReadout({ at: q, text: `${Math.round(Math.abs(total))}°` });
      },
      () => {
        setReadout(null);
        useBoard.getState().setDraft(null);
        if (Math.abs(total) < 2) return;
        const pad = style.strokeWidth / 2 + 1;
        const xs = pts.map((p) => p[0]);
        const ys = pts.map((p) => p[1]);
        const x0 = Math.min(...xs) - pad;
        const y0 = Math.min(...ys) - pad;
        const w = Math.max(...xs) - Math.min(...xs) + pad * 2;
        const h = Math.max(...ys) - Math.min(...ys) + pad * 2;
        const el: StrokeElement = {
          id: uid(),
          type: 'stroke',
          x: x0,
          y: y0,
          w,
          h,
          baseW: w,
          baseH: h,
          rotation: 0,
          style,
          points: pts.map(([px, py, pr]) => [+(px - x0).toFixed(2), +(py - y0).toFixed(2), pr]),
          thinning: 0,
          simulatePressure: false,
        };
        addElements([el as BoardElement]);
      },
    );
  };

  const fullCircle = () => {
    const style = { ...penStyle(), ...useBoard.getState().toolStyles.pen };
    const el: ShapeElement = {
      id: uid(),
      type: 'shape',
      shape: 'ellipse',
      x: c.x - c.radius,
      y: c.y - c.radius,
      w: c.radius * 2,
      h: c.radius * 2,
      rotation: 0,
      style: { ...style, fill: 'transparent', dash: 'solid' },
    };
    addElements([el as BoardElement]);
  };

  const hit = 16 / zoom;
  const legs = `M${needle.x},${needle.y}L${hinge.x},${hinge.y}L${pencil.x},${pencil.y}`;

  return (
    <>
      <svg className="inst-overlay is-full">
        <circle className="inst-guide" cx={c.x} cy={c.y} r={c.radius} />
        <line className="inst-radius" x1={c.x} y1={c.y} x2={pencil.x} y2={pencil.y} />
        <line className="inst-leg-bar" x1={barA.x} y1={barA.y} x2={barB.x} y2={barB.y} />
        <path className="inst-leg" d={legs} />
        <path
          className="inst-leg-hit"
          d={legs}
          strokeWidth={hit}
          onPointerDown={(e) => moveDrag(e, needle, (nx, ny) => update('compass', { x: nx, y: ny }))}
        />
        <circle className="inst-needle" cx={needle.x} cy={needle.y} r={3} />
      </svg>
      <Dot
        at={needle}
        kind="ring"
        cursor="move"
        title="Ponta seca"
        onPointerDown={(e) => moveDrag(e, needle, (nx, ny) => update('compass', { x: nx, y: ny }))}
      />
      <Dot at={hinge} kind="ring" title="Girar sem traçar" onPointerDown={turn} />
      <Dot at={barMid} kind="diamond" cursor="ew-resize" title="Abertura" onPointerDown={spread} />
      <Dot at={pencil} cursor="crosshair" color={ink} title="Traçar" onPointerDown={draw} />
      <Bar at={{ x: hinge.x + (Math.sin(a) * 34) / zoom, y: hinge.y - (Math.cos(a) * 34) / zoom }}>
        <BarButton label="Traçar círculo" onClick={fullCircle}>
          <Circle size={13} />
        </BarButton>
        <BarButton label="Fechar compasso" onClick={() => update('compass', { active: false })}>
          <X size={13} />
        </BarButton>
      </Bar>
    </>
  );
}
