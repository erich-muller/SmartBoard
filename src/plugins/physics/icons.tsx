import { createLucideIcon } from 'lucide-react';

/* Schematic icons drawn on Lucide's 24×24 grid so they match the rest of the toolbar. */

export const WireIcon = createLucideIcon('wire', [
  ['path', { d: 'M3 17h5V7h8v10h5', key: 'w' }],
  ['circle', { cx: '3', cy: '17', r: '1', key: 'a' }],
  ['circle', { cx: '21', cy: '17', r: '1', key: 'b' }],
]);

export const ResistorIcon = createLucideIcon('resistor', [
  ['path', { d: 'M2 12h4l1.5-4 3 8 3-8 3 8 1.5-4h4', key: 'r' }],
]);

export const BatteryIcon = createLucideIcon('cell', [
  ['path', { d: 'M2 12h8M14 12h8', key: 'leads' }],
  ['path', { d: 'M10 5v14', key: 'pos' }],
  ['path', { d: 'M14 8.5v7', key: 'neg' }],
]);

export const BulbIcon = createLucideIcon('lamp', [
  ['circle', { cx: '12', cy: '12', r: '6', key: 'c' }],
  ['path', { d: 'M2 12h4M18 12h4M7.8 7.8l8.4 8.4M16.2 7.8l-8.4 8.4', key: 'x' }],
]);

export const SwitchIcon = createLucideIcon('switch', [
  ['path', { d: 'M2 15h5M17 15h5M7 15l9-6', key: 's' }],
  ['circle', { cx: '7', cy: '15', r: '1', key: 'a' }],
  ['circle', { cx: '17', cy: '15', r: '1', key: 'b' }],
]);

export const CapacitorIcon = createLucideIcon('capacitor', [
  ['path', { d: 'M2 12h8M14 12h8M10 6v12M14 6v12', key: 'c' }],
]);

export const VoltmeterIcon = createLucideIcon('voltmeter', [
  ['circle', { cx: '12', cy: '12', r: '7', key: 'c' }],
  ['path', { d: 'M9.5 9 12 15l2.5-6', key: 'v' }],
]);

export const AmmeterIcon = createLucideIcon('ammeter', [
  ['circle', { cx: '12', cy: '12', r: '7', key: 'c' }],
  ['path', { d: 'M9.5 15 12 9l2.5 6M10.3 13h3.4', key: 'a' }],
]);

export const PlaneMirrorIcon = createLucideIcon('plane-mirror', [
  ['path', { d: 'M12 3v18', key: 'm' }],
  ['path', { d: 'M12 6l3-2M12 10l3-2M12 14l3-2M12 18l3-2', key: 'h' }],
]);

export const ConcaveMirrorIcon = createLucideIcon('concave-mirror', [
  ['path', { d: 'M10 3c4 5 4 13 0 18', key: 'm' }],
  ['path', { d: 'M2 12h20', key: 'axis' }],
]);

export const ConvexMirrorIcon = createLucideIcon('convex-mirror', [
  ['path', { d: 'M14 3c-4 5-4 13 0 18', key: 'm' }],
  ['path', { d: 'M2 12h20', key: 'axis' }],
]);

export const ConvergingLensIcon = createLucideIcon('converging-lens', [
  ['path', { d: 'M12 3c3 4 3 14 0 18c-3-4-3-14 0-18Z', key: 'l' }],
  ['path', { d: 'M2 12h20', key: 'axis' }],
]);

export const DivergingLensIcon = createLucideIcon('diverging-lens', [
  ['path', { d: 'M9 3h6c-2 4-2 14 0 18H9c2-4 2-14 0-18Z', key: 'l' }],
  ['path', { d: 'M2 12h20', key: 'axis' }],
]);

export const GroundIcon = createLucideIcon('ground-surface', [
  ['path', { d: 'M2 9h20', key: 's' }],
  ['path', { d: 'M5 9l-3 4M10 9l-3 4M15 9l-3 4M20 9l-3 4', key: 'h' }],
]);

export const SpringIcon = createLucideIcon('spring', [
  ['path', { d: 'M2 12h3l2-5 2 10 2-10 2 10 2-10 2 10 2-5h3', key: 's' }],
]);

export const PulleyIcon = createLucideIcon('pulley', [
  ['path', { d: 'M12 2v4', key: 'mount' }],
  ['circle', { cx: '12', cy: '10', r: '4', key: 'wheel' }],
  ['path', { d: 'M8 10v10M16 10v7', key: 'cords' }],
  ['rect', { x: '14', y: '17', width: '4', height: '4', key: 'mass' }],
]);
