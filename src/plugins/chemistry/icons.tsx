import { createLucideIcon } from 'lucide-react';

export const CylinderIcon = createLucideIcon('graduated-cylinder', [
  ['path', { d: 'M9 3h6M10 3v16M14 3v16', key: 'body' }],
  ['path', { d: 'M7 21h10l-3-2h-4Z', key: 'foot' }],
  ['path', { d: 'M10 8h2M10 12h2M10 16h2', key: 'marks' }],
]);

export const VolumetricFlaskIcon = createLucideIcon('volumetric-flask', [
  ['path', { d: 'M11 2h2M11 2v9.2a5.5 5.5 0 1 0 2 0V2', key: 'flask' }],
  ['path', { d: 'M10 6h4', key: 'ring' }],
]);

export const ElementTileIcon = createLucideIcon('element-tile', [
  ['rect', { x: '4', y: '3', width: '16', height: '18', rx: '2', key: 'tile' }],
  ['path', { d: 'M7 7h2', key: 'z' }],
  ['path', { d: 'M14.5 10.5a3 3 0 1 0 0 4', key: 'symbol' }],
]);
