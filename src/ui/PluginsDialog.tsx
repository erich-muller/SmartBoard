import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useBoard } from '../store/board';
import { listPlugins, useRegistry } from '../core/registry';
import { loadPluginFromUrl, pluginSource, removeExternalPlugin, togglePlugin } from '../core/plugins';
import { Dialog, IconButton } from './primitives';
import { DIALOGS } from './Header';

export function PluginsDialog() {
  useRegistry();
  const open = useBoard((s) => s.dialog === DIALOGS.plugins);
  const close = () => useBoard.getState().setDialog(null);
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const install = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;
    setLoading(true);
    setError('');
    try {
      await loadPluginFromUrl(url.trim(), { persist: true });
      setUrl('');
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={close} title="Plugins" width={560}>
      <ul className="plugin-list">
        {listPlugins().map(({ plugin, enabled }) => {
          const external = pluginSource(plugin.id);
          return (
            <li key={plugin.id} className="plugin-row">
              <div className="plugin-info">
                <strong>{plugin.name}</strong>
                {plugin.version && <span className="muted"> {plugin.version}</span>}
                {plugin.description && <p className="muted">{plugin.description}</p>}
              </div>
              {external && (
                <IconButton label="Remover" onClick={() => removeExternalPlugin(plugin.id)}>
                  <Trash2 size={15} />
                </IconButton>
              )}
              <button
                type="button"
                role="switch"
                aria-checked={enabled}
                aria-label={`${enabled ? 'Desativar' : 'Ativar'} ${plugin.name}`}
                disabled={plugin.required}
                title={plugin.required ? 'Necessário' : undefined}
                className={`switch${enabled ? ' is-on' : ''}`}
                onClick={() => togglePlugin(plugin.id, !enabled)}
              >
                <span className="switch-track">
                  <span className="switch-thumb" />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <form className="form-row" onSubmit={install}>
        <input
          className="input"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="URL de um plugin (módulo ES)"
          aria-label="URL do plugin"
        />
        <button type="submit" className="btn" disabled={!url.trim() || loading}>
          {loading ? 'Carregando…' : 'Instalar'}
        </button>
      </form>
      {error && <p className="error">{error}</p>}
      <p className="hint">Plugins externos executam código no seu navegador. Instale apenas de fontes confiáveis.</p>
    </Dialog>
  );
}
