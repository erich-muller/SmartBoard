import { useState } from 'react';
import { ArrowDown, ArrowUp, Copy, Plus, Trash2 } from 'lucide-react';
import { useBoard, selectPage } from '../store/board';
import { BACKGROUND_COLORS, PAGE_PRESETS, PATTERNS } from '../model/defaults';
import type { PageBackground as Bg } from '../model/types';
import { PageBackground } from '../canvas/PageBackground';
import { Dialog, IconButton } from './primitives';
import { DIALOGS } from './Header';

export function PageDialog() {
  const open = useBoard((s) => s.dialog === DIALOGS.page);
  const page = useBoard(selectPage);
  const pages = useBoard((s) => s.doc.pages);
  const s = useBoard.getState();
  const [tab, setTab] = useState<'page' | 'pages'>('page');

  const setBg = (patch: Partial<Bg>) => s.updatePage(page.id, { background: { ...page.background, ...patch } }, { history: true });

  return (
    <Dialog open={open} onClose={() => s.setDialog(null)} title="Página" width={560}>
      <div className="tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'page'} className={tab === 'page' ? 'is-active' : ''} onClick={() => setTab('page')}>
          Fundo e tamanho
        </button>
        <button type="button" role="tab" aria-selected={tab === 'pages'} className={tab === 'pages' ? 'is-active' : ''} onClick={() => setTab('pages')}>
          Páginas ({pages.length})
        </button>
      </div>

      {tab === 'page' ? (
        <>
          <section className="section">
            <h3 className="section-title">Cor</h3>
            <div className="bg-swatches">
              {BACKGROUND_COLORS.map((bg) => (
                <button
                  key={bg.color}
                  type="button"
                  title={bg.label}
                  aria-label={bg.label}
                  className={`bg-swatch${page.background.color.toLowerCase() === bg.color ? ' is-active' : ''}`}
                  style={{ background: bg.color }}
                  onClick={() => setBg({ color: bg.color })}
                />
              ))}
              <label className="bg-swatch is-custom" title="Personalizada">
                <input type="color" value={/^#[0-9a-f]{6}$/i.test(page.background.color) ? page.background.color : '#ffffff'} onChange={(e) => setBg({ color: e.target.value })} />
              </label>
            </div>
          </section>

          <section className="section">
            <h3 className="section-title">Padrão</h3>
            <div className="pattern-grid">
              {PATTERNS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`pattern-card${page.background.pattern === p.id ? ' is-active' : ''}`}
                  onClick={() => setBg({ pattern: p.id })}
                >
                  <span className="pattern-preview">
                    <PageBackground bg={{ ...page.background, pattern: p.id, spacing: 14 }} width={72} height={44} />
                  </span>
                  <span>{p.label}</span>
                </button>
              ))}
            </div>
            {page.background.pattern !== 'none' && (
              <label className="field is-stacked">
                <span className="field-label">Espaçamento</span>
                <div className="slider">
                  <input type="range" min={12} max={80} step={2} value={page.background.spacing} onChange={(e) => s.updatePage(page.id, { background: { ...page.background, spacing: Number(e.target.value) } })} />
                  <span className="slider-value">{page.background.spacing}px</span>
                </div>
              </label>
            )}
          </section>

          <section className="section">
            <h3 className="section-title">Tamanho</h3>
            <div className="chip-row">
              {PAGE_PRESETS.map((p) => {
                const active = page.infinite === p.infinite && page.width === p.width && (p.infinite || page.height === p.height);
                return (
                  <button
                    key={p.id}
                    type="button"
                    className={`chip${active ? ' is-active' : ''}`}
                    onClick={() => s.updatePage(page.id, { width: p.width, height: p.infinite ? Math.max(page.height, p.height) : p.height, infinite: p.infinite }, { history: true })}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </section>
        </>
      ) : (
        <section className="section">
          <ul className="page-list">
            {pages.map((p, i) => (
              <li key={p.id} className={`page-row${p.id === page.id ? ' is-active' : ''}`}>
                <button type="button" className="page-index" onClick={() => s.setPage(p.id)} title="Ir para a página">
                  {i + 1}
                </button>
                <input className="input input-sm" value={p.name} onChange={(e) => s.updatePage(p.id, { name: e.target.value })} aria-label="Nome da página" />
                <div className="page-actions">
                  <IconButton label="Mover para cima" disabled={i === 0} onClick={() => s.movePage(p.id, -1)}>
                    <ArrowUp size={15} />
                  </IconButton>
                  <IconButton label="Mover para baixo" disabled={i === pages.length - 1} onClick={() => s.movePage(p.id, 1)}>
                    <ArrowDown size={15} />
                  </IconButton>
                  <IconButton label="Duplicar" onClick={() => s.duplicatePage(p.id)}>
                    <Copy size={15} />
                  </IconButton>
                  <IconButton label="Excluir" disabled={pages.length <= 1} onClick={() => confirm(`Excluir "${p.name}"?`) && s.deletePage(p.id)}>
                    <Trash2 size={15} />
                  </IconButton>
                </div>
              </li>
            ))}
          </ul>
          <button type="button" className="btn" onClick={() => s.addPage(pages[pages.length - 1].id)}>
            <Plus size={15} /> Nova página
          </button>
        </section>
      )}
    </Dialog>
  );
}
