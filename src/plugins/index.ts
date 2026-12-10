import type { Plugin } from '../sdk/types';
import { basicPlugin } from './basic';
import { mathPlugin } from './math';
import { physicsPlugin } from './physics';
import { chemistryPlugin } from './chemistry';

/** Plugins bundled with the app, in toolbar/workspace order. */
export const BUILTIN_PLUGINS: Plugin[] = [basicPlugin, mathPlugin, physicsPlugin, chemistryPlugin];
