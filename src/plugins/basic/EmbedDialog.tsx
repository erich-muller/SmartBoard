import { useState } from 'react';
import { useBoard } from '../../store/board';
import { Dialog } from '../../ui/primitives';
import { insertEmbed, insertImageSrc, IMAGE_URL_RE, normalizeEmbedUrl } from './insert';

export const EMBED_DIALOG = 'basic.embed';

export function EmbedDialog() {
  const open = useBoard((s) => s.dialog === EMBED_DIALOG);
  const setDialog = useBoard((s) => s.setDialog);
  const [url, setUrl] = useState('');

  const close = () => {
    setDialog(null);
    setUrl('');
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const value = url.trim();
    if (!value) return;
    if (IMAGE_URL_RE.test(normalizeEmbedUrl(value))) insertImageSrc(normalizeEmbedUrl(value));
    else insertEmbed(value);
    close();
  };

  return (
    <Dialog open={open} onClose={close} title="Incorporar página" width={460}>
      <form className="form-row" onSubmit={submit}>
        <input
          autoFocus
          className="input"
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="URL ou código <iframe>"
          aria-label="Endereço da página"
        />
        <button type="submit" className="btn btn-primary" disabled={!url.trim()}>
          Inserir
        </button>
      </form>
      <p className="hint">YouTube, Vimeo, GeoGebra, Desmos, PhET e outros sites que permitem incorporação.</p>
    </Dialog>
  );
}
