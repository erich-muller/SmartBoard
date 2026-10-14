import type { CSSProperties } from 'react';
import { useBoard, selectPage } from '../store/board';
import { aabb, unionBoxes } from '../model/geometry';
import { freehandPath } from '../lib/freehand';
import { bezierNodesToPath } from '../lib/curves';
import type { BezierElement, BoardElement, PolygonElement } from '../model/types';
import type { HandleId } from '../tools/select';
import { ElementView } from '../elements/ElementView';

const ALL_HANDLES: HandleId[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];

function handlesFor(els: BoardElement[]): HandleId[] {
  if (els.length !== 1) return ALL_HANDLES;
  const el = els[0];
  if (el.type === 'text') return ['nw', 'ne', 'e', 'se', 'sw', 'w'];
  if (el.type === 'shape' && (el.shape === 'line' || el.shape === 'arrow' || el.shape === 'double-arrow')) return ['e', 'w'];
  return ALL_HANDLES;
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

  const sel = new Set(selectedIds);
  const els = elements.filter((e) => sel.has(e.id));
  const showHandles =
    (tool === 'select' || tool === 'text') &&
    !editingId &&
    !interactingId &&
    !vertexEditId &&
    !els.some((e) => e.locked);

  let frame: React.ReactNode = null;
  if (els.length && !vertexEditId) {
    const single = els.length === 1 ? els[0] : null;
    const style = single ? boxStyle(single, single.rotation) : boxStyle(unionBoxes(els.map(aabb))!);
    frame = (
      <>
        {!single && els.map((e) => <div key={e.id} className="sel-outline" style={boxStyle(e, e.rotation)} />)}
        <div className={`sel-frame${editingId ? ' is-editing' : ''}`} style={style}>
          {showHandles && (
            <>
              <div className="sel-rot-stem" />
              <div className="sel-handle sel-rot" data-handle="rot" title="Girar" />
              {handlesFor(els).map((h) => (
                <div key={h} className={`sel-handle h-${h}`} data-handle={h} />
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
      <VertexEditOverlay />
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

/** Interactive overlay for freely dragging and inserting vertices on polygons and curves */
function VertexEditOverlay() {
  const vertexEditId = useBoard((s) => s.vertexEditId);
  const elements = useBoard((s) => selectPage(s).elements);
  const updateElements = useBoard((s) => s.updateElements);

  if (!vertexEditId) return null;
  const el = elements.find((e) => e.id === vertexEditId);
  if (!el) return null;

  if (el.type === 'polygon') {
    const poly = el as PolygonElement;
    return (
      <div className="vertex-edit-layer">
        {poly.points.map((pt, i) => {
          const vx = poly.x + pt.x;
          const vy = poly.y + pt.y;
          return (
            <div
              key={i}
              className="vertex-dot"
              style={{ left: vx, top: vy }}
              title={`Vértice ${i + 1} (Arraste para mover)`}
              onPointerDown={(e) => {
                e.stopPropagation();
                const target = e.currentTarget;
                target.setPointerCapture(e.pointerId);
                const zoom = useBoard.getState().zoom;
                let lastX = e.clientX;
                let lastY = e.clientY;

                const onMove = (mv: PointerEvent) => {
                  const dx = (mv.clientX - lastX) / zoom;
                  const dy = (mv.clientY - lastY) / zoom;
                  lastX = mv.clientX;
                  lastY = mv.clientY;
                  const newPts = [...poly.points];
                  newPts[i] = { x: newPts[i].x + dx, y: newPts[i].y + dy };
                  updateElements([poly.id], { points: newPts });
                };

                const onUp = (up: PointerEvent) => {
                  target.releasePointerCapture(up.pointerId);
                  window.removeEventListener('pointermove', onMove);
                  window.removeEventListener('pointerup', onUp);
                };

                window.addEventListener('pointermove', onMove);
                window.addEventListener('pointerup', onUp);
              }}
            />
          );
        })}

        {/* Midpoint plus handles to insert new vertices on edges */}
        {poly.points.map((pt, i) => {
          const next = poly.points[(i + 1) % poly.points.length];
          const mx = poly.x + (pt.x + next.x) / 2;
          const my = poly.y + (pt.y + next.y) / 2;
          return (
            <div
              key={`mid-${i}`}
              className="vertex-mid-dot"
              style={{ left: mx, top: my }}
              title="Clique para adicionar vértice"
              onClick={(e) => {
                e.stopPropagation();
                const newPts = [...poly.points];
                newPts.splice(i + 1, 0, {
                  x: (pt.x + next.x) / 2,
                  y: (pt.y + next.y) / 2,
                });
                updateElements([poly.id], { points: newPts, sides: newPts.length });
              }}
            >
              +
            </div>
          );
        })}
      </div>
    );
  }

  if (el.type === 'bezier') {
    const bez = el as BezierElement;
    return (
      <div className="vertex-edit-layer">
        {bez.nodes.map((node, i) => {
          const nx = bez.x + node.x;
          const ny = bez.y + node.y;
          return (
            <div
              key={i}
              className="vertex-dot bezier-node-dot"
              style={{ left: nx, top: ny }}
              title={`Ponto Bézier ${i + 1}`}
              onPointerDown={(e) => {
                e.stopPropagation();
                const target = e.currentTarget;
                target.setPointerCapture(e.pointerId);
                const zoom = useBoard.getState().zoom;
                let lastX = e.clientX;
                let lastY = e.clientY;

                const onMove = (mv: PointerEvent) => {
                  const dx = (mv.clientX - lastX) / zoom;
                  const dy = (mv.clientY - lastY) / zoom;
                  lastX = mv.clientX;
                  lastY = mv.clientY;
                  const newNodes = [...bez.nodes];
                  newNodes[i] = { ...newNodes[i], x: newNodes[i].x + dx, y: newNodes[i].y + dy };
                  updateElements([bez.id], { nodes: newNodes });
                };

                const onUp = (up: PointerEvent) => {
                  target.releasePointerCapture(up.pointerId);
                  window.removeEventListener('pointermove', onMove);
                  window.removeEventListener('pointerup', onUp);
                };

                window.addEventListener('pointermove', onMove);
                window.addEventListener('pointerup', onUp);
              }}
            />
          );
        })}
      </div>
    );
  }

  return null;
}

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

    case 'shapeRecognition': {
      return (
        <div className="draft-shape-recognition-layer">
          <ElementView el={draft.preview} editing={false} interacting={false} />
          <div
            className="shape-snapped-badge"
            style={{ left: draft.preview.x + draft.preview.w / 2, top: draft.preview.y - 12 }}
          >
            Forma reconhecida ✨
          </div>
        </div>
      );
    }

    case 'bezier': {
      const sw = draft.style.strokeWidth;
      const d = bezierNodesToPath(
        [...draft.nodes, { x: draft.current.x, y: draft.current.y }],
        draft.closed,
      );
      const last = draft.nodes[draft.nodes.length - 1] || draft.current;
      return (
        <div className="draft-bezier-container" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
          <svg className="draft-svg" overflow="visible" style={{ opacity: draft.style.opacity }}>
            <path
              d={d}
              fill={draft.closed ? draft.style.fill : 'none'}
              stroke={draft.style.stroke}
              strokeWidth={sw}
              strokeDasharray="6 4"
              strokeLinecap="round"
            />
            {draft.nodes.map((n, i) => (
              <circle key={i} cx={n.x} cy={n.y} r={5} fill="#4f46e5" stroke="#ffffff" strokeWidth={2} />
            ))}
            <circle cx={draft.current.x} cy={draft.current.y} r={6} fill="#06b6d4" stroke="#ffffff" strokeWidth={2} />
          </svg>
          {draft.nodes.length >= 2 && (
            <div
              className="shape-snapped-badge"
              style={{ left: last.x, top: last.y - 12 }}
            >
              Enter ou duplo clique para concluir
            </div>
          )}
        </div>
      );
    }

    case 'marquee':
      return <div className="marquee" style={boxStyle(draft)} />;

    case 'lasso': {
      if (draft.points.length < 2) return null;
      const pts = draft.points;
      const d = `M ${pts[0].x} ${pts[0].y} ` + pts.slice(1).map((p) => `L ${p.x} ${p.y}`).join(' ') + ' Z';
      return (
        <svg className="draft-svg" overflow="visible" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
          <path
            d={d}
            fill="rgba(99, 102, 241, 0.12)"
            stroke="#6366f1"
            strokeWidth={1.5}
            strokeDasharray="5 4"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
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

    case 'rotation':
      return (
        <div className="rotation-badge" style={{ left: draft.x, top: draft.y }}>
          {Math.round(draft.angle)}°
        </div>
      );

    default:
      return null;
  }
}
