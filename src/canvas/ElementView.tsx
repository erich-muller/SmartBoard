import { memo } from 'react';
import type { CSSProperties } from 'react';
import type { BoardElement } from '../model/types';
import { getElementDef } from '../core/registry';

interface ElementViewProps {
  el: BoardElement;
  editing: boolean;
  interacting: boolean;
}

/** Positions an element on the page and delegates rendering to its plugin. */
export const ElementView = memo(function ElementView({ el, editing, interacting }: ElementViewProps) {
  const def = getElementDef(el.type);
  const style: CSSProperties = {
    left: el.x,
    top: el.y,
    width: el.w,
    height: def?.autoHeight ? undefined : el.h,
    transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
    opacity: el.style.opacity,
  };
  const Render = def?.render;
  return (
    <div className={`el el-${el.type.replace(/[^a-z0-9-]/gi, '-')}`} data-element-id={el.id} style={style}>
      {Render ? <Render el={el} editing={editing} interacting={interacting} /> : <MissingElement type={el.type} />}
    </div>
  );
});

/** Shown when a document uses an element whose plugin is not installed. */
function MissingElement({ type }: { type: string }) {
  return (
    <div className="el-missing" title={`Plugin ausente: ${type}`}>
      <span>{type}</span>
    </div>
  );
}

/** Stroke dash pattern shared by vector elements. */
export function dashArray(style: { strokeWidth: number; dash: string }): string | undefined {
  const sw = Math.max(1, style.strokeWidth);
  if (style.dash === 'dashed') return `${sw * 3} ${sw * 2.2}`;
  if (style.dash === 'dotted') return `0.01 ${sw * 2.2}`;
  return undefined;
}
