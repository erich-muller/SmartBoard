import type { BoardElement } from '../../model/types';

export type Vessel = 'beaker' | 'erlenmeyer' | 'round-flask' | 'volumetric' | 'cylinder' | 'test-tube';

export interface GlasswareElement extends BoardElement {
  type: 'glassware';
  vessel: Vessel;
  /** Nominal capacity in mL. */
  capacity: number;
  /** Liquid volume in mL. */
  volume: number;
  liquid: string;
  showScale: boolean;
}

export interface AtomElement extends BoardElement {
  type: 'atom';
  protons: number;
  neutrons: number;
  electrons: number;
  symbol?: string;
  elementName?: string;
  showLabels?: boolean;
  fontSize?: number;
  particleSize?: number;
}

export interface ElementCardElement extends BoardElement {
  type: 'element-card';
  z: number;
  showName: boolean;
  showMass: boolean;
  colored: boolean;
}

export interface EquationElement extends BoardElement {
  type: 'equation';
  /** mhchem notation, e.g. `2H2 + O2 -> 2H2O`. */
  equation: string;
}
