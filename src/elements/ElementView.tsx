import { memo, useLayoutEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import type {
  AtomElement, BezierElement, BoardElement, CircuitElement, EmbedElement, ImageElement, MechanicsElement, OpticElement, PlaneElement, PolygonElement, ShapeElement, SolidElement, StrokeElement, Style, TextElement,
} from '../model/types';
import { freehandPath } from '../lib/freehand';
import { MarkdownView } from '../lib/markdown';
import { bezierNodesToPath, polygonPointsToPath } from '../lib/curves';
import { computeSolidPaths } from '../lib/solids3d';
import { useBoard } from '../store/board';
import { CircuitView, OpticView, MechanicsView } from './PhysicsViews';
import { AtomView } from './AtomView';
import { PlaneView } from './PlaneView';

export function dashArray(style: Style): string | undefined {
  const sw = Math.max(1, style.strokeWidth);
  if (style.dash === 'dashed') return `${sw * 3} ${sw * 2.2}`;
  if (style.dash === 'dotted') return `0.01 ${sw * 2.2}`;
  return undefined;
}

/* ---------------------------------- Stroke --------------------------------- */

export function StrokeView({ el }: { el: StrokeElement }) {
  const sx = el.baseW ? el.w / el.baseW : 1;
  const sy = el.baseH ? el.h / el.baseH : 1;
  const pts = sx === 1 && sy === 1 ? el.points : el.points.map(([x, y, p]) => [x * sx, y * sy, p]);
  const d = freehandPath(pts, {
    size: el.style.strokeWidth,
    thinning: el.thinning,
    simulatePressure: el.simulatePressure,
    last: true,
  });
  return (
    <svg className="el-svg" width={el.w} height={el.h} overflow="visible">
      <path d={d} fill={el.style.stroke} stroke="transparent" strokeWidth={14} className="hit-all" />
    </svg>
  );
}

/* ---------------------------------- Shape ---------------------------------- */

export function arrowHead(sw: number) {
  const len = Math.max(14, sw * 3.6);
  return { len, half: len * 0.62 };
}

export function ShapeView({ el }: { el: ShapeElement }) {
  const { w, h, style } = el;
  const sw = style.strokeWidth;
  const hasFill = style.fill !== 'transparent';
  const common = {
    fill: hasFill ? style.fill : 'none',
    stroke: sw > 0 ? style.stroke : 'none',
    strokeWidth: sw,
    strokeDasharray: dashArray(style),
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    vectorEffect: 'non-scaling-stroke' as const,
  };
  const hitClass = hasFill ? 'hit-painted' : 'hit-stroke';
  const hitWidth = Math.max(sw, 1) + 14;

  let shape: React.ReactNode;
  let hit: React.ReactNode;
  switch (el.shape) {
    case 'rect': {
      shape = <rect x={0} y={0} width={w} height={h} {...common} />;
      hit = <rect x={0} y={0} width={w} height={h} className={hitClass} fill="transparent" stroke="transparent" strokeWidth={hitWidth} />;
      break;
    }
    case 'ellipse': {
      shape = <ellipse cx={w / 2} cy={h / 2} rx={w / 2} ry={h / 2} {...common} />;
      hit = <ellipse cx={w / 2} cy={h / 2} rx={w / 2} ry={h / 2} className={hitClass} fill="transparent" stroke="transparent" strokeWidth={hitWidth} />;
      break;
    }
    case 'triangle': {
      const pts = `${w / 2},0 ${w},${h} 0,${h}`;
      shape = <polygon points={pts} {...common} />;
      hit = <polygon points={pts} className={hitClass} fill="transparent" stroke="transparent" strokeWidth={hitWidth} />;
      break;
    }
    case 'right-triangle': {
      const pts = `0,0 ${w},${h} 0,${h}`;
      shape = <polygon points={pts} {...common} />;
      hit = <polygon points={pts} className={hitClass} fill="transparent" stroke="transparent" strokeWidth={hitWidth} />;
      break;
    }
    default: {
      const y = h / 2;
      const { len, half } = arrowHead(sw);
      const heads: string[] = [];
      if (el.shape === 'arrow' || el.shape === 'double-arrow') heads.push(`M${w - len},${y - half} L${w},${y} L${w - len},${y + half}`);
      if (el.shape === 'double-arrow') heads.push(`M${len},${y - half} L0,${y} L${len},${y + half}`);
      shape = (
        <>
          <line x1={0} y1={y} x2={w} y2={y} {...common} fill="none" />
          {heads.map((d) => (
            <path key={d} d={d} {...common} fill="none" strokeDasharray={undefined} />
          ))}
        </>
      );
      hit = <rect x={0} y={0} width={w} height={h} className="hit-painted" fill="transparent" />;
    }
  }
  return (
    <svg className="el-svg" width={w} height={h} overflow="visible">
      {shape}
      {hit}
    </svg>
  );
}

/* ----------------------------------- Text ---------------------------------- */

export function TextView({ el, editing }: { el: TextElement; editing: boolean }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const { style } = el;

  // Keep element height in sync with its content (auto-height text boxes).
  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const sync = () => {
      const h = Math.ceil(box.offsetHeight);
      const cur = useBoard.getState();
      const page = cur.doc.pages.find((p) => p.id === cur.pageId);
      const live = page?.elements.find((e) => e.id === el.id);
      if (live && Math.abs(live.h - h) > 0.5) cur.updateElements([el.id], { h });
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(box);
    return () => ro.disconnect();
  }, [el.id, editing]);

  useLayoutEffect(() => {
    if (!editing) return;
    const ta = areaRef.current;
    if (!ta) return;
    ta.focus({ preventScroll: true });
    ta.setSelectionRange(ta.value.length, ta.value.length);
  }, [editing]);

  const autoSize = () => {
    const ta = areaRef.current;
    if (!ta) return;
    ta.style.height = '0px';
    ta.style.height = `${ta.scrollHeight}px`;
  };
  useLayoutEffect(autoSize, [editing, el.text, el.w, style.fontSize]);

  const boxStyle: CSSProperties = {
    fontSize: style.fontSize,
    color: style.textColor,
    background: style.fill,
    border: style.strokeWidth > 0 ? `${style.strokeWidth}px ${style.dash} ${style.stroke}` : undefined,
  };

  return (
    <div ref={boxRef} className={`text-box${editing ? ' is-editing' : ''}`} style={boxStyle}>
      {editing ? (
        <textarea
          ref={areaRef}
          className="text-editor"
          value={el.text}
          spellCheck
          placeholder="Digite em Markdown ou LaTeX ($...$). Ex: # Título, **negrito**, $\frac{x_1^2}{2}$"
          onChange={(e) => useBoard.getState().updateElements([el.id], { text: e.target.value })}
          onBlur={(e) => {
            if (e.relatedTarget && (e.relatedTarget as HTMLElement).closest('.properties-bar-wrap, .properties-bar, .prop-popover-menu, .prop-dropdown-wrapper')) {
              return;
            }
            useBoard.getState().endEdit();
          }}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) {
              e.preventDefault();
              useBoard.getState().endEdit();
            }
          }}
        />
      ) : el.text.trim() ? (
        <MarkdownView text={el.text} />
      ) : (
        <div className="md md-empty">Texto</div>
      )}
    </div>
  );
}

/* ---------------------------------- Image ---------------------------------- */

export function ImageView({ el }: { el: ImageElement }) {
  const { style } = el;
  return (
    <img
      className="image-el"
      src={el.src}
      alt=""
      draggable={false}
      style={{
        border: style.strokeWidth > 0 ? `${style.strokeWidth}px ${style.dash} ${style.stroke}` : undefined,
      }}
    />
  );
}

/* ---------------------------------- Embed ---------------------------------- */

export function EmbedView({ el, interacting }: { el: EmbedElement; interacting: boolean }) {
  let host = el.url;
  try {
    host = new URL(el.url).host.replace(/^www\./, '');
  } catch {
    /* keep raw url */
  }
  return (
    <div className={`embed${interacting ? ' is-interacting' : ''}`}>
      <div className="embed-bar">
        <span className="embed-dot" />
        <span className="embed-host">{host}</span>
      </div>
      <iframe
        src={el.url}
        title={host}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        allow="fullscreen; clipboard-read; clipboard-write; autoplay; encrypted-media; picture-in-picture"
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-presentation allow-modals allow-downloads"
      />
      {!interacting && <div className="embed-shield" />}
    </div>
  );
}

/* ---------------------------------- Bezier --------------------------------- */

export function BezierView({ el }: { el: BezierElement }) {
  const { style, nodes, closed, w, h } = el;
  const sw = style.strokeWidth;
  const hasFill = closed && style.fill !== 'transparent';
  const d = bezierNodesToPath(nodes, closed);

  return (
    <svg className="el-svg" width={w} height={h} overflow="visible">
      <path
        d={d}
        fill={hasFill ? style.fill : 'none'}
        stroke={sw > 0 ? style.stroke : 'none'}
        strokeWidth={sw}
        strokeDasharray={dashArray(style)}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={d}
        className={hasFill ? 'hit-painted' : 'hit-stroke'}
        fill="transparent"
        stroke="transparent"
        strokeWidth={Math.max(sw, 1) + 14}
      />
    </svg>
  );
}

/* --------------------------------- Polygon --------------------------------- */

export function PolygonView({ el }: { el: PolygonElement }) {
  const { style, points, w, h } = el;
  const sw = style.strokeWidth;
  const hasFill = style.fill !== 'transparent';
  const d = polygonPointsToPath(points);

  return (
    <svg className="el-svg" width={w} height={h} overflow="visible">
      <path
        d={d}
        fill={hasFill ? style.fill : 'none'}
        stroke={sw > 0 ? style.stroke : 'none'}
        strokeWidth={sw}
        strokeDasharray={dashArray(style)}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={d}
        className={hasFill ? 'hit-painted' : 'hit-stroke'}
        fill="transparent"
        stroke="transparent"
        strokeWidth={Math.max(sw, 1) + 14}
      />
    </svg>
  );
}

/* ---------------------------------- Solid ---------------------------------- */

export function SolidView({ el }: { el: SolidElement }) {
  const { style } = el;
  const { visibleFaces, visibleLines, hiddenLines } = computeSolidPaths(el);
  const sw = style.strokeWidth;
  const hasFill = style.fill !== 'transparent';

  return (
    <svg className="el-svg" width={el.w} height={el.h} overflow="visible">
      {/* Semi-transparent faces */}
      {hasFill &&
        visibleFaces.map((d, i) => (
          <path key={`face-${i}`} d={d} fill={style.fill} stroke="none" />
        ))}

      {/* Hidden rear dashed edges */}
      {hiddenLines.map((d, i) => (
        <path
          key={`hid-${i}`}
          d={d}
          fill="none"
          stroke={style.stroke}
          strokeWidth={Math.max(1, sw * 0.75)}
          strokeDasharray="4 4"
          strokeLinecap="round"
          opacity={0.65}
        />
      ))}

      {/* Visible front solid edges */}
      {visibleLines.map((d, i) => (
        <path
          key={`vis-${i}`}
          d={d}
          fill="none"
          stroke={style.stroke}
          strokeWidth={sw}
          strokeDasharray={dashArray(style)}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}

      {/* Click / Pointer hit area */}
      <rect
        x={0}
        y={0}
        width={el.w}
        height={el.h}
        className={hasFill ? 'hit-painted' : 'hit-stroke'}
        fill="transparent"
        stroke="transparent"
        strokeWidth={sw + 12}
      />
    </svg>
  );
}

/* ------------------------------- Element shell ----------------------------- */

interface ElementViewProps {
  el: BoardElement;
  editing: boolean;
  interacting: boolean;
}

export const ElementView = memo(function ElementView({ el, editing, interacting }: ElementViewProps) {
  const style: CSSProperties = {
    left: el.x,
    top: el.y,
    width: el.w,
    height: el.type === 'text' ? undefined : el.h,
    transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
    opacity: el.style.opacity,
  };
  return (
    <div className={`el el-${el.type}`} data-element-id={el.id} style={style}>
      {renderElement(el, editing, interacting)}
    </div>
  );
});

function renderElement(el: BoardElement, editing: boolean, interacting: boolean) {
  switch (el.type) {
    case 'stroke': return <StrokeView el={el} />;
    case 'shape': return <ShapeView el={el} />;
    case 'text': return <TextView el={el} editing={editing} />;
    case 'image': return <ImageView el={el} />;
    case 'embed': return <EmbedView el={el} interacting={interacting} />;
    case 'bezier': return <BezierView el={el} />;
    case 'polygon': return <PolygonView el={el} />;
    case 'solid': return <SolidView el={el} />;
    case 'circuit': return <CircuitView el={el as CircuitElement} />;
    case 'optic': return <OpticView el={el as OpticElement} />;
    case 'mechanics': return <MechanicsView el={el as MechanicsElement} />;
    case 'atom': return <AtomView el={el as AtomElement} />;
    case 'plane': return <PlaneView el={el as PlaneElement} />;
    default: return null;
  }
}

