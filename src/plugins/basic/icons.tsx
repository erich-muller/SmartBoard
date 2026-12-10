import { createLucideIcon } from 'lucide-react';

export const RightTriangleIcon = createLucideIcon('right-triangle', [['path', { d: 'M5 4v15h15Z', key: 'rt' }]]);

/** Stroke whose width follows pressure and speed. */
export const TaperedStrokeIcon = createLucideIcon('tapered-stroke', [
  ['path', { d: 'M3 17c3-1 5-9 9-9s5 6 9 3c-3 4-6 1-9-1-3-2-5 5-9 7Z', fill: 'currentColor', strokeWidth: 1, key: 'ts' }],
]);

/** Stroke with constant width. */
export const UniformStrokeIcon = createLucideIcon('uniform-stroke', [
  ['path', { d: 'M3 16c3-1 5-8 9-8s5 6 9 3', key: 'us' }],
]);
