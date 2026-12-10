/**
 * Public SDK for SmartBoard plugins.
 *
 * Built-in plugins import from here (or from the files it re-exports); the
 * same surface is exposed at runtime as `window.SmartBoard` for plugins that
 * are loaded from a URL. See `docs/PLUGINS.md`.
 */
export * from './types';
export * from './define';
export {
  centeredBox, getElementLabel, insertElement, makeElement, makeElementFromTool, resolveToolProps,
  resolveToolStyle, useToolProps, useToolStyle, viewportCenter, type ElementBox,
} from './api';
export { coalesced, createBoxTool, createChainTool, createPathTool, createSegmentTool, segmentBox, switchHandler } from './tools';
export { useBoard, getPage, findElement, selectPage } from '../store/board';
export { registerPlugin, setPluginEnabled, useRegistry, getElementDef, getTool } from '../core/registry';
export { center, rotatePoint, snapAngle, aabb } from '../model/geometry';
export { BASE_STYLE, INK_COLORS, FILL_COLORS, uid } from '../model/defaults';
export { dashArray } from '../canvas/ElementView';
export { Dialog, FloatingPanel, IconButton, Popover } from '../ui/primitives';
export type { BoardElement, BaseElement, Point, Box, Style, StyleKey } from '../model/types';
