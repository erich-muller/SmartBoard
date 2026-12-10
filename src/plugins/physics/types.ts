import type { BoardElement, Point } from '../../model/types';
import type { BezierNode } from '../../lib/curves';

export type CircuitKind = 'wire' | 'resistor' | 'battery' | 'bulb' | 'switch' | 'capacitor' | 'voltmeter' | 'ammeter';

export interface CircuitElement extends BoardElement {
  type: 'circuit';
  circuitKind: CircuitKind;
  value: string;
  closed?: boolean;
  lit?: boolean;
  showLabel?: boolean;
  fontSize?: number;
  nodes?: BezierNode[];
}

export type OpticKind = 'mirror-plane' | 'mirror-concave' | 'mirror-convex' | 'lens-converging' | 'lens-diverging';

export interface OpticElement extends BoardElement {
  type: 'optic';
  opticKind: OpticKind;
  focalLength: number;
  showAxis?: boolean;
  showPoints?: boolean;
  fontSize?: number;
}

export type MechanicsKind = 'ground' | 'pulley' | 'spring';

export interface MechanicsElement extends BoardElement {
  type: 'mechanics';
  mechanicsKind: MechanicsKind;
  hatchSpacing?: number;
  hatchLength?: number;
  hatchFlip?: boolean;
  pulleyRadius?: number;
  /** Center of the wheel, element-local. */
  wheelPos?: Point;
  /** Cord ends, element-local. */
  cord1?: Point;
  cord2?: Point;
  coils?: number;
}
