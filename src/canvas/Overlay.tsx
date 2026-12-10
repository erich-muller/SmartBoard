import { useState } from 'react';
import type { CSSProperties } from 'react';
import { useBoard, selectPage, findElement } from '../store/board';
import { aabb, unionBoxes } from '../model/geometry';
import { freehandPath } from '../lib/freehand';
import { bezierNodesToPath } from '../lib/curves';
import type { BoardElement, Point } from '../model/types';
import type { ResizeDir } from '../sdk/types';
import { getElementDef } from '../core/registry';
import { elementHandles } from '../interaction/select';
import { ElementView } from './ElementView';

const ALL_DIRS: ResizeDir[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];

function resizeDirsFor(els: BoardElement[]): ResizeDir[] {
  if (els.length !== 1) return ALL_DIRS;
  const el = els[0];
  const def = getElementDef(el.type);
  if (!def || def.resize === 'none') return [];
  if (def.resizeHandles) return def.resizeHandles(el);
  if (def.resize === 'text') return ['nw', 'ne', 'e', 'se', 'sw', 'w'];
  return ALL_DIRS;
}

function boxStyle(b: { x: number; y: number; w: number; h: number }, rotation = 0): CSSProperties {
  return {
    left: b.x,
    top: b.y,
    width: b.w,
    height: b.h,
    transform: rotation ? `rotate(${rotation}deg)` : undefined,
  };
}

export function SelectionOverlay() {
  const tool = useBoard((s) => s.tool);
  const selectedIds = useBoard((s) => s.selectedIds);
  const elements = useBoard((s) => selectPage(s).elements);
  const editingId = useBoard((s) => s.editingId);
  const interactingId = useBoard((s) => s.interactingId);
  const vertexEditId = useBoard((s) => s.vertexEditId);
  const guides = useBoard((s) => s.guides);
  const dragging = useBoard((s) => s.draft?.kind === 'label');

  const sel = new Set(selectedIds);
  const els = elements.filter((e) => sel.has(e.id));
  const locked = els.some((e) => e.locked);
  const showHandles =
    (tool === 'select' || tool === 'text') && !editingId && !interactingId && !vertexEditId && !locked;

  let frame: React.ReactNode = null;
  if (els.length && !vertexEditId) {
    const single = els.length === 1 ? els[0] : null;
    const def = single ? getElementDef(single.type) : undefined;
    const style = single ? boxStyle(single, single.rotation) : boxStyle(unionBoxes(els.map(aabb))!);
    const custom = single && showHandles ? elementHandles(single) : [];
    frame = (
      <>
        {!single && els.map((e) => <div key={e.id} className="sel-outline" style={boxStyle(e, e.rotation)} />)}
        <div className={`sel-frame${editingId ? ' is-editing' : ''}${locked ? ' is-locked' : ''}`} style={style}>
          {showHandles && (
            <>
              {(!single || def?.rotatable !== false) && (
                <>
                  <div className="sel-rot-stem" />
                  <div className="sel-handle sel-rot" data-handle="rot" title="Girar (Shift: 15°)" />
                </>
              )}
              {resizeDirsFor(els).map((h) => (
                <div key={h} className={`sel-handle h-${h}`} data-handle={h} />
              ))}
              {custom.map((h) => (
                <div
                  key={h.id}
                  className={`sel-handle custom-handle variant-${h.variant ?? 'round'}`}
                  data-handle={`custom:${h.id}`}
                  title={h.title}
                  style={{ left: h.x, top: h.y, cursor: h.cursor }}
                >
                  {h.label && !dragging && (
                    <span className="handle-label" style={single?.rotation ? { transform: `rotate(${-single.rotation}deg)` } : undefined}>
                      {h.label}
                    </span>
                  )}
                </div>
              ))}
            </>
          )}
        </div>
      </>
    );
  }

  return (
    <div className="overlay">
      {frame}
      <VertexEditor />
      {guides.map((g, i) => (
        <div
          key={i}
          className={`snap-guide snap-${g.axis}`}
          style={g.axis === 'x' ? { left: g.pos, top: g.from, height: g.to - g.from } : { top: g.pos, left: g.from, width: g.to - g.from }}
        />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------ */
/*                                          Vertex editor                                            */
/* ------------------------------------------------------------------------------------------------ */

function rotateDelta(dx: number, dy: number, angleDeg: number) {
  if (!angleDeg) return { dx, dy };
  const rad = (-angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return { dx: dx * cos - dy * sin, dy: dx * sin + dy * cos };
}

interface RightAngle {
  corner: Point;
  leg1: Point;
  leg2: Point;
}

function angleAt(a: Point, b: Point, c: Point) {
  const v1 = { x: a.x - b.x, y: a.y - b.y };
  const v2 = { x: c.x - b.x, y: c.y - b.y };
  const d1 = Math.hypot(v1.x, v1.y);
  const d2 = Math.hypot(v2.x, v2.y);
  if (d1 < 1e-2 || d2 < 1e-2) return null;
  const cos = (v1.x * v2.x + v1.y * v2.y) / (d1 * d2);
  return (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
}

/** Snaps a vertex so it forms a right angle with its neighbours when close to one. */
function snapVertex(curr: Point, prev: Point, next: Point, threshold = 7): { point: Point; snap: RightAngle | null } {
  let { x, y } = curr;
  if (Math.abs(x - prev.x) < 7) x = prev.x;
  if (Math.abs(y - prev.y) < 7) y = prev.y;
  if (Math.abs(x - next.x) < 7) x = next.x;
  if (Math.abs(y - next.y) < 7) y = next.y;
  const round = (p: Point) => ({ x: +p.x.toFixed(2), y: +p.y.toFixed(2) });

  const atCurr = angleAt(prev, { x, y }, next);
  if (atCurr !== null && Math.abs(atCurr - 90) < threshold) {
    return { point: round({ x, y }), snap: { corner: { x, y }, leg1: prev, leg2: next } };
  }
  // Right angle at a neighbour: project the vertex on the perpendicular through it.
  for (const [pivot, other] of [[prev, next], [next, prev]] as const) {
    const base = { x: other.x - pivot.x, y: other.y - pivot.y };
    const cur = { x: x - pivot.x, y: y - pivot.y };
    const db = Math.hypot(base.x, base.y);
    const dc = Math.hypot(cur.x, cur.y);
    if (db < 1e-2 || dc < 1e-2) continue;
    const ang = (Math.acos(Math.max(-1, Math.min(1, (base.x * cur.x + base.y * cur.y) / (db * dc)))) * 180) / Math.PI;
    if (Math.abs(ang - 90) < threshold) {
      const perp = { x: -base.y / db, y: base.x / db };
      const proj = cur.x * perp.x + cur.y * perp.y;
      const pt = round({ x: pivot.x + perp.x * proj, y: pivot.y + perp.y * proj });
      return { point: pt, snap: { corner: pivot, leg1: pt, leg2: other } };
    }
  }
  return { point: round({ x, y }), snap: null };
}

function RightAngleMarker({ snap }: { snap: RightAngle }) {
  const { corner, leg1, leg2 } = snap;
  const d1 = Math.hypot(leg1.x - corner.x, leg1.y - corner.y) || 1;
  const d2 = Math.hypot(leg2.x - corner.x, leg2.y - corner.y) || 1;
  const size = 14;
  const u1 = { x: ((leg1.x - corner.x) / d1) * size, y: ((leg1.y - corner.y) / d1) * size };
  const u2 = { x: ((leg2.x - corner.x) / d2) * size, y: ((leg2.y - corner.y) / d2) * size };
  return (
    <svg className="right-angle-marker" overflow="visible">
      <path
        d={`M${corner.x + u1.x},${corner.y + u1.y} L${corner.x + u1.x + u2.x},${corner.y + u1.y + u2.y} L${corner.x + u2.x},${corner.y + u2.y}`}
      />
    </svg>
  );
}

function VertexEditor() {
  const vertexEditId = useBoard((s) => s.vertexEditId);
  const el = useBoard((s) => (s.vertexEditId ? selectPage(s).elements.find((e) => e.id === s.vertexEditId) : undefined));
  const [snap, setSnap] = useState<RightAngle | null>(null);

  if (!vertexEditId || !el) return null;
  const spec = getElementDef(el.type)?.vertices;
  if (!spec) return null;

  const pts = spec.get(el);
  const closed = spec.closed(el);
  const n = pts.length;
  const update = (patch: Partial<BoardElement>) => useBoard.getState().updateElements([el.id], patch);
  const normalize = () => {
    const live = findElement(el.id);
    const norm = live && spec.normalize?.(live);
    if (norm) update(norm);
  };

  const removeVertex = (i: number) => {
    const live = findElement(el.id);
    if (!live) return;
    const list = [...spec.get(live)];
    if (list.length <= spec.min) return;
    list.splice(i, 1);
    useBoard.getState().pushHistory();
    update(spec.set(live, list));
    normalize();
  };

  const insertVertex = (i: number, p: Point) => {
    const live = findElement(el.id);
    if (!live) return;
    const list = [...spec.get(live)];
    list.splice(i + 1, 0, { x: +p.x.toFixed(2), y: +p.y.toFixed(2) });
    useBoard.getState().pushHistory();
    update(spec.set(live, list));
    normalize();
  };

  const startDrag = (i: number, e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (e.altKey) return removeVertex(i);
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);
    const zoom = useBoard.getState().zoom;
    const sx = e.clientX;
    const sy = e.clientY;
    const startPt = { ...pts[i] };
    const prev = pts[(i - 1 + n) % n];
    const next = pts[(i + 1) % n];
    const canSnap = spec.snapRightAngles && (closed || (i > 0 && i < n - 1));
    useBoard.getState().pushHistory();

    const onMove = (mv: PointerEvent) => {
      const { dx, dy } = rotateDelta((mv.clientX - sx) / zoom, (mv.clientY - sy) / zoom, el.rotation || 0);
      let pt: Point = { x: +(startPt.x + dx).toFixed(2), y: +(startPt.y + dy).toFixed(2) };
      if (canSnap && !mv.altKey) {
        const r = snapVertex(pt, prev, next);
        pt = r.point;
        setSnap(r.snap);
      }
      const live = findElement(el.id);
      if (!live) return;
      const list = [...spec.get(live)];
      list[i] = pt;
      update(spec.set(live, list));
    };
    const onUp = (up: PointerEvent) => {
      target.releasePointerCapture(up.pointerId);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      setSnap(null);
      normalize();
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return (
    <div
      className="vertex-edit-layer"
      style={{ ...boxStyle(el, el.rotation), transformOrigin: '50% 50%' }}
    >
      {snap && <RightAngleMarker snap={snap} />}
      {pts.map((pt, i) => (
        <div
          key={i}
          className="vertex-dot"
          style={{ left: pt.x, top: pt.y }}
          title="Arraste para mover · duplo clique para remover"
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
            removeVertex(i);
          }}
          onDoubleClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            removeVertex(i);
          }}
          onPointerDown={(e) => startDrag(i, e)}
        />
      ))}
      {pts.map((pt, i) => {
        if (!closed && i === n - 1) return null;
        const next = pts[(i + 1) % n];
        const mid = { x: (pt.x + next.x) / 2, y: (pt.y + next.y) / 2 };
        return (
          <div
            key={`mid-${i}`}
            className="vertex-mid-dot"
            style={{ left: mid.x, top: mid.y }}
            title="Adicionar ponto"
            onPointerDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
              insertVertex(i, mid);
            }}
          />
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------ */
/*                                              Drafts                                               */
/* ------------------------------------------------------------------------------------------------ */

export function DraftLayer() {
  const draft = useBoard((s) => s.draft);
  if (!draft) return null;

  switch (draft.kind) {
    case 'stroke': {
      const d = freehandPath(draft.points, {
        size: draft.style.strokeWidth,
        thinning: draft.thinning,
        simulatePressure: draft.simulatePressure,
        last: false,
      });
      return (
        <svg className="draft-svg" overflow="visible" style={{ opacity: draft.style.opacity }}>
          <path d={d} fill={draft.style.stroke} />
        </svg>
      );
    }

    case 'preview':
      return (
        <div className="draft-preview">
          <ElementView el={draft.element} editing={false} interacting={false} />
        </div>
      );

    case 'path': {
      const d = bezierNodesToPath([...draft.nodes, { x: draft.current.x, y: draft.current.y }], draft.closed);
      return (
        <svg className="draft-svg" overflow="visible" style={{ opacity: draft.style.opacity }}>
          <path
            d={d}
            fill={draft.closed && draft.style.fill !== 'transparent' ? draft.style.fill : 'none'}
            stroke={draft.style.stroke}
            strokeWidth={draft.style.strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {draft.nodes.map((nd, i) => (
            <circle key={i} className="draft-node" cx={nd.x} cy={nd.y} r={4.5} />
          ))}
          <circle className="draft-node is-current" cx={draft.current.x} cy={draft.current.y} r={4.5} />
        </svg>
      );
    }

    case 'marquee':
      return <div className="marquee" style={boxStyle(draft)} />;

    case 'lasso': {
      if (draft.points.length < 2) return null;
      const d = `M ${draft.points.map((p) => `${p.x} ${p.y}`).join(' L ')} Z`;
      return (
        <svg className="draft-svg lasso-path" overflow="visible">
          <path d={d} />
        </svg>
      );
    }

    case 'eraser':
      return (
        <div
          className="eraser-cursor"
          style={{ left: draft.x - draft.r, top: draft.y - draft.r, width: draft.r * 2, height: draft.r * 2 }}
        />
      );

    case 'label':
      return (
        <div className="drag-label" style={{ left: draft.x, top: draft.y }}>
          {draft.text}
        </div>
      );

    default:
      return null;
  }
}
