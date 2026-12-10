import { useSyncExternalStore } from 'react';
import type {
  Command, DropHandler, ElementDef, PanelDef, Plugin, PointSnapper, SnapPhase, ToolDef, Workspace,
} from '../sdk/types';
import type { Point } from '../model/types';

/**
 * Central plugin registry.
 *
 * Element renderers stay registered even when a plugin is disabled, so
 * documents that use them keep rendering. Disabling only hides the plugin's
 * tools, workspaces, panels, commands and snappers.
 */

interface Entry {
  plugin: Plugin;
  enabled: boolean;
  cleanup?: () => void;
}

const entries = new Map<string, Entry>();
const elementDefs = new Map<string, ElementDef<any>>();
const listeners = new Set<() => void>();
let version = 0;

function emit() {
  version++;
  listeners.forEach((l) => l());
}

export function subscribeRegistry(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Re-renders the caller whenever plugins change. Returns a version number. */
export function useRegistry() {
  return useSyncExternalStore(subscribeRegistry, () => version);
}

export function registerPlugin(plugin: Plugin, opts: { enabled?: boolean } = {}) {
  if (entries.has(plugin.id)) unregisterPlugin(plugin.id);
  for (const def of plugin.elements ?? []) elementDefs.set(def.type, def);
  const enabled = plugin.required ? true : opts.enabled ?? true;
  const entry: Entry = { plugin, enabled };
  entries.set(plugin.id, entry);
  if (enabled) startPlugin(entry);
  emit();
}

export function unregisterPlugin(id: string) {
  const entry = entries.get(id);
  if (!entry) return;
  entry.cleanup?.();
  entries.delete(id);
  for (const def of entry.plugin.elements ?? []) {
    if (elementDefs.get(def.type) === def) elementDefs.delete(def.type);
  }
  emit();
}

function startPlugin(entry: Entry) {
  try {
    const cleanup = entry.plugin.setup?.();
    entry.cleanup = typeof cleanup === 'function' ? cleanup : undefined;
  } catch (err) {
    console.error(`[plugins] setup failed for "${entry.plugin.id}"`, err);
  }
}

export function setPluginEnabled(id: string, enabled: boolean) {
  const entry = entries.get(id);
  if (!entry || entry.plugin.required || entry.enabled === enabled) return;
  entry.enabled = enabled;
  if (enabled) startPlugin(entry);
  else {
    entry.cleanup?.();
    entry.cleanup = undefined;
  }
  emit();
}

export function listPlugins(): { plugin: Plugin; enabled: boolean }[] {
  return [...entries.values()].map((e) => ({ plugin: e.plugin, enabled: e.enabled }));
}

function enabledPlugins(): Plugin[] {
  return [...entries.values()].filter((e) => e.enabled).map((e) => e.plugin);
}

/* ------------------------------------------- Lookups ------------------------------------------ */

export function getElementDef(type: string): ElementDef<any> | undefined {
  return elementDefs.get(type);
}

export function listTools(): ToolDef[] {
  return enabledPlugins().flatMap((p) => p.tools ?? []);
}

export function getTool(id: string): ToolDef | undefined {
  for (const p of enabledPlugins()) {
    const t = p.tools?.find((x) => x.id === id);
    if (t) return t;
  }
  return undefined;
}

export function listWorkspaces(): Workspace[] {
  return enabledPlugins()
    .flatMap((p) => p.workspaces ?? [])
    .sort((a, b) => (a.order ?? 100) - (b.order ?? 100));
}

export function listPanels(layer: PanelDef['layer']): PanelDef[] {
  return enabledPlugins().flatMap((p) => p.panels ?? []).filter((x) => x.layer === layer);
}

export function listCommands(): Command[] {
  return enabledPlugins().flatMap((p) => p.commands ?? []);
}

export function snapPoint(p: Point, phase: SnapPhase): Point {
  let out = p;
  for (const plugin of enabledPlugins()) {
    for (const snap of plugin.snappers ?? []) out = snap(out, phase);
  }
  return out;
}

export type { PointSnapper };

export function listDropHandlers(): DropHandler[] {
  return enabledPlugins().flatMap((p) => p.dropHandlers ?? []);
}
