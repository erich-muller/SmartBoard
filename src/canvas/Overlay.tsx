import type { CSSProperties } from 'react';
import { useBoard, selectPage } from '../store/board';
import { aabb, unionBoxes } from '../model/geometry';
import { freehandPath } from '../lib/freehand';
import type { BoardElement } from '../model/types';
import type { HandleId } from '../tools/select';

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
  const guides = useBoard((s) => s.guides);

  const sel = new Set(selectedIds);
  const els = elements.filter((e) => sel.has(e.id));
  const showHandles = tool === 'select' && !editingId && !interactingId && !els.some((e) => e.locked);

  let frame: React.ReactNode = null;
  if (els.length) {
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
    case 'marquee':
      return <div className="marquee" style={boxStyle(draft)} />;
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

