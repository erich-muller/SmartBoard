import * as React from 'react';
import * as jsxRuntime from 'react/jsx-runtime';
import * as lucide from 'lucide-react';
import type { Plugin } from '../sdk/types';
import * as sdk from '../sdk';
import { registerPlugin, setPluginEnabled, unregisterPlugin } from './registry';

/**
 * Plugin bootstrap and user preferences (enabled state and plugins loaded
 * from a URL). External plugins are ES modules whose default export is either
 * a `Plugin` object or a function `(SmartBoard) => Plugin`.
 */

const STORAGE_KEY = 'smartboard:plugins';

interface PluginPrefs {
  disabled: string[];
  external: string[];
}

const sources = new Map<string, string>();

function readPrefs(): PluginPrefs {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    return { disabled: raw.disabled ?? [], external: raw.external ?? [] };
  } catch {
    return { disabled: [], external: [] };
  }
}

function writePrefs(prefs: PluginPrefs) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    /* storage unavailable */
  }
}

/** Runtime API for plugins that are not bundled with the app. */
export const runtime = { ...sdk, React, jsxRuntime, icons: lucide, version: '0.2.0' };

declare global {
  interface Window {
    SmartBoard: typeof runtime;
  }
}

function isPlugin(p: unknown): p is Plugin {
  return !!p && typeof (p as Plugin).id === 'string' && typeof (p as Plugin).name === 'string';
}

export function initPlugins(builtins: Plugin[]) {
  window.SmartBoard = runtime;
  const prefs = readPrefs();
  for (const p of builtins) registerPlugin(p, { enabled: !prefs.disabled.includes(p.id) });
  for (const url of prefs.external) {
    loadPluginFromUrl(url).catch((err) => console.warn(`[plugins] não foi possível carregar ${url}`, err));
  }
}

export async function loadPluginFromUrl(url: string, opts: { persist?: boolean } = {}): Promise<Plugin> {
  const mod = await import(/* @vite-ignore */ url);
  let plugin: unknown = mod.default ?? mod.plugin;
  if (typeof plugin === 'function') plugin = plugin(runtime);
  if (!isPlugin(plugin)) throw new Error('O módulo não exporta um plugin válido (id e name são obrigatórios).');
  const prefs = readPrefs();
  sources.set(plugin.id, url);
  registerPlugin(plugin, { enabled: !prefs.disabled.includes(plugin.id) });
  if (opts.persist && !prefs.external.includes(url)) writePrefs({ ...prefs, external: [...prefs.external, url] });
  return plugin;
}

export function removeExternalPlugin(id: string) {
  const url = sources.get(id);
  unregisterPlugin(id);
  sources.delete(id);
  const prefs = readPrefs();
  writePrefs({ ...prefs, external: prefs.external.filter((u) => u !== url) });
}

export function pluginSource(id: string): string | undefined {
  return sources.get(id);
}

export function togglePlugin(id: string, enabled: boolean) {
  setPluginEnabled(id, enabled);
  const prefs = readPrefs();
  const disabled = new Set(prefs.disabled);
  if (enabled) disabled.delete(id);
  else disabled.add(id);
  writePrefs({ ...prefs, disabled: [...disabled] });
}
