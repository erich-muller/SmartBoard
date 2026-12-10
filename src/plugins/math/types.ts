import type { BoardElement } from '../../model/types';

export type SolidKind = 'prism' | 'pyramid' | 'frustum' | 'cylinder' | 'cone' | 'sphere';

export interface SolidElement extends BoardElement {
  type: 'solid';
  solidKind: SolidKind;
  sides: number;
  tiltX: number;
  tiltY: number;
  showHiddenLines: boolean;
}

export type PlaneKind = 'xy' | 'xyz';

export interface PlaneElement extends BoardElement {
  type: 'plane';
  planeKind: PlaneKind;
  gridStep: number;
  showNumbers: boolean;
  showGrid?: boolean;
  fontSize?: number;
  pitch?: number;
  yaw?: number;
}
