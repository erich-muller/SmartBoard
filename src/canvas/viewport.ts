import type { Point } from '../model/types';
import { getPage } from '../store/board';

/** Imperative viewport API, wired up by the mounted `Board`. */
export const viewport = {
  center: (): Point => ({ x: getPage().width / 2, y: 400 }),
  zoomBy: (_factor: number) => {},
  zoomTo: (_zoom: number) => {},
  fit: () => {},
};
