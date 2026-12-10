import { createLucideIcon } from 'lucide-react';

export const ProtractorIcon = createLucideIcon('protractor', [
  ['path', { d: 'M3 18a9 9 0 0 1 18 0Z', key: 'arc' }],
  ['path', { d: 'M12 18 7.5 11', key: 'tick1' }],
  ['path', { d: 'M12 18V12.5', key: 'tick2' }],
  ['path', { d: 'M12 18l4.5-7', key: 'tick3' }],
]);

export const FrustumIcon = createLucideIcon('frustum', [
  ['ellipse', { cx: '12', cy: '6', rx: '5', ry: '2', key: 'top' }],
  ['path', { d: 'M7 6 4 18', key: 'l' }],
  ['path', { d: 'M17 6l3 12', key: 'r' }],
  ['path', { d: 'M4 18a8 2.5 0 0 0 16 0', key: 'base' }],
]);
