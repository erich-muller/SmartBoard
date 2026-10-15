import { useBoard } from '../../store/board';
import { BASE_STYLE, uid } from '../../model/defaults';
import type { ImageElement, Point } from '../../model/types';
import { boardApi } from '../../canvas/insert';

function placeAtCenter(w: number, h: number, at?: Point) {
  const c = at ?? boardApi.viewportCenter();
  return { x: Math.round(c.x - w / 2), y: Math.round(c.y - h / 2) };
}

function addAndSelect(el: ImageElement) {
  const s = useBoard.getState();
  s.addElements([el], { select: true });
  s.setTool('select');
  s.setSelection([el.id]);
}

/** Inserts a vector SVG diagram (mechanics, circuits, optics) onto the canvas. */
export function insertPhysicsSvg(
  svgDataUri: string,
  w = 360,
  h = 280,
  at?: Point
) {
  const pos = placeAtCenter(w, h, at);
  const imgEl: ImageElement = {
    id: uid(),
    type: 'image',
    ...pos,
    w,
    h,
    rotation: 0,
    style: { ...BASE_STYLE, strokeWidth: 0 },
    src: svgDataUri,
  };
  addAndSelect(imgEl);
}

