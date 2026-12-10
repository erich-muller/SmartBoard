import type { BoardElement } from '../model/types';
import type { ElementDef, Plugin, ToolDef } from './types';

/** Identity helpers: they only exist to give plugin authors type inference. */
export const definePlugin = (plugin: Plugin): Plugin => plugin;
export const defineElement = <E extends BoardElement>(def: ElementDef<E>): ElementDef<E> => def;
export const defineTool = (tool: ToolDef): ToolDef => tool;
