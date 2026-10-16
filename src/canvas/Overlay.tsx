import { useState } from 'react';
import type { CSSProperties } from 'react';
import { useBoard, selectPage } from '../store/board';
import { aabb, unionBoxes } from '../model/geometry';
import { freehandPath } from '../lib/freehand';
import { bezierNodesToPath, normalizeElementBounds } from '../lib/curves';
import type { BezierElement, BezierNode, BoardElement, CircuitElement, PlaneElement, Point, PolygonElement } from '../model/types';
import type { HandleId } from '../tools/select';
import { ElementView } from '../elements/ElementView';
import { getOpticFocusX } from '../elements/PhysicsViews';
import { finishActiveBezier, undoLastBezierNode } from '../tools/bezier';
import { finishActiveWire, undoLastWireNode } from '../tools/physics';

const ALL_HANDLES: HandleId[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];

function handlesFor(els: BoardElement[]): HandleId[] {
  if (els.length !== 1) return ALL_HANDLES;
  const el = els[0];
  if (el.type === 'text') return ['nw', 'ne', 'e', 'se', 'sw', 'w'];
  if (el.type === 'shape' && (el.shape === 'line' || el.shape === 'arrow' || el.shape === 'double-arrow')) return ['e', 'w'];
  if (el.type === 'circuit') {
    if ((el as CircuitElement).nodes && (el as CircuitElement).nodes!.length > 2) return ALL_HANDLES;
    return [];
  }
  if (el.type === 'mechanics' && (el.mechanicsKind === 'ground' || el.mechanicsKind === 'spring')) return [];
  if (el.type === 'plane') return ['nw', 'ne', 'se', 'sw'];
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
              {((single?.type === 'circuit' && (!single.nodes || single.nodes.length <= 2)) ||
                (single?.type === 'mechanics' && (single.mechanicsKind === 'ground' || single.mechanicsKind === 'spring'))) && (
                <>
                  <div
                    className="sel-handle linear-end"
                    data-handle="linear-start"
                    title="Mover ponto inicial livremente (arraste para conectar terminal)"
                    style={{
                      left: `0px`,
                      top: `${single.h / 2}px`,
                    }}
                  />
                  <div
                    className="sel-handle linear-end"
                    data-handle="linear-end"
                    title="Mover ponto final livremente (arraste para conectar terminal)"
                    style={{
                      left: `${single.w}px`,
                      top: `${single.h / 2}px`,
                    }}
                  />
                </>
              )}
              {single?.type === 'plane' && (single as PlaneElement).planeKind === 'xyz' && (
                <div
                  className="sel-handle plane-orbit"
                  data-handle="plane-orbit"
                  title="Girar perspectiva 3D (arraste para orbitar e inclinar)"
                  style={{
                    left: `${single.w - 8}px`,
                    top: `8px`,
                  }}
                />
              )}
              {single?.type === 'optic' && single.opticKind !== 'mirror-plane' && (
                <div
                  className="sel-handle optic-focus"
                  data-handle="optic-focus"
                  title="Ajustar Foco e Centro (C = 2F)"
                  style={{
                    left: `${getOpticFocusX(single)}px`,
                    top: `${single.h / 2}px`,
                  }}
                />
              )}
              {single?.type === 'mechanics' && single.mechanicsKind === 'pulley' && (
                <>
                  <div
                    className="sel-handle pulley-cord"
                    data-handle="pulley-cord1"
                    title="Ajustar ponta da corda 1"
                    style={{
                      left: `${(single.cord1 ?? { x: single.w * 0.25, y: single.h }).x}px`,
                      top: `${(single.cord1 ?? { x: single.w * 0.25, y: single.h }).y}px`,
                    }}
                  />
                  <div
                    className="sel-handle pulley-cord"
                    data-handle="pulley-cord2"
                    title="Ajustar ponta da corda 2"
                    style={{
                      left: `${(single.cord2 ?? { x: single.w * 0.75, y: single.h }).x}px`,
                      top: `${(single.cord2 ?? { x: single.w * 0.75, y: single.h }).y}px`,
                    }}
                  />
                </>
              )}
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

interface AngleSnapInfo {
  corner: Point;
  leg1: Point;
  leg2: Point;
}

function snapPolygonVertex(
  curr: Point,
  prev: Point,
  next: Point,
  thresholdDeg = 7
): { point: Point; snap: AngleSnapInfo | null } {
  let x = curr.x;
  let y = curr.y;

  // 1. Orthogonal grid snap with adjacent points
  if (Math.abs(x - prev.x) < 7) x = prev.x;
  if (Math.abs(y - prev.y) < 7) y = prev.y;
  if (Math.abs(x - next.x) < 7) x = next.x;
  if (Math.abs(y - next.y) < 7) y = next.y;

  // 2. Check 90° angle at current vertex
  const v1 = { x: prev.x - x, y: prev.y - y };
  const v2 = { x: next.x - x, y: next.y - y };
  const d1 = Math.hypot(v1.x, v1.y);
  const d2 = Math.hypot(v2.x, v2.y);

  if (d1 > 1e-2 && d2 > 1e-2) {
    const cosAngle = (v1.x * v2.x + v1.y * v2.y) / (d1 * d2);
    const angleDeg = (Math.acos(Math.max(-1, Math.min(1, cosAngle))) * 180) / Math.PI;
    if (Math.abs(angleDeg - 90) < thresholdDeg) {
      if (Math.abs(v1.x) < 12) x = prev.x;
      else if (Math.abs(v1.y) < 12) y = prev.y;
      else if (Math.abs(v2.x) < 12) x = next.x;
      else if (Math.abs(v2.y) < 12) y = next.y;

      return {
        point: { x: +x.toFixed(2), y: +y.toFixed(2) },
        snap: { corner: { x, y }, leg1: prev, leg2: next },
      };
    }
  }

  // 3. Check 90° angle at prev vertex (prev->curr perp to prev->next)
  const uBase = { x: next.x - prev.x, y: next.y - prev.y };
  const uCurr = { x: x - prev.x, y: y - prev.y };
  const dBase = Math.hypot(uBase.x, uBase.y);
  const dCurr = Math.hypot(uCurr.x, uCurr.y);
  if (dBase > 1e-2 && dCurr > 1e-2) {
    const cosAngle = (uBase.x * uCurr.x + uBase.y * uCurr.y) / (dBase * dCurr);
    const angleDeg = (Math.acos(Math.max(-1, Math.min(1, cosAngle))) * 180) / Math.PI;
    if (Math.abs(angleDeg - 90) < thresholdDeg) {
      const perp = { x: -uBase.y / dBase, y: uBase.x / dBase };
      const proj = uCurr.x * perp.x + uCurr.y * perp.y;
      const snappedPt = { x: +(prev.x + perp.x * proj).toFixed(2), y: +(prev.y + perp.y * proj).toFixed(2) };
      return {
        point: snappedPt,
        snap: { corner: prev, leg1: snappedPt, leg2: next },
      };
    }
  }

  // 4. Check 90° angle at next vertex
  const wBase = { x: prev.x - next.x, y: prev.y - next.y };
  const wCurr = { x: x - next.x, y: y - next.y };
  const dwBase = Math.hypot(wBase.x, wBase.y);
  const dwCurr = Math.hypot(wCurr.x, wCurr.y);
  if (dwBase > 1e-2 && dwCurr > 1e-2) {
    const cosAngle = (wBase.x * wCurr.x + wBase.y * wCurr.y) / (dwBase * dwCurr);
    const angleDeg = (Math.acos(Math.max(-1, Math.min(1, cosAngle))) * 180) / Math.PI;
    if (Math.abs(angleDeg - 90) < thresholdDeg) {
      const perp = { x: -wBase.y / dwBase, y: wBase.x / dwBase };
      const proj = wCurr.x * perp.x + wCurr.y * perp.y;
      const snappedPt = { x: +(next.x + perp.x * proj).toFixed(2), y: +(next.y + perp.y * proj).toFixed(2) };
      return {
        point: snappedPt,
        snap: { corner: next, leg1: snappedPt, leg2: prev },
      };
    }
  }

  return { point: { x: +x.toFixed(2), y: +y.toFixed(2) }, snap: null };
}

function RightAngleMarker({ snap }: { snap: AngleSnapInfo }) {
  const { corner, leg1, leg2 } = snap;
  const d1 = Math.hypot(leg1.x - corner.x, leg1.y - corner.y) || 1;
  const d2 = Math.hypot(leg2.x - corner.x, leg2.y - corner.y) || 1;
  const size = 15;
  const u1 = { x: ((leg1.x - corner.x) / d1) * size, y: ((leg1.y - corner.y) / d1) * size };
  const u2 = { x: ((leg2.x - corner.x) / d2) * size, y: ((leg2.y - corner.y) / d2) * size };
  const p1 = { x: corner.x + u1.x, y: corner.y + u1.y };
  const p2 = { x: corner.x + u1.x + u2.x, y: corner.y + u1.y + u2.y };
  const p3 = { x: corner.x + u2.x, y: corner.y + u2.y };

  return (
    <svg
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: '100%',
        height: '100%',
        overflow: 'visible',
        pointerEvents: 'none',
        zIndex: 50,
      }}
    >
      <path
        d={`M${p1.x},${p1.y} L${p2.x},${p2.y} L${p3.x},${p3.y}`}
        fill="rgba(37, 99, 235, 0.2)"
        stroke="#2563eb"
        strokeWidth={2}
      />
      <circle cx={corner.x + (u1.x + u2.x) * 0.45} cy={corner.y + (u1.y + u2.y) * 0.45} r={2} fill="#2563eb" />
    </svg>
  );
}

/** Interactive overlay for freely dragging, removing, and inserting vertices on polygons and curves */
function VertexEditOverlay() {
  const vertexEditId = useBoard((s) => s.vertexEditId);
  const elements = useBoard((s) => selectPage(s).elements);
  const updateElements = useBoard((s) => s.updateElements);
  const [activeSnap, setActiveSnap] = useState<AngleSnapInfo | null>(null);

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
    const n = poly.points.length;

    const handleRemoveVertex = (index: number) => {
      const curPoly = selectPage(useBoard.getState()).elements.find((x) => x.id === poly.id) as PolygonElement | undefined;
      if (!curPoly || curPoly.points.length <= 3) return;
      const basePts = [...curPoly.points];
      basePts.splice(index, 1);
      const updatedEl: PolygonElement = { ...curPoly, points: basePts, sides: basePts.length };
      const norm = normalizeElementBounds(updatedEl);
      useBoard.getState().pushHistory();
      updateElements([poly.id], {
        points: norm ? norm.points : basePts,
        sides: basePts.length,
        ...(norm || {}),
      });
    };

    return (
      <div className="vertex-edit-layer" style={wrapStyle}>
        {activeSnap && <RightAngleMarker snap={activeSnap} />}

        {poly.points.map((pt, i) => {
          return (
            <div
              key={i}
              className="vertex-dot"
              style={{ left: pt.x, top: pt.y }}
              title={`Vértice ${i + 1} (Arraste para mover • Duplo clique ou clique direito para remover)`}
              onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleRemoveVertex(i);
              }}
              onDoubleClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleRemoveVertex(i);
              }}
              onPointerDown={(e) => {
                e.stopPropagation();
                if (e.altKey) {
                  handleRemoveVertex(i);
                  return;
                }
                const target = e.currentTarget;
                target.setPointerCapture(e.pointerId);
                const zoom = useBoard.getState().zoom;
                const startX = e.clientX;
                const startY = e.clientY;
                const startPt = { ...poly.points[i] };
                const prevPt = poly.points[(i - 1 + n) % n];
                const nextPt = poly.points[(i + 1) % n];

                const onMove = (mv: PointerEvent) => {
                  const rawDx = (mv.clientX - startX) / zoom;
                  const rawDy = (mv.clientY - startY) / zoom;
                  const { dx, dy } = rotateDelta(rawDx, rawDy, poly.rotation || 0);

                  const cand = { x: startPt.x + dx, y: startPt.y + dy };
                  const { point: snappedPt, snap } = snapPolygonVertex(cand, prevPt, nextPt);
                  setActiveSnap(snap);

                  const curPoly = selectPage(useBoard.getState()).elements.find((x) => x.id === poly.id) as PolygonElement | undefined;
                  const basePts = curPoly?.points ? [...curPoly.points] : [...poly.points];
                  basePts[i] = snappedPt;
                  updateElements([poly.id], { points: basePts });
                };

                const onUp = (up: PointerEvent) => {
                  target.releasePointerCapture(up.pointerId);
                  window.removeEventListener('pointermove', onMove);
                  window.removeEventListener('pointerup', onUp);
                  setActiveSnap(null);

                  const curPoly = selectPage(useBoard.getState()).elements.find((x) => x.id === poly.id) as PolygonElement | undefined;
                  if (curPoly) {
                    const norm = normalizeElementBounds(curPoly);
                    if (norm) {
                      updateElements([poly.id], norm);
                    }
                  }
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
                const updatedEl: PolygonElement = { ...(curPoly || poly), points: basePts, sides: basePts.length };
                const norm = normalizeElementBounds(updatedEl);
                useBoard.getState().pushHistory();
                updateElements([poly.id], {
                  points: norm?.points || basePts,
                  sides: basePts.length,
                  ...(norm || {}),
                });
              }}
            >
              +
            </div>
          );
        })}
      </div>
    );
  }

  if (el.type === 'bezier' || (el.type === 'circuit' && (el as CircuitElement).circuitKind === 'wire' && (el as CircuitElement).nodes)) {
    const bez = el as any;

    const handleRemoveNode = (index: number) => {
      const curBez = selectPage(useBoard.getState()).elements.find((x) => x.id === bez.id) as BezierElement | undefined;
      if (!curBez || curBez.nodes.length <= 2) return;
      const baseNodes = [...curBez.nodes];
      baseNodes.splice(index, 1);
      const updatedEl: BezierElement = { ...curBez, nodes: baseNodes };
      const norm = normalizeElementBounds(updatedEl);
      useBoard.getState().pushHistory();
      updateElements([bez.id], {
        nodes: norm?.nodes || baseNodes,
        ...(norm || {}),
      });
    };

    return (
      <div className="vertex-edit-layer" style={wrapStyle}>
        {(bez.nodes as BezierNode[]).map((node: BezierNode, i: number) => {
          return (
            <div
              key={i}
              className="vertex-dot bezier-node-dot"
              style={{ left: node.x, top: node.y }}
              title={`Ponto Bézier ${i + 1} (Arraste para mover • Duplo clique ou clique direito para remover)`}
              onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleRemoveNode(i);
              }}
              onDoubleClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleRemoveNode(i);
              }}
              onPointerDown={(e) => {
                e.stopPropagation();
                if (e.altKey) {
                  handleRemoveNode(i);
                  return;
                }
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

                  const curBez = selectPage(useBoard.getState()).elements.find((x) => x.id === bez.id) as BezierElement | undefined;
                  if (curBez) {
                    const norm = normalizeElementBounds(curBez);
                    if (norm) {
                      updateElements([bez.id], norm);
                    }
                  }
                  useBoard.getState().pushHistory();
                };

                window.addEventListener('pointermove', onMove);
                window.addEventListener('pointerup', onUp);
              }}
            />
          );
        })}

        {/* Midpoint plus handles to insert new vertices on bezier curves */}
        {(bez.nodes as BezierNode[]).map((node: BezierNode, i: number) => {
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
                const updatedEl: BezierElement = { ...(curBez || bez), nodes: baseNodes };
                const norm = normalizeElementBounds(updatedEl);
                useBoard.getState().pushHistory();
                updateElements([bez.id], {
                  nodes: norm?.nodes || baseNodes,
                  ...(norm || {}),
                });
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
          {draft.nodes.length >= 1 && (
            <div
              className="draft-curve-hud"
              style={{
                position: 'absolute',
                left: last.x,
                top: last.y - 18,
                transform: 'translate(-50%, -100%)',
                pointerEvents: 'auto',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                background: 'rgba(15, 23, 42, 0.92)',
                backdropFilter: 'blur(8px)',
                padding: '4px 8px',
                borderRadius: '8px',
                boxShadow: '0 4px 14px rgba(0,0,0,0.25)',
                color: '#ffffff',
                fontSize: '12px',
                fontWeight: 500,
                zIndex: 60,
                userSelect: 'none',
              }}
            >
              <button
                type="button"
                style={{
                  background: 'rgba(239, 68, 68, 0.25)',
                  border: '1px solid rgba(239, 68, 68, 0.5)',
                  color: '#fca5a5',
                  padding: '3px 8px',
                  borderRadius: '5px',
                  cursor: 'pointer',
                  fontSize: '11px',
                  fontWeight: 600,
                }}
                title="Desfazer último nó inserido (Tecla Delete, Backspace ou Ctrl+Z)"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  const s = useBoard.getState();
                  if (s.tool === 'bezier') undoLastBezierNode();
                  else undoLastWireNode();
                }}
              >
                ⌫ Desfazer nó
              </button>

              {draft.nodes.length >= 2 && (
                <button
                  type="button"
                  style={{
                    background: 'rgba(34, 197, 94, 0.25)',
                    border: '1px solid rgba(34, 197, 94, 0.5)',
                    color: '#86efac',
                    padding: '3px 8px',
                    borderRadius: '5px',
                    cursor: 'pointer',
                    fontSize: '11px',
                    fontWeight: 600,
                  }}
                  title="Concluir linha/curva (Tecla Enter ou duplo clique)"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    const s = useBoard.getState();
                    if (s.tool === 'bezier') finishActiveBezier();
                    else finishActiveWire();
                  }}
                >
                  ✓ Concluir
                </button>
              )}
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
