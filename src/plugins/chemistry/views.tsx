import { useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import katex from 'katex';
import 'katex/contrib/mhchem';
import type { ElementRenderProps } from '../../sdk/types';
import { findElement, useBoard } from '../../store/board';
import { CATEGORY_COLORS, getElementByZ } from './elementsData';
import { VESSELS, formatVolume, model, niceStep, wallPoints } from './glassware';
import type { ElementCardElement, EquationElement, GlasswareElement } from './types';

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/* ------------------------------------------------------------------------------------------------ */
/*                                             Glassware                                             */
/* ------------------------------------------------------------------------------------------------ */

const toPath = (pts: { x: number; y: number }[]) =>
  pts.map((p, i) => `${i ? 'L' : 'M'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' ');

export function GlasswareView({ el }: ElementRenderProps<GlasswareElement>) {
  const { style } = el;
  const m = model(el);
  const { g } = m;
  const clipId = `glass-${el.id}`;
  const sw = style.strokeWidth;
  const color = style.stroke;

  const pts = wallPoints(g);
  const interior = `${toPath(pts)} Z`;
  // Open rim with a small outward lip.
  const first = pts[0];
  const last = pts[pts.length - 1];
  const wall = `M ${first.x - 3} ${first.y - 2} L ${first.x} ${first.y} ${toPath(pts).slice(1)} L ${last.x + 3} ${last.y - 2}`;

  const volume = Math.max(0, Math.min(el.volume, m.max));
  const level = m.heightOf(volume);
  const rl = g.r(Math.min(level, g.bottom - 0.01));

  const scale = el.showScale ? VESSELS[el.vessel]?.scale ?? 'major' : 'none';
  const font = Math.max(7, Math.min(12, el.w * 0.075));
  const marks: ReactNode[] = [];

  if (el.showScale && scale !== 'none' && scale !== 'ring') {
    const major = niceStep(el.capacity / 5);
    const minor = scale === 'fine' ? major / 5 : major / 2;
    for (let v = minor; v <= el.capacity + 1e-6; v += minor) {
      const y = m.heightOf(v);
      const r = g.r(y);
      const isMajor = Math.abs(v / major - Math.round(v / major)) < 1e-6;
      const len = Math.min(r * (isMajor ? 0.45 : 0.25), isMajor ? 18 : 10);
      const x0 = g.cx - r + sw + 1;
      marks.push(<line key={`m${v}`} x1={x0} y1={y} x2={x0 + len} y2={y} />);
      if (isMajor && r > 10) {
        marks.push(
          <text key={`t${v}`} x={x0 + len + 3} y={y} dominantBaseline="central" fontSize={font} stroke="none" fill={color}>
            {+v.toFixed(1)}
          </text>,
        );
      }
    }
  } else if (el.showScale && scale === 'ring') {
    const r = g.r(g.capY);
    marks.push(<line key="ring" x1={g.cx - r - 2} y1={g.capY} x2={g.cx + r + 2} y2={g.capY} strokeWidth={Math.max(1, sw * 0.8)} />);
  }

  // Nominal capacity printed on the widest part of the body.
  const labelY = scale === 'ring' || el.vessel === 'round-flask' ? g.bottom - (g.bottom - g.capY) * 0.42 : null;

  return (
    <svg className="el-svg" width={el.w} height={el.h} overflow="visible">
      <defs>
        <clipPath id={clipId}>
          <path d={interior} />
        </clipPath>
      </defs>

      {/* Glass tint */}
      <path d={interior} fill="#f8fafc" fillOpacity={0.55} stroke="none" />

      {/* Liquid */}
      {volume > 0 && (
        <g clipPath={`url(#${clipId})`}>
          <rect x={0} y={level} width={el.w} height={el.h - level} fill={el.liquid} fillOpacity={0.5} />
          <line x1={g.cx - rl} y1={level} x2={g.cx + rl} y2={level} stroke={el.liquid} strokeWidth={1.5} />
        </g>
      )}

      {/* Graduation */}
      <g stroke={color} strokeWidth={1} opacity={0.75} fontFamily={FONT}>
        {marks}
        {el.showScale && labelY != null && (
          <text x={g.cx} y={labelY} textAnchor="middle" dominantBaseline="central" fontSize={font} stroke="none" fill={color}>
            {formatVolume(el.capacity)}
          </text>
        )}
      </g>

      {/* Glass */}
      {g.extras.map((d, i) => (
        <path key={i} d={d} fill="#f8fafc" stroke={color} strokeWidth={sw} strokeLinejoin="round" />
      ))}
      <path d={wall} fill="none" stroke={color} strokeWidth={sw} strokeLinejoin="round" strokeLinecap="round" />

      <path d={interior} className="hit-painted" fill="transparent" stroke="transparent" strokeWidth={sw + 10} />
    </svg>
  );
}

/* ------------------------------------------------------------------------------------------------ */
/*                                            Element card                                           */
/* ------------------------------------------------------------------------------------------------ */

export function ElementCardView({ el }: ElementRenderProps<ElementCardElement>) {
  const data = getElementByZ(el.z);
  const { style } = el;
  const accent = el.colored && data ? CATEGORY_COLORS[data.category] : style.stroke;
  const unit = Math.min(el.w, el.h * 0.86) / 100;
  const bg = el.colored && data ? `color-mix(in srgb, ${accent} 12%, white)` : style.fill === 'transparent' ? '#fff' : style.fill;

  return (
    <div
      className="element-card"
      style={{
        border: `${Math.max(1, style.strokeWidth)}px solid ${accent}`,
        background: bg,
        color: style.textColor,
        fontSize: unit * 14,
      }}
    >
      <span className="element-card-z">{el.z}</span>
      <span className="element-card-symbol" style={{ fontSize: unit * 42 }}>
        {data?.symbol ?? '?'}
      </span>
      {el.showName && <span className="element-card-name">{data?.name ?? 'Desconhecido'}</span>}
      {el.showMass && data && <span className="element-card-mass">{data.mass.toLocaleString('pt-BR', { maximumFractionDigits: 3 })}</span>}
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------ */
/*                                         Chemical equation                                         */
/* ------------------------------------------------------------------------------------------------ */

function renderCe(src: string): string {
  try {
    return katex.renderToString(`\\ce{${src}}`, { throwOnError: false, displayMode: false });
  } catch {
    return '';
  }
}

export function EquationView({ el, editing }: ElementRenderProps<EquationElement>) {
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const html = useMemo(() => renderCe(el.equation), [el.equation]);

  // Width and height follow the content; the font size scales the formula.
  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const sync = () => {
      const live = findElement(el.id);
      if (!live) return;
      const w = Math.ceil(box.scrollWidth);
      const h = Math.ceil(box.offsetHeight);
      if (Math.abs(live.w - w) > 0.5 || Math.abs(live.h - h) > 0.5) useBoard.getState().updateElements([el.id], { w, h });
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(box);
    return () => ro.disconnect();
  }, [el.id, editing]);

  useLayoutEffect(() => {
    if (editing) inputRef.current?.focus({ preventScroll: true });
  }, [editing]);

  return (
    <div ref={boxRef} className="equation-box" style={{ fontSize: el.style.fontSize, color: el.style.textColor }}>
      {editing ? (
        <input
          ref={inputRef}
          className="equation-input"
          value={el.equation}
          size={Math.max(8, el.equation.length + 1)}
          spellCheck={false}
          placeholder="2H2 + O2 -> 2H2O"
          onChange={(e) => useBoard.getState().updateElements([el.id], { equation: e.target.value })}
          onBlur={() => useBoard.getState().endEdit()}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === 'Enter' || e.key === 'Escape') useBoard.getState().endEdit();
          }}
        />
      ) : el.equation.trim() ? (
        <span dangerouslySetInnerHTML={{ __html: html }} />
      ) : (
        <span className="md-empty">Equação</span>
      )}
    </div>
  );
}
