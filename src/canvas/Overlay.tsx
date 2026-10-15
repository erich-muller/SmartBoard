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

function rotateDelta(dx: number, dy: number, angleDeg: number) {
  if (!angleDeg) return { dx, dy };
  const rad = (-angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return {
    dx: dx * cos - dy * sin,
    dy: dx * sin + dy * cos,
  };
}

/** Interactive overlay for freely dragging and inserting vertices on polygons and curves */
function VertexEditOverlay() {
  const vertexEditId = useBoard((s) => s.vertexEditId);
  const elements = useBoard((s) => selectPage(s).elements);
  const updateElements = useBoard((s) => s.updateElements);

  if (!vertexEditId) return null;
  const el = elements.find((e) => e.id === vertexEditId);
  if (!el) return null;

  const wrapStyle: CSSProperties = {
    position: 'absolute',
    left: el.x,
    top: el.y,
    width: el.w,
    height: el.h,
    transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
    transformOrigin: '50% 50%',
    pointerEvents: 'none',
  };

  if (el.type === 'polygon') {
    const poly = el as PolygonElement;
    return (
      <div className="vertex-edit-layer" style={wrapStyle}>
        {poly.points.map((pt, i) => {
          return (
            <div
              key={i}
              className="vertex-dot"
              style={{ left: pt.x, top: pt.y }}
              title={`Vértice ${i + 1} (Arraste para mover)`}
              onPointerDown={(e) => {
                e.stopPropagation();
                const target = e.currentTarget;
                target.setPointerCapture(e.pointerId);
                const zoom = useBoard.getState().zoom;
                const startX = e.clientX;
                const startY = e.clientY;
                const startPt = { ...poly.points[i] };

                const onMove = (mv: PointerEvent) => {
                  const rawDx = (mv.clientX - startX) / zoom;
                  const rawDy = (mv.clientY - startY) / zoom;
                  const { dx, dy } = rotateDelta(rawDx, rawDy, poly.rotation || 0);
                  const curPoly = selectPage(useBoard.getState()).elements.find((x) => x.id === poly.id) as PolygonElement | undefined;
                  const basePts = curPoly?.points ? [...curPoly.points] : [...poly.points];
                  basePts[i] = { x: +(startPt.x + dx).toFixed(2), y: +(startPt.y + dy).toFixed(2) };
                  updateElements([poly.id], { points: basePts });
                };

                const onUp = (up: PointerEvent) => {
                  target.releasePointerCapture(up.pointerId);
                  window.removeEventListener('pointermove', onMove);
                  window.removeEventListener('pointerup', onUp);
                  useBoard.getState().pushHistory();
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
          const mx = (pt.x + next.x) / 2;
          const my = (pt.y + next.y) / 2;
          return (
            <div
              key={`mid-${i}`}
              className="vertex-mid-dot"
              style={{ left: mx, top: my }}
              title="Clique para adicionar vértice"
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                const curPoly = selectPage(useBoard.getState()).elements.find((x) => x.id === poly.id) as PolygonElement | undefined;
                const basePts = curPoly?.points ? [...curPoly.points] : [...poly.points];
                basePts.splice(i + 1, 0, {
                  x: +mx.toFixed(2),
                  y: +my.toFixed(2),
                });
                useBoard.getState().pushHistory();
                updateElements([poly.id], { points: basePts, sides: basePts.length });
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
      <div className="vertex-edit-layer" style={wrapStyle}>
        {bez.nodes.map((node, i) => {
          return (
            <div
              key={i}
              className="vertex-dot bezier-node-dot"
              style={{ left: node.x, top: node.y }}
              title={`Ponto Bézier ${i + 1}`}
              onPointerDown={(e) => {
                e.stopPropagation();
                const target = e.currentTarget;
                target.setPointerCapture(e.pointerId);
                const zoom = useBoard.getState().zoom;
                const startX = e.clientX;
                const startY = e.clientY;
                const startNode = { ...bez.nodes[i] };

                const onMove = (mv: PointerEvent) => {
                  const rawDx = (mv.clientX - startX) / zoom;
                  const rawDy = (mv.clientY - startY) / zoom;
                  const { dx, dy } = rotateDelta(rawDx, rawDy, bez.rotation || 0);
                  const curBez = selectPage(useBoard.getState()).elements.find((x) => x.id === bez.id) as BezierElement | undefined;
                  const baseNodes = curBez?.nodes ? [...curBez.nodes] : [...bez.nodes];
                  baseNodes[i] = { ...startNode, x: +(startNode.x + dx).toFixed(2), y: +(startNode.y + dy).toFixed(2) };
                  updateElements([bez.id], { nodes: baseNodes });
                };

                const onUp = (up: PointerEvent) => {
                  target.releasePointerCapture(up.pointerId);
                  window.removeEventListener('pointermove', onMove);
                  window.removeEventListener('pointerup', onUp);
                  useBoard.getState().pushHistory();
                };

                window.addEventListener('pointermove', onMove);
                window.addEventListener('pointerup', onUp);
              }}
            />
          );
        })}

        {/* Midpoint plus handles to insert new vertices on bezier curves */}
        {bez.nodes.map((node, i) => {
          if (!bez.closed && i === bez.nodes.length - 1) return null;
          const next = bez.nodes[(i + 1) % bez.nodes.length];
          const mx = (node.x + next.x) / 2;
          const my = (node.y + next.y) / 2;
          return (
            <div
              key={`mid-bez-${i}`}
              className="vertex-mid-dot"
              style={{ left: mx, top: my }}
              title="Clique para adicionar ponto à curva"
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                const curBez = selectPage(useBoard.getState()).elements.find((x) => x.id === bez.id) as BezierElement | undefined;
                const baseNodes = curBez?.nodes ? [...curBez.nodes] : [...bez.nodes];
                baseNodes.splice(i + 1, 0, {
                  x: +mx.toFixed(2),
                  y: +my.toFixed(2),
                });
                useBoard.getState().pushHistory();
                updateElements([bez.id], { nodes: baseNodes });
              }}
            >
              +
            </div>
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
              strokeLinecap="round"
            />
            {draft.nodes.map((n, i) => (
              <circle key={i} cx={n.x} cy={n.y} r={5} fill="#2563eb" stroke="#ffffff" strokeWidth={2} />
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
