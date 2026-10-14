import { useState, useEffect, useRef } from 'react';
import { X, Globe } from 'lucide-react';
import { useBoard } from '../store/board';
import { insertEmbed, insertImageSrc, IMAGE_URL_RE } from '../canvas/insert';

interface PresetEmbed {
  title: string;
  category: string;
  url: string;
}

const PRESETS: PresetEmbed[] = [
  {
    title: 'Desmos Calculadora Gráfica',
    category: 'Matemática',
    url: 'https://www.desmos.com/calculator?embed',
  },
  {
    title: 'GeoGebra Geometria',
    category: 'Matemática',
    url: 'https://www.geogebra.org/geometry',
  },
  {
    title: 'PhET: Circuito Elétrico',
    category: 'Física',
    url: 'https://phet.colorado.edu/sims/html/circuit-construction-kit-dc/latest/circuit-construction-kit-dc_all.html',
  },
  {
    title: 'PhET: Jogo das Frações',
    category: 'Matemática',
    url: 'https://phet.colorado.edu/sims/html/fraction-matcher/latest/fraction-matcher_all.html',
  },
  {
    title: 'Wikipédia em Português',
    category: 'Enciclopédia',
    url: 'https://pt.wikipedia.org/',
  },
];

export function EmbedModal() {
  const dialog = useBoard((s) => s.dialog);
  const setDialog = useBoard((s) => s.setDialog);

  const [url, setUrl] = useState('');
  const dialogRef = useRef<HTMLDialogElement>(null);

  const isOpen = dialog === 'embed';

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (isOpen) {
      if (!el.open) el.showModal();
    } else {
      if (el.open) el.close();
      setUrl('');
    }
  }, [isOpen]);

  const handleDialogClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (e.target === dialogRef.current) {
      setDialog(null);
    }
  };

  const handleInsert = (targetUrl: string) => {
    const clean = targetUrl.trim();
    if (!clean) return;

    if (IMAGE_URL_RE.test(clean)) {
      insertImageSrc(clean);
    } else {
      insertEmbed(clean);
    }
    setDialog(null);
  };

  if (!isOpen) return null;

  return (
    <dialog
      ref={dialogRef}
      className="modal-dialog"
      onClick={handleDialogClick}
      onClose={() => setDialog(null)}
      aria-labelledby="embed-modal-title"
    >
      <div className="modal-content">
        <div className="modal-header">
          <div className="modal-title-with-icon">
            <Globe size={20} className="modal-title-icon" />
            <h2 id="embed-modal-title" className="modal-title">
              Incorporar Página ou Imagem
            </h2>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={() => setDialog(null)}
            title="Fechar"
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <p className="modal-lead">
            Anexe páginas interativas (como calculadoras, simulações ou artigos) ou imagens da internet para interagir diretamente no quadro com os alunos.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleInsert(url);
            }}
            className="embed-form"
          >
            <label className="section-label" htmlFor="embed-url-input">
              Link da página (URL ou código &lt;iframe&gt;)
            </label>
            <div className="embed-input-row">
              <input
                id="embed-url-input"
                type="text"
                placeholder="Ex: https://www.desmos.com/calculator ou link de imagem"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="embed-text-input"
                autoFocus
              />
              <button
                type="submit"
                disabled={!url.trim()}
                className="modal-btn-primary"
              >
                Inserir
              </button>
            </div>
          </form>

          {/* Educational Presets */}
          <div className="modal-section presets-section">
            <label className="section-label">Recursos Educacionais Prontos</label>
            <div className="embed-presets-list">
              {PRESETS.map((item) => (
                <button
                  key={item.url}
                  type="button"
                  className="preset-embed-card"
                  onClick={() => handleInsert(item.url)}
                >
                  <div className="preset-embed-info">
                    <span className="preset-embed-title">{item.title}</span>
                    <span className="preset-embed-badge">{item.category}</span>
                  </div>
                  <span className="preset-embed-action">Adicionar</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="modal-btn-secondary"
            onClick={() => setDialog(null)}
          >
            Cancelar
          </button>
        </div>
      </div>
    </dialog>
  );
}
